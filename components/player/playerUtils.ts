// Player-specific utilities (shared between player components)
// Currently: fetchSongMetadata — fetches and normalizes metadata from catalogService
export default async function fetchSongMetadata(songId: string): Promise<{ title: string | null; artist: string | null; coverUrl: string | null } | null> {
  try {
    const catalogMod = await import('@/services/catalogService');
    const catalogService = (catalogMod && (catalogMod.default || catalogMod.catalogService)) as any;
    const md = await catalogService.getSongById(songId);
    const title = md?.title ?? md?.name ?? null;
    const artistNames = md?.artists_names ?? md?.artists ?? [];
    const artist = Array.isArray(artistNames) ? artistNames.join(', ') : (artistNames || null);
    const coverUrl = md?.cover_url ?? null;
    return { title, artist, coverUrl };
  } catch (e) {
    console.warn('playerUtils.fetchSongMetadata failed', e);
    return null;
  }
}

// Try to find a presigned playback URL for a song using the playback service's current window.
// userId is optional; if provided, the function will use it. If not provided, the playback service
// call may fail depending on server implementations; caller should handle null.
export async function findPlaybackUrlForSong(songId: string, userId?: string, expandWindow: boolean = false): Promise<string | null> {
  try {
    const playbackMod = await import('@/services/playbackService');
    const playbackService = (playbackMod && (playbackMod.default || playbackMod.playbackService)) as any;
    if (!playbackService) return null;
    // small window first
    try {
      const window = await playbackService.current(userId ?? null, 0, 0);
      const found = window?.items?.find((it: any) => it.item_id === songId) || window?.items?.[0];
      const url = found?.playback ?? null;
      if (url) return url;
    } catch (e) {
      // ignore and try expanded window below
    }
    if (expandWindow) {
      try {
        const window2 = await playbackService.current(userId ?? null, 10, 10);
        const found2 = window2?.items?.find((it: any) => it.item_id === songId) || window2?.items?.[0];
        return found2?.playback ?? null;
      } catch (e) {
        return null;
      }
    }
    return null;
  } catch (e) {
    console.warn('playerUtils.findPlaybackUrlForSong failed', e);
    return null;
  }
}

// Load a song into the shared playerStore using an already-known presigned URL.
// Returns the sound instance (or null on failure). Implemented with dynamic import to avoid circular imports.
export async function loadAndAttach(songId: string, url: string, shouldPlay: boolean = true): Promise<any | null> {
  try {
    const storeMod = await import('./playerStore');
    const store = (storeMod && (storeMod.default || (storeMod as any).playerStore)) as any;
    if (!store) return null;
    await store.createOrLoad(songId, url, shouldPlay);
    return store.sound ?? null;
  } catch (e) {
    console.warn('playerUtils.loadAndAttach failed', e);
    return null;
  }
}

// Send a setCurrent to the playback service for the given user id and body.
// Extracted here so position controller doesn't import playbackService directly.
export async function sendSetCurrent(userId: string, body: { position_ms: number }): Promise<void> {
  try {
    const playbackMod = await import('@/services/playbackService');
    const playbackService = (playbackMod && (playbackMod.default || playbackMod.playbackService)) as any;
    if (!playbackService) return;
    // Only send position_ms - no song_id or index to avoid changing current position in duplicates
    await playbackService.setCurrent(userId, { position_ms: body.position_ms });
  } catch (e) {
    // swallow network errors — controller will ignore
    console.warn('playerUtils.sendSetCurrent failed', e);
  }
}

// --- Position sync helpers moved here from playerStore.position.ts ---
export function createPositionSync(getUserId: () => Promise<string | null>, getStatusAsync: () => Promise<any>, getCurrentSongId: () => string | null) {
  let _interval: any = null;
  let _lastSentPos: number | null = null;
  let _lastSentAt: number | null = null;
  let _syncUserId: string | null = null;

  const MIN_SEND_INTERVAL_MS = 4000;
  const MIN_DELTA_MS = 1500;

  async function doCheckpoint() {
    try {
      const userId = await getUserId();
      if (!userId) return;
      const status: any = await getStatusAsync();
      if (!status || !status.isLoaded) return;
      if (!status.isPlaying) return;
      const pos = status.positionMillis ?? 0;
      const now = Date.now();
      if (_lastSentPos != null && Math.abs(pos - _lastSentPos) < MIN_DELTA_MS && _lastSentAt && (now - _lastSentAt) < MIN_SEND_INTERVAL_MS) return;
      const songId = getCurrentSongId();
      if (!songId) return;
      try {
        await sendSetCurrent(userId, { position_ms: pos });
        _lastSentPos = pos;
        _lastSentAt = now;
        _syncUserId = userId;
      } catch (e) {
        // ignore network errors
      }
    } catch (e) {
      // swallow
    }
  }

  function start() {
    (async () => {
      try {
        const userId = await getUserId();
        if (!userId) {
          // no user, skip starting
          return;
        }
        if (_interval && _syncUserId === userId) return;
        _syncUserId = userId;
        if (_interval) try { clearInterval(_interval); } catch (e) {}
        _interval = setInterval(() => { try { doCheckpoint(); } catch (e) {} }, 5000);
      } catch (e) {}
    })();
  }

  function stop() {
    try { if (_interval) clearInterval(_interval); } catch (e) {}
    _interval = null;
    _lastSentPos = null;
    _lastSentAt = null;
    _syncUserId = null;
  }

  return { start, stop };
}

export type PositionSyncOptions = {
  getCurrentSongId: () => string | null;
  getStatusAsync: () => Promise<any> | null;
  sendSetCurrent: (userId: string, body: { position_ms: number }) => Promise<void>;
};

export function startPositionSyncForUser(opts: PositionSyncOptions, userId: string) {
  let interval: any = null;
  let lastSentPos: number | null = null;
  let lastSentAt: number | null = null;

  const MIN_SEND_INTERVAL_MS = 4000;
  const MIN_DELTA_MS = 1500;

  const doCheckpoint = async () => {
    try {
      const status = await opts.getStatusAsync();
      if (!status || !status.isLoaded) return;
      if (!status.isPlaying) return;
      const pos = status.positionMillis ?? 0;
      const now = Date.now();
      if (lastSentPos != null && Math.abs(pos - lastSentPos) < MIN_DELTA_MS && lastSentAt && (now - lastSentAt) < MIN_SEND_INTERVAL_MS) return;
      const songId = opts.getCurrentSongId();
      if (!songId) return;
      try {
        await opts.sendSetCurrent(userId, { position_ms: pos });
        lastSentPos = pos;
        lastSentAt = now;
      } catch (e) {
        // swallow network errors for now
      }
    } catch (e) {
      // ignore
    }
  };

  interval = setInterval(() => { try { void doCheckpoint(); } catch (e) {} }, 5000);

  return {
    stop() { try { if (interval) clearInterval(interval); } catch (e) {} },
  };
}
