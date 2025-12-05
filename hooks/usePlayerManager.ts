/**
 * Custom hook para facilitar el acceso al nuevo PlayerManager
 * Proporciona una interfaz simple y typed para usar el nuevo sistema de player
 */

import { useContext } from 'react';
import PlayerContext from '@/context/player-context';
import type { PlayerManager, PlayerState, PlayerMetadata, RepeatMode } from '@/components/player/core/PlayerManager';

export interface UsePlayerManagerReturn {
  // Estado del bridge
  isReady: boolean;
  playerManager: PlayerManager | null;

  // Controles de reproducción
  play: () => Promise<void>;
  pause: () => Promise<void>;
  next: () => Promise<void>;
  prev: () => Promise<void>;
  setPosition: (ms: number) => Promise<void>;

  // Controles de repetición
  setRepeatMode: (mode: RepeatMode) => void;
  getRepeatMode: () => RepeatMode | null;
  toggleRepeatMode: () => RepeatMode | null;

  // Carga de tracks
  loadTrack: (songId: string, url: string, shouldPlay?: boolean) => Promise<void>;
  unload: () => Promise<void>;

  // Queue management
  loadQueue: (songIds: string[], index?: number, source?: string) => Promise<void>;
  addToQueue: (songId: string, source?: string) => Promise<void>;
  removeFromQueue: (index: number) => Promise<void>;
  setCurrent: (index: number, positionMs?: number) => Promise<void>;
  playSongById: (songId: string, source?: string) => Promise<boolean>;

  // Non-disruptive queue operations
  reorderQueueFromCurrent: (newOrderFromCurrent: string[]) => Promise<void>;
  clearQueueFromCurrent: () => Promise<void>;

  // Metadata and source
  setMetadata: (metadata: Partial<PlayerMetadata>) => void;
  updateSource: (source: string | null) => void;

  // Estado y listeners
  getState: () => PlayerState | null;
  getMetadata: () => PlayerMetadata | null;
  addStateChangeListener: ((callback: (state: PlayerState) => void) => (() => void)) | null;
  addMetadataChangeListener: ((callback: (metadata: PlayerMetadata) => void) => (() => void)) | null;
}

export function usePlayerManager(): UsePlayerManagerReturn {
  // No more FORCE_LEGACY - always use new system
  const { playerManager, isBridgeReady } = useContext(PlayerContext);

  const effectiveReady = isBridgeReady;
  const effectiveManager = playerManager;

  // Crear funciones wrapper que manejen el caso donde playerManager es null
  const safeCall = async <T>(fn: () => Promise<T>, fallback?: T): Promise<T> => {
    if (!effectiveManager || !effectiveReady) {
      console.warn('usePlayerManager: PlayerManager not ready, operation ignored. Ready:', effectiveReady, 'Manager:', !!effectiveManager);
      return fallback as T;
    }
    try {
      return await fn();
    } catch (error) {
      console.warn('usePlayerManager: Operation failed:', error);
      throw error; // Rethrow so callers can handle specific errors
    }
  };

  const safeSyncCall = <T>(fn: () => T, fallback?: T): T => {
    if (!effectiveManager || !effectiveReady) {
      console.warn('usePlayerManager: PlayerManager not ready, returning fallback. Ready:', effectiveReady, 'Manager:', !!effectiveManager);
      return fallback as T;
    }
    try {
      return fn();
    } catch (error) {
      console.warn('usePlayerManager: Sync operation failed:', error);
      return fallback as T;
    }
  };

  return {
    // Estado
    isReady: effectiveReady && !!effectiveManager,
    playerManager: effectiveManager,

    // Controles de reproducción
    play: () => safeCall(() => effectiveManager!.play()),
    pause: () => safeCall(() => effectiveManager!.pause()),
    next: () => safeCall(() => effectiveManager!.next()),
    prev: () => safeCall(() => effectiveManager!.prev()),
    setPosition: (ms: number) => safeCall(() => effectiveManager!.setPosition(ms)),


    // Controles de repetición
    setRepeatMode: (mode: RepeatMode) => {
      if (effectiveManager && effectiveReady) {
        effectiveManager.setRepeatMode(mode);
      } else {
        console.warn('usePlayerManager: PlayerManager not ready, setRepeatMode ignored');
      }
    },
    getRepeatMode: () => safeSyncCall(() => effectiveManager!.getRepeatMode(), null),
    toggleRepeatMode: () => safeSyncCall(() => effectiveManager!.toggleRepeatMode(), null),

    // Carga de tracks
    loadTrack: (songId: string, url: string, shouldPlay = false) =>
      safeCall(() => effectiveManager!.loadTrack(songId, url, shouldPlay)),
    unload: () => safeCall(() => effectiveManager!.unload()),

    // Queue management
    loadQueue: (songIds: string[], index = 0, source?: string) =>
      safeCall(() => effectiveManager!.loadQueue(songIds, index, source)),
    addToQueue: (songId: string, source?: string) =>
      safeCall(() => effectiveManager!.addToQueue(songId, source)),
    removeFromQueue: (index: number) =>
      safeCall(() => effectiveManager!.removeFromQueue(index)),
    setCurrent: (index: number, positionMs = 0) =>
      safeCall(() => effectiveManager!.setCurrent(index, positionMs)),
    playSongById: (songId: string, source?: string) =>
      safeCall(() => effectiveManager!.playSongById(songId, source), false),

    // Non-disruptive queue operations
    reorderQueueFromCurrent: (newOrderFromCurrent: string[]) =>
      safeCall(() => effectiveManager!.reorderQueueFromCurrent(newOrderFromCurrent)),
    clearQueueFromCurrent: () =>
      safeCall(() => effectiveManager!.clearQueueFromCurrent()),

    // Metadata and source
    setMetadata: (metadata: Partial<PlayerMetadata>) => {
      if (effectiveManager && effectiveReady) {
        effectiveManager.setMetadata(metadata);
      } else {
        console.warn('usePlayerManager: PlayerManager not ready, setMetadata ignored');
      }
    },
    updateSource: (source: string | null) => {
      if (effectiveManager && effectiveReady) {
        effectiveManager.updateSource(source);
      } else {
        console.warn('usePlayerManager: PlayerManager not ready, updateSource ignored');
      }
    },

    // Estado y listeners
    getState: () => safeSyncCall(() => effectiveManager!.getState(), null),
    getMetadata: () => safeSyncCall(() => effectiveManager!.getMetadata(), null),
    addStateChangeListener: effectiveManager && effectiveReady ?
      (callback: (state: PlayerState) => void) => effectiveManager.addStateChangeListener(callback) : null,
    addMetadataChangeListener: effectiveManager && effectiveReady ?
      (callback: (metadata: PlayerMetadata) => void) => effectiveManager.addMetadataChangeListener(callback) : null,
  };
}

// Alias para mantener compatibilidad con usePlayer existente si es necesario
export { usePlayerManager as useNewPlayer };

// Re-export del hook legacy para facilitar migración gradual
export { usePlayer } from '@/context/player-context';