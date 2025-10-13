import React, { createContext, useContext, useEffect } from 'react';
import { Audio } from 'expo-av';
import playerStore from '@/components/player/playerStore';
import { useUser } from './user-context';
import playbackService from '@/services/playbackService';

const PlayerContext = createContext({
  store: playerStore,
});

export const PlayerProvider = ({ children } : { children: React.ReactNode }) => {
  const { user } = useUser();
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        // ensure audio continues while navigating and when app goes to background
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
          staysActiveInBackground: true,
          playThroughEarpieceAndroid: false,
        });
        console.log('PlayerProvider: audio mode configured for background playback');
      } catch (e) {
        console.warn('PlayerProvider: setAudioModeAsync failed', e);
      }
    })();

    return () => { mounted = false; };
  }, []);

  // Check queue whenever user id changes (or on mount). Prefetch current item
  // so UI components that read playerStore (via useHasTrack) will show PlayerBar.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // If there's no authenticated user, don't fetch the queue for a guest
        // and ensure the player is unloaded so the PlayerBar won't show.
        if (!user || !user.id) {
          console.log('PlayerProvider: no authenticated user, skipping queue fetch and unloading player');
          try { await playerStore.unload(); } catch (e) {}
          try { playerStore.setMetadata({ title: null, artist: null, coverUrl: null }); } catch (e) {}
          return;
        }

        const userId = user.id;
        console.log('PlayerProvider: fetching queue for userId=', userId);
        let q = null;
        try {
          q = await playbackService.getQueue(userId);
          console.log('PlayerProvider: getQueue response:', q);
        } catch (e) {
          console.warn('PlayerProvider: getQueue failed for', userId, e);
        }

        if (cancelled) return;
        if (!q || !q.items || q.items.length === 0) {
          console.log('PlayerProvider: no queue items for userId=', userId);
          // ensure player is unloaded when the queue is empty
          try { await playerStore.unload(); } catch (e) {}
          try { playerStore.setMetadata({ title: null, artist: null, coverUrl: null }); } catch (e) {}
          return;
        }

        const currentIndex = q.current_index ?? 0;
        const songId = q.items[currentIndex];
        console.log('PlayerProvider: queue currentIndex=', currentIndex, 'songId=', songId);
        if (!songId) return;

        // Try to get a presigned playback URL for that exact song without mutating the queue.
        let playbackUrl: string | null = null;
        try {
          // request a small window first (should include the current if server honors prev/next)
          const window = await playbackService.current(userId, 0, 0);
          console.log('PlayerProvider: current(window 0,0) response:', window);
          if (window && window.items) {
            const found = window.items.find((it: any) => it.item_id === songId);
            if (found) playbackUrl = found.playback ?? null;
          }
        } catch (e) {
          console.warn('PlayerProvider: playbackService.current (0,0) failed', e);
        }

        // If not found, expand the window to try to include the item
        if (!playbackUrl) {
          try {
            const window2 = await playbackService.current(userId, 10, 10);
            console.log('PlayerProvider: current(window 10,10) response length=', window2?.items?.length ?? 0);
            if (window2 && window2.items) {
              const found = window2.items.find((it: any) => it.item_id === songId);
              if (found) playbackUrl = found.playback ?? null;
            }
          } catch (e) {
            console.warn('PlayerProvider: playbackService.current expanded window failed', e);
          }
        }

        if (playbackUrl) {
          try {
            await playerStore.createOrLoad(songId, playbackUrl, false);
            // restore saved position if available
            try {
              const pos = q.current_position_ms ?? 0;
              if (pos && pos > 0) {
                try { await playerStore.setPositionAsync(pos); console.log('PlayerProvider: restored position', pos); } catch (pe) { console.warn('PlayerProvider: restore position failed', pe); }
              }
            } catch (e) {}
            console.log('PlayerProvider: loaded current item into playerStore', songId);
            // fetch metadata and populate playerStore so UI (PlayerBar) shows details
            try {
              const catalogMod = await import('@/services/catalogService');
              const catalogService = (catalogMod && (catalogMod.default || catalogMod.catalogService)) as any;
              const md = await catalogService.getSongById(songId);
              const title = md?.title ?? md?.name ?? null;
              const artistNames = md?.artists_names ?? md?.artists ?? [];
              const artist = Array.isArray(artistNames) ? artistNames.join(', ') : (artistNames || null);
              const cover = md?.cover_url ?? null;
              playerStore.setMetadata({ title, artist, coverUrl: cover });
              console.log('PlayerProvider: set metadata for', songId, { title, artist, cover });
            } catch (merr) {
              console.warn('PlayerProvider: metadata fetch after load failed', merr);
            }
          } catch (e) {
            console.warn('PlayerProvider: createOrLoad failed for', songId, e);
            try { const ok = await playerStore.prefetchSongById(songId); console.log('PlayerProvider: fallback prefetch result', ok); } catch (pe) { console.warn('PlayerProvider: fallback prefetch failed', pe); }
          }
        } else {
          // fallback to catalog prefetch which doesn't mutate server queue
          try { const ok = await playerStore.prefetchSongById(songId); console.log('PlayerProvider: catalog prefetch result for', songId, ok); } catch (pe) { console.warn('PlayerProvider: catalog prefetch failed', pe); }
        }
      } catch (e) {
        console.warn('PlayerProvider: startup queue check failed', e);
      }
    })();
    // start global position sync for authenticated user only
    try {
      // playerStore will resolve the authenticated user id internally
      playerStore.startPositionSync();
    } catch (e) {}
    return () => { cancelled = true; try { playerStore.stopPositionSync(); } catch (e) {} };
  }, [user && user.id]);

  return (
    <PlayerContext.Provider value={{ store: playerStore }}>
      {children}
    </PlayerContext.Provider>
  );
};

export const usePlayer = () => useContext(PlayerContext);

export default PlayerContext;
