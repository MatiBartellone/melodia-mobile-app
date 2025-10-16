import { useEffect, useState } from 'react';
import { usePlayerManager } from './usePlayerManager';

/**
 * Hook para determinar si hay una pista cargada en el PlayerManager
 * Reemplaza al useHasTrack legacy que dependía de playerStore
 * 
 * Nota: Este hook es "pegajoso" - no se vuelve false inmediatamente durante
 * los cambios de canción para evitar que el PlayerBar se desmonte
 */
export function useHasTrack(): boolean {
  const playerManager = usePlayerManager();
  const [hasTrack, setHasTrack] = useState<boolean>(false);

  useEffect(() => {
    if (!playerManager.isReady || !playerManager.playerManager) {
      setHasTrack(false);
      return;
    }

    // Check initial state
    const initialState = playerManager.getState();
    const initialHasTrack = initialState?.isLoaded || !!initialState?.currentSongId;
    setHasTrack(initialHasTrack);

    // Listen for state changes
    const removeListener = playerManager.addStateChangeListener?.((state) => {
      // Consider we have a track if either:
      // 1. It's fully loaded (isLoaded = true)
      // 2. There's a currentSongId (even if still loading)
      const newHasTrack = state?.isLoaded || !!state?.currentSongId;
      setHasTrack(newHasTrack);
    });

    return () => {
      removeListener?.();
    };
  }, [playerManager.isReady, playerManager.playerManager]);

  return hasTrack;
}