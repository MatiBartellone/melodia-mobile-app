import React, { createContext, useContext, useEffect, useState } from 'react';
import { Audio } from 'expo-av';
import { PlayerManager } from '@/components/player/core/PlayerManager';
import { useUser } from './user-context';
import playbackService from '@/services/playbackService';
import { authService } from '@/services/authService';
import { PlaybackProgressTracker } from '@/components/player/utils/PlaybackProgressTracker';
import { mediaNotificationService } from '@/services/mediaNotificationService';

interface PlayerContextValue {
  playerManager: PlayerManager | null;
  isBridgeReady: boolean; // Keep name for compatibility but represents PlayerManager ready state
  isVideoMode: boolean;
  setIsVideoMode: (mode: boolean) => void;
}

const PlayerContext = createContext<PlayerContextValue>({
  playerManager: null,
  isBridgeReady: false,
  isVideoMode: false,
  setIsVideoMode: () => {},
});

export const PlayerProvider = ({ children } : { children: React.ReactNode }) => {
  const { user } = useUser();
  const [playerManager, setPlayerManager] = useState<PlayerManager | null>(null);
  const [isPlayerReady, setIsPlayerReady] = useState(false);

  // Initialize PlayerManager when provider mounts or user changes
  useEffect(() => {
    console.log('PlayerProvider: Initializing PlayerManager for user:', user?.id);
    
    if (!user?.id) {
      console.log('PlayerProvider: No user, clearing PlayerManager');
      setPlayerManager(null);
      setIsPlayerReady(false);
      return;
    }

    const initializePlayer = async () => {
      try {
        // Create new PlayerManager system
        const manager = new PlayerManager();
        
        // Initialize for user
        if (user.id) {
          await manager.initializeForUser(user.id);
          console.log('PlayerProvider: PlayerManager initialized for user:', user.id);
        }
        
        setPlayerManager(manager);
        setIsPlayerReady(true);
        
      } catch (error) {
        console.error('PlayerProvider: Failed to initialize PlayerManager:', error);
        setPlayerManager(null);
        setIsPlayerReady(false);
      }
    };

    initializePlayer();

    return () => {
      console.log('PlayerProvider: Cleaning up PlayerManager');
      // PlayerManager cleanup if needed
    };
  }, [user?.id]);

  useEffect(() => {
    if (!playerManager || !isPlayerReady) {
      console.log('PlayerProvider: Tracker not initialized - PlayerManager not ready');
      return;
    }

    // Initialize tracker when player is set up
    const tracker = new PlaybackProgressTracker(playerManager, user);

    // Initialize media notification service
    try {
      console.log('PlayerProvider: Initializing media notification service');
      mediaNotificationService.initialize(playerManager);
    } catch (error) {
      console.warn('PlayerProvider: Failed to initialize media notification service:', error);
    }

    return () => {
      // Cleanup tracker
      tracker.destroy();
      
      // Cleanup media notification service
      try {
        mediaNotificationService.destroy();
      } catch (error) {
        console.warn('PlayerProvider: Failed to cleanup media notification service:', error);
      }
    };
  }, [playerManager, isPlayerReady]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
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

  // Load queue into PlayerManager when user changes
  useEffect(() => {
    let cancelled = false;
    
    const loadUserQueue = async () => {
      if (!user?.id || !playerManager || !isPlayerReady) {
        console.log('PlayerProvider: No user, PlayerManager not ready, or missing deps');
        return;
      }

      try {
        console.log('PlayerProvider: Loading queue into PlayerManager for user:', user.id);
        // Ensure we have a fresh token before first queue fetch to avoid a startup 401
        try {
          const token = await authService.getAccessToken();
          if (token) {
            const parseJwt = (t: string) => {
              try {
                const base64Url = t.split(".")[1];
                const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
                const jsonPayload = decodeURIComponent(
                  atob(base64)
                    .split("")
                    .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
                    .join("")
                );
                return JSON.parse(jsonPayload);
              } catch {
                return null;
              }
            };
            const payload = parseJwt(token);
            const now = Math.floor(Date.now() / 1000);
            const exp = payload?.exp ?? 0;
            // If expired or expiring within 5s, proactively refresh
            if (!exp || exp - now <= 5) {
              await authService.refreshToken();
            }
          }
        } catch (e) {
          // Non-fatal: fetchWithAuth will attempt refresh on 401
          console.debug('PlayerProvider: pre-refresh skipped or failed, proceeding');
        }
        
    // Get queue from backend (suppress alert on first attempt to avoid logout loops if transient 401)
    const queue = await playbackService.getQueue(user.id, { suppressSessionAlert: true });
        if (!queue || !queue.items || queue.items.length === 0) {
          console.log('PlayerProvider: No queue items found');
          return;
        }

        console.log('PlayerProvider: Found queue with', queue.items.length, 'items, current index:', queue.current_index);
        
  // Restaurar queue sin sobrescribir sources en backend (evita perder el contexto "source")
  await playerManager.restoreQueue(queue.items, queue.current_index ?? 0, queue.sources || []);
        
        // Restore position if available (después de cargar track)
        if (queue.current_position_ms && queue.current_position_ms > 0) {
          try {
            await playerManager.setPosition(queue.current_position_ms);
            console.log('PlayerProvider: Restored position:', queue.current_position_ms);
          } catch (e) {
            console.warn('PlayerProvider: Failed restoring position', e);
          }
        }

        console.log('PlayerProvider: Queue loaded successfully into PlayerManager');
        
      } catch (error) {
        console.warn('PlayerProvider: Failed to load queue:', error);
      }
    };

    if (!cancelled) {
      loadUserQueue();
    }

    return () => { cancelled = true; };
  }, [user?.id, playerManager, isPlayerReady]);

  const [isVideoMode, setIsVideoMode] = useState(false);

  return (
    <PlayerContext.Provider value={{ 
      playerManager,
      isBridgeReady: isPlayerReady, // Rename for compatibility
      isVideoMode,
      setIsVideoMode
    }}>
      {children}
    </PlayerContext.Provider>
  );
};

export const usePlayer = () => useContext(PlayerContext);

export default PlayerContext;
