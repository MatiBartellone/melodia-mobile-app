import { Audio } from 'expo-av';
import playbackService from '@/services/playbackService';
import catalogService from '@/services/catalogService';
import fetchWithAuth from '@/utils/fetchWithAuth';
import { getCurrentUserId } from '@/utils/currentUser';

type StatusCallback = (status: any) => void;

class PlayerStore {
  sound: Audio.Sound | null = null;
  playbackUrl: string | null = null;
  currentSongId: string | null = null;
  // support multiple listeners
  statusCbs: StatusCallback[] = [];
  // cache of last playback status for synchronous queries
  private _lastStatus: any = null;
  // optional metadata-change callbacks so UI can react to changes
  metadataCbs: Array<(meta: { title?: string | null; artist?: string | null; coverUrl?: string | null }) => void> = [];
  // optional metadata for the currently loaded track
  title: string | null = null;
  artist: string | null = null;
  coverUrl: string | null = null;
  // counter to avoid races between concurrent create/load calls
  private loadCounter: number = 0;
  // cached user id to avoid repeated calls
  private _cachedUserId: string | null = null;

  // Resolve authenticated user id by calling auth/users endpoints once and cache it.
  private async _getUserId(): Promise<string | null> {
    try {
      // Prefer in-memory user id set by UserProvider via currentUser helper
      const id = getCurrentUserId();
      if (id) return id;
      // Fallback to cached id
      if (this._cachedUserId) return this._cachedUserId;
      return null;
    } catch (e) {
      return null;
    }
  }
  // flag used to avoid briefly reporting "no track" during a load/unload transition
  private isTransitioning: boolean = false;

  /**
   * createOrLoad supports two signatures for backward compatibility:
   *  - createOrLoad(url)
   *  - createOrLoad(songId, url)
   * If songId is provided, we prefer idempotency by songId so signed-url rotations
   * don't force reloads for the same song.
   */
  async createOrLoad(arg1: string, arg2?: string, shouldPlay: boolean = false, forceReload: boolean = false) {
    let songId: string | null = null;
    let url: string | null = null;
    if (typeof arg2 === 'undefined') {
      url = arg1;
    } else {
      songId = arg1;
      url = arg2;
    }

  console.log('playerStore.createOrLoad called', { songId, url, currentSongId: this.currentSongId });

  const myLoadId = ++this.loadCounter;
  // mark transitioning so UI won't briefly think there's no track
  this.isTransitioning = true;

  if (this.sound) {
      if (forceReload) {
        console.log('playerStore.createOrLoad: forceReload requested, unloading existing sound');
        try {
          await this._unloadExistingSound();
        } catch (e) {
          console.warn('playerStore: force unload failed', e);
        }
      }
      // if we have a loaded sound and the songId matches, reuse it
      if (songId && this.currentSongId === songId) {
        console.log('playerStore: reusing existing sound by songId', songId);
        // if caller requested playback, ensure the reused sound is playing
        if (shouldPlay) {
          try { await this.sound.playAsync(); } catch (e) { console.warn('playerStore: failed to resume reused sound', e); }
        }
        return this.sound;
      }
      // fallback: if no songId provided, compare by url
      if (!songId && url && this.playbackUrl === url) {
        console.log('playerStore: reusing existing sound by url');
        if (shouldPlay) {
          try { await this.sound.playAsync(); } catch (e) { console.warn('playerStore: failed to resume reused sound by url', e); }
        }
        return this.sound;
      }
      // otherwise unload existing sound first (robust helper)
      try {
        console.log('playerStore: unloading previous sound (safe)');
        await this._unloadExistingSound();
      } catch (e) {
        console.warn('playerStore: unload failed', e);
      }
    }

    if (!url) {
      this.isTransitioning = false;
      throw new Error('playerStore.createOrLoad: url required');
    }

    const { sound } = await Audio.Sound.createAsync({ uri: url }, { shouldPlay });

    // if another load started after us, discard this sound immediately
    if (myLoadId !== this.loadCounter) {
      try {
        try { await sound.stopAsync(); } catch (e) {}
        await sound.unloadAsync();
      } catch (e) {
        console.warn('playerStore: discarding obsolete sound failed', e);
      }
      this.isTransitioning = false;
      throw new Error('obsolete load');
    }

    this.sound = sound;
    this.playbackUrl = url;
    this.currentSongId = songId ?? null;
    // set a wrapper that dispatches to all registered callbacks
    this.sound.setOnPlaybackStatusUpdate((status) => {
      try { this._lastStatus = status; } catch (e) {}
      try {
        this.statusCbs.forEach((cb) => {
          try { cb(status); } catch (e) { console.warn('playerStore.status listener error', e); }
        });
        // internal handling: if the sound finished, attempt to advance the queue
        try {
          if (status && (status as any).didJustFinish) {
            // fire-and-forget
            (async () => {
              try { await this.next(); } catch (e) { /* ignore */ }
            })();
          }
        } catch (e) {
          /* ignore */
        }
      } catch (e) {
        console.warn('playerStore.status dispatch error', e);
      }
    });
    console.log('playerStore: loaded sound', { songId: this.currentSongId });
    // transition complete - allow has-track to reflect actual state
    this.isTransitioning = false;
    return this.sound;
  }

  // synchronous helper to get last-known isPlaying state (may be null)
  getLastIsPlaying() {
    try { return !!(this._lastStatus && this._lastStatus.isPlaying); } catch (e) { return false; }
  }

  /**
   * Synchronously emit a playback status to all registered status listeners
   * and update the internal _lastStatus cache. Useful for optimistic UI
   * updates when the app wants to reflect play/pause changes immediately.
   */
  emitStatus(status: any) {
    try { this._lastStatus = status; } catch (e) {}
    try {
      this.statusCbs.forEach((cb) => {
        try { cb(status); } catch (e) { console.warn('playerStore.status listener error', e); }
      });
    } catch (e) {}
  }

  /**
   * Convenience helper to set playing state (true/false) and notify
   * listeners synchronously. Leaves other status fields untouched.
   */
  setPlayingState(isPlaying: boolean) {
    try {
      const prev = this._lastStatus || {};
      const next = Object.assign({}, prev, { isPlaying });
      this.emitStatus(next);
    } catch (e) {
      console.warn('playerStore.setPlayingState error', e);
    }
  }

  setMetadata({ title, artist, coverUrl }: { title?: string | null; artist?: string | null; coverUrl?: string | null }) {
    if (typeof title !== 'undefined') this.title = title ?? null;
    if (typeof artist !== 'undefined') this.artist = artist ?? null;
    if (typeof coverUrl !== 'undefined') this.coverUrl = coverUrl ?? null;
    try {
      this.metadataCbs.forEach((cb) => {
        try { cb({ title: this.title, artist: this.artist, coverUrl: this.coverUrl }); } catch (e) { console.warn('playerStore.metadata listener error', e); }
      });
    } catch (e) {
      console.warn('playerStore.metadata dispatch error', e);
    }
  }

  // subscribe to metadata changes. Returns unsubscribe function.
  addMetadataListener(cb: (meta: { title?: string | null; artist?: string | null; coverUrl?: string | null }) => void) {
    this.metadataCbs.push(cb);
    try { cb({ title: this.title, artist: this.artist, coverUrl: this.coverUrl }); } catch (e) { console.warn('playerStore.addMetadataListener initial call failed', e); }
    return () => {
      this.metadataCbs = this.metadataCbs.filter((c) => c !== cb);
    };
  }

  // Backwards-compatible single-callback setter (keeps a single listener)
  setMetadataCallback(cb: ((meta: { title?: string | null; artist?: string | null; coverUrl?: string | null }) => void) | null) {
    this.metadataCbs = [];
    if (cb) {
      this.metadataCbs.push(cb);
      try { cb({ title: this.title, artist: this.artist, coverUrl: this.coverUrl }); } catch (e) { console.warn('playerStore.setMetadataCallback initial call failed', e); }
    }
  }

  // subscribe to status updates. Returns unsubscribe function.
  addStatusListener(cb: StatusCallback) {
    this.statusCbs.push(cb);
    // If we have a cached last status, call the listener synchronously
    // so UI can initialize immediately. Otherwise try getStatusAsync.
    try {
      if (this._lastStatus != null) {
        try { cb(this._lastStatus); } catch (e) { /* swallow */ }
      } else {
        this.getStatusAsync().then((status) => {
          try { if (status) cb(status); } catch (e) { /* swallow */ }
        }).catch(() => {});
      }
    } catch (e) {}
    return () => {
      this.statusCbs = this.statusCbs.filter((c) => c !== cb);
    };
  }

  // Backwards-compatible single-callback setter
  setStatusCallback(cb: StatusCallback | null) {
    this.statusCbs = [];
    if (cb) this.statusCbs.push(cb);
    if (this.sound) {
      // ensure the sound's playback status dispatcher is set
      this.sound.setOnPlaybackStatusUpdate((status) => {
        try { this.statusCbs.forEach((c) => { try { c(status); } catch (e) { console.warn('playerStore.status listener error', e); } }); } catch (e) { console.warn('playerStore.status dispatch error', e); }
      });
    }
  }

  // convenience helper: subscribe to presence of a loaded track (playbackUrl or currentSongId)
  addHasTrackListener(cb: (has: boolean) => void) {
    let last: boolean | null = null;
    const wrapper = () => {
      const v = !!(this.playbackUrl || this.currentSongId || this.isTransitioning);
      try {
        if (last !== v) console.log('playerStore: hasTrack ->', v, { playbackUrl: this.playbackUrl, currentSongId: this.currentSongId, isTransitioning: this.isTransitioning });
      } catch (e) {}
      last = v;
      cb(v);
    };
    // call immediately with current state
    wrapper();
    // tiny metadata listener used to notify changes to playbackUrl/currentSongId
    const metaRem = this.addMetadataListener(() => wrapper());
    // status listener also triggers when a sound is loaded/unloaded
    const statusRem = this.addStatusListener(() => wrapper());
    return () => {
      try { metaRem(); } catch (e) {}
      try { statusRem(); } catch (e) {}
    };
  }

  // react hook helper to use inside React components
  useHasTrack() {
    // this will be replaced by a hook wrapper in components; kept for completeness
    throw new Error('useHasTrack should be called from components via import { useHasTrack } from playerStoreHook');
  }

  // (old single-callback setter removed; use addStatusListener or setStatusCallback above)

  async play() {
    if (!this.sound) return;
    try { await this.sound.playAsync(); } catch (e) { console.warn('playerStore.play error', e); }
  }
  async pause() {
    if (!this.sound) return;
    try { await this.sound.pauseAsync(); } catch (e) { console.warn('playerStore.pause error', e); }
  }
  async setPositionAsync(ms: number) {
    if (!this.sound) return;
    try { await this.sound.setPositionAsync(ms); } catch (e) { console.warn('playerStore.setPositionAsync', e); }
  }
  async getStatusAsync() {
    if (!this.sound) return null;
    try { return await this.sound.getStatusAsync(); } catch (e) { console.warn('playerStore.getStatusAsync', e); return null; }
  }
  async unload() {
    if (!this.sound) return;
    try {
      console.log('playerStore: unloading sound for', this.currentSongId);
      await this.sound.unloadAsync();
    } catch (e) { console.warn('playerStore.unload', e); }
    this.sound = null;
    this.playbackUrl = null;
    this.currentSongId = null;
  }

  // internal helper to safely stop and unload any existing sound instance
  private async _unloadExistingSound() {
    if (!this.sound) return;
    try {
      // attempt to stop playback first
      try { await this.sound.stopAsync(); } catch (e) { /* ignore stop errors */ }
      // then unload to free resources
      try { await this.sound.unloadAsync(); } catch (e) { console.warn('playerStore._unloadExistingSound unload failed', e); }
    } catch (e) {
      console.warn('playerStore._unloadExistingSound error', e);
    }
    this.sound = null;
    this.playbackUrl = null;
    this.currentSongId = null;
    // notify listeners that the track presence changed
    try { this.statusCbs.forEach((cb) => { try { cb({}); } catch (e) { /* swallow */ } }); } catch (e) { /* swallow */ }
  }

  // high-level helper: request playback URL and metadata from catalog, load and play
  async playSongById(songId: string, ttlSeconds?: number) {
    try {
      // Prefer playback service: create a single-item queue and request presigned URL
      const playbackMod = await import('@/services/playbackService');
      const playbackService = (playbackMod && (playbackMod.default || playbackMod.playbackService)) as any;
        let usedUrl: string | null;
      // resolve current authenticated user id
      const userId = await this._getUserId();
      if (!userId) {
        console.warn('playerStore.playSongById: no authenticated user id found');
        return false;
      }
      await playbackService.load(userId, { items: [songId], index: 0 });
      const window = await playbackService.current(userId, 0, 0);
      const first = window?.items?.[0];
        usedUrl = first?.playback ?? null;

      if (!usedUrl) {
        // If playback service doesn't provide a URL, fail early — catalog playback endpoint is deprecated
        throw new Error('playback service did not return a presigned playback URL');
      }

  // create and START playback as soon as possible
  if (!usedUrl) throw new Error('no playback url after fallback');
  await this.createOrLoad(songId, usedUrl, true);

      // fetch full metadata asynchronously (don't block playback)
      (async () => {
        try {
          const catalog = await import('@/services/catalogService');
          const catalogService = (catalog && (catalog.default || catalog.catalogService)) as any;
          const md = await catalogService.getSongById(songId);
          const title = md?.title ?? md?.name ?? null;
          const artistNames = md?.artists_names ?? md?.artists ?? [];
          const artist = Array.isArray(artistNames) ? artistNames.join(', ') : (artistNames || null);
          const cover = md?.cover_url ?? null;
          this.setMetadata({ title, artist, coverUrl: cover });
        } catch (merr) {
          console.warn('playerStore.playSongById metadata fetch failed', merr);
        }
      })();
      return true;
    } catch (e) {
      console.warn('playerStore.playSongById failed', e);
      return false;
    }
  }

  // Load a list of song IDs into the user's queue and start playback at startIndex
  async playSongs(songIds: string[], startIndex: number = 0) {
    try {
      if (!Array.isArray(songIds) || songIds.length === 0) {
        console.warn('playerStore.playSongs: empty song list');
        return false;
      }
      const userId = await this._getUserId();
      if (!userId) {
        console.warn('playerStore.playSongs: no authenticated user id');
        return false;
      }

      // Load the provided list into the server-side queue and set current index
      await playbackService.load(userId, { items: songIds, index: startIndex });

      // Try to obtain a presigned playback URL for the selected item without mutating queue
      const desiredId = songIds[startIndex] ?? songIds[0];
      let playbackUrl: string | null = null;
      try {
        const window = await playbackService.current(userId, 0, 0);
        if (window && window.items) {
          const found = window.items.find((it: any) => it.item_id === desiredId) || window.items[0];
          playbackUrl = found?.playback ?? null;
        }
      } catch (e) {
        console.warn('playerStore.playSongs: small window current() failed', e);
      }

      // Expand window as fallback
      if (!playbackUrl) {
        try {
          const window2 = await playbackService.current(userId, 10, 10);
          if (window2 && window2.items) {
            const found = window2.items.find((it: any) => it.item_id === desiredId) || window2.items[0];
            playbackUrl = found?.playback ?? null;
          }
        } catch (e) {
          console.warn('playerStore.playSongs: expanded window current() failed', e);
        }
      }

      if (!playbackUrl) {
        // If still no URL, attempt a catalog prefetch for the desired song and avoid mutating queue further
        try {
          const ok = await this.prefetchSongById(desiredId);
          console.log('playerStore.playSongs: catalog prefetch result', ok);
          return ok;
        } catch (e) {
          console.warn('playerStore.playSongs: prefetch failed', e);
          return false;
        }
      }

      // Load and start playback
      await this.createOrLoad(desiredId, playbackUrl, true);

      // fetch metadata asynchronously for the currently playing song
      (async () => {
        try {
          const md = await catalogService.getSongById(desiredId);
          const title = md?.title ?? md?.name ?? null;
          const artistNames = md?.artists_names ?? md?.artists ?? [];
          const artist = Array.isArray(artistNames) ? artistNames.join(', ') : (artistNames || null);
          const cover = md?.cover_url ?? null;
          this.setMetadata({ title, artist, coverUrl: cover });
        } catch (merr) {
          console.warn('playerStore.playSongs metadata fetch failed', merr);
        }
      })();

      return true;
    } catch (e) {
      console.warn('playerStore.playSongs failed', e);
      return false;
    }
  }

  // --- Position sync (send playback position to server periodically) ---
  private _positionSyncInterval: any = null;
  private _lastSentPos: number | null = null;
  private _lastSentAt: number | null = null;
  private _syncUserId: string | null = null;

  // Start automatic position sync for the current authenticated user. If already started for the same user, no-op.
  async startPositionSync() {
    const userId = await this._getUserId();
    if (!userId) {
      console.warn('playerStore.startPositionSync: no authenticated user id, skipping');
      return;
    }
    if (this._positionSyncInterval && this._syncUserId === userId) return;
    this._syncUserId = userId;
    const MIN_SEND_INTERVAL_MS = 4000;
    const MIN_DELTA_MS = 1500;
    const doCheckpoint = async () => {
      try {
        if (!this.sound) return;
        const status: any = await this.getStatusAsync();
        if (!status || !status.isLoaded) return;
        // only sync position when actively playing
        if (!status.isPlaying) return;
        const pos = status.positionMillis ?? 0;
        const now = Date.now();
        if (this._lastSentPos != null && Math.abs(pos - this._lastSentPos) < MIN_DELTA_MS && this._lastSentAt && (now - this._lastSentAt) < MIN_SEND_INTERVAL_MS) return;
        // only send if we have an associated song id
        if (!this.currentSongId) return;
        // fire-and-forget
        try {
          await (await import('@/services/playbackService')).playbackService.setCurrent(userId, { song_id: this.currentSongId, position_ms: pos });
          this._lastSentPos = pos;
          this._lastSentAt = now;
        } catch (e) {
          // ignore network errors; consider storing to AsyncStorage for retry
        }
      } catch (e) {}
    };
    // run every 5s
    this._positionSyncInterval = setInterval(() => { try { doCheckpoint(); } catch (e) {} }, 5000);
  }

  stopPositionSync() {
    try { if (this._positionSyncInterval) clearInterval(this._positionSyncInterval); } catch (e) {}
    this._positionSyncInterval = null;
    this._lastSentPos = null;
    this._lastSentAt = null;
    this._syncUserId = null;
  }

  // Prefetch playback URL and load sound without starting playback to reduce startup latency
  async prefetchSongById(songId: string, ttlSeconds?: number) {
    try {
      console.log('playerStore.prefetchSongById called', songId);
      // Prefer playback service for presigned URL
      let usedUrl: string | null = null;
      try {
        // Try catalog playback endpoint first (non-mutating)
        const catalogMod = await import('@/services/catalogService');
        const catalogService = (catalogMod && (catalogMod.default || catalogMod.catalogService)) as any;
        const resp = await catalogService.getSongPlayback(songId);
        usedUrl = resp?.playback ?? null;
        console.log('playerStore.prefetchSongById: catalog playback returned', usedUrl ? 'url' : 'null');
      } catch (e) {
        console.warn('playerStore.prefetchSongById: catalog playback fetch failed', e);
      }

      // As a last resort, avoid calling playbackService.load which would replace the user's queue.
      // If we still don't have a URL, try asking playback service.current for this user only
      // if the caller provided a user-specific flow; here we skip mutation to preserve queue.
      if (!usedUrl) {
        console.warn('playerStore.prefetchSongById: no playback URL found via catalog; skipping prefetch to avoid mutating queue');
        return false;
      }

      // create/load sound but do not start playback
      const sound = await this.createOrLoad(songId, usedUrl, false);
      console.log('playerStore.prefetchSongById: createOrLoad completed for', songId);

      // fetch metadata asynchronously (best-effort)
      (async () => {
        try {
          const catalog = await import('@/services/catalogService');
          const catalogService = (catalog && (catalog.default || catalog.catalogService)) as any;
          const md = await catalogService.getSongById(songId);
          const title = md?.title ?? md?.name ?? null;
          const artistNames = md?.artists_names ?? md?.artists ?? [];
          const artist = Array.isArray(artistNames) ? artistNames.join(', ') : (artistNames || null);
          const cover = md?.cover_url ?? null;
          this.setMetadata({ title, artist, coverUrl: cover });
        } catch (merr) {
          console.warn('playerStore.prefetchSongById metadata fetch failed', merr);
        }
      })();

      return true;
    } catch (e) {
      console.warn('playerStore.prefetchSongById failed', e);
      return false;
    }
  }

  // Enqueue a song to the current authenticated user's queue (append)
  async enqueueSong(songId: string) {
    try {
      const userId = await this._getUserId();
      if (!userId) {
        console.warn('playerStore.enqueueSong: no authenticated user id');
        return false;
      }
      await playbackService.enqueue(userId, { items: [songId] });
      return true;
    } catch (e) {
      console.warn('playerStore.enqueueSong failed', e);
      return false;
    }
  }

  // Advance to next item in the queue and start playback if a URL is returned
  async next() {
    try {
      const userId = await this._getUserId();
      if (!userId) {
        console.warn('playerStore.next: no authenticated user id');
        return false;
      }
      const item = await playbackService.next(userId);
      const songId = item?.item_id ?? null;
      const playbackUrl = item?.playback ?? null;
      if (!songId) {
        console.warn('playerStore.next: no item_id returned');
        return false;
      }
      if (!playbackUrl) {
        console.warn('playerStore.next: no playback url returned for', songId);
        return false;
      }
      await this.createOrLoad(songId, playbackUrl, true);
      // fetch metadata async
      (async () => {
        try {
          const md = await catalogService.getSongById(songId);
          const title = md?.title ?? md?.name ?? null;
          const artistNames = md?.artists_names ?? md?.artists ?? [];
          const artist = Array.isArray(artistNames) ? artistNames.join(', ') : (artistNames || null);
          const cover = md?.cover_url ?? null;
          this.setMetadata({ title, artist, coverUrl: cover });
        } catch (merr) {
          console.warn('playerStore.next metadata fetch failed', merr);
        }
      })();
      return true;
    } catch (e) {
      console.warn('playerStore.next failed', e);
      return false;
    }
  }

  // Go to previous item in the queue
  async prev() {
    try {
      const userId = await this._getUserId();
      if (!userId) {
        console.warn('playerStore.prev: no authenticated user id');
        return false;
      }
      const item = await playbackService.prev(userId);
      const songId = item?.item_id ?? null;
      const playbackUrl = item?.playback ?? null;
      if (!songId) {
        console.warn('playerStore.prev: no item_id returned');
        return false;
      }
      if (!playbackUrl) {
        console.warn('playerStore.prev: no playback url returned for', songId);
        return false;
      }
      await this.createOrLoad(songId, playbackUrl, true);
      // fetch metadata async
      (async () => {
        try {
          const md = await catalogService.getSongById(songId);
          const title = md?.title ?? md?.name ?? null;
          const artistNames = md?.artists_names ?? md?.artists ?? [];
          const artist = Array.isArray(artistNames) ? artistNames.join(', ') : (artistNames || null);
          const cover = md?.cover_url ?? null;
          this.setMetadata({ title, artist, coverUrl: cover });
        } catch (merr) {
          console.warn('playerStore.prev metadata fetch failed', merr);
        }
      })();
      return true;
    } catch (e) {
      console.warn('playerStore.prev failed', e);
      return false;
    }
  }
}

const playerStore = new PlayerStore();
export default playerStore;
