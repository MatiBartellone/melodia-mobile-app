import { UsePlayerManagerReturn } from '@/hooks/usePlayerManager';

const shuffleArray = <Song,>(arr: Song[]) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

export async function handlePlayPauseForQueue(
  player: UsePlayerManagerReturn,
  originalSongIds: string[],
  isShuffleActive: boolean,
  contextSource?: string,
): Promise<boolean> {
  if (!originalSongIds.length) return false;

  try {
    if (!player.isReady) {
      console.warn('PlaybackHelpers: PlayerManager not ready');
      return false;
    }

  const state = player.getState?.();
  const currentSource = state?.currentSource || null;
  const needsInitialLoad = !state?.isLoaded || !state?.currentSongId || (state?.queueItems?.length ?? 0) === 0;
    const songIds = originalSongIds;
    
    // 1. Determinar la cola (ordenada o mezclada)
    let queueToLoad = songIds;
    if (isShuffleActive) {
        queueToLoad = shuffleArray(songIds);
    }
    
    // 2. Verificar si la cola actual del reproductor es una versión de la cola de la artista.
    // Para no detener la reproducción, solo cargamos la cola si NO es la cola de la artista.
    // Una verificación estricta: si la longitud y los elementos coinciden en orden (solo si NO está en shuffle)
    const isStrictlySameQueue =
      state?.queueItems.length === songIds.length &&
      state.queueItems.every((id, idx) => id === songIds[idx]);
      
    // Si el shuffle está activo, la cola del player puede ser diferente a 'songIds', 
    // pero si ya estamos reproduciendo, asumimos que estamos dentro del "contexto" de esta cola.
  const isArtistQueueActive = 
    state?.queueItems.includes(songIds[0]) && // Heurística: El primer elemento de la lista original está en la cola
    state.queueItems.length >= songIds.length; // Heurística: La cola actual tiene al menos todas las canciones originales

  // Si la fuente de contexto difiere, forzar carga de nueva cola aunque coincidan IDs
  const isDifferentContext = contextSource ? (currentSource !== contextSource) : false;

    if (needsInitialLoad || isDifferentContext || (!isStrictlySameQueue && !isArtistQueueActive)) {
      // Si la cola del artista NO está activa, la cargamos (ordenada o mezclada) y reproducimos
  await player.loadQueue(queueToLoad, 0, contextSource);
      await player.play();
      console.log(`PlaybackHelpers: Queue loaded (Shuffle: ${isShuffleActive}) and playing.`);
    } else {
      // Si ya es la queue del artista, alternar play/pause y NO TOCAR la cola (para no interrumpir)
      // Pero si no hay audio cargado, aseguramos cargar la pista actual antes de reproducir
      const isLoaded = !!state?.isLoaded;
      const hasCurrent = !!state?.currentSongId;
      if (state?.isPlaying) {
        await player.pause();
        console.log('PlaybackHelpers: Paused (Queue maintained).');
      } else {
        if (!isLoaded || !hasCurrent) {
          const idx = state?.currentIndex ?? 0;
          await player.setCurrent(idx, 0);
        }
        await player.play();
        console.log('PlaybackHelpers: Playing (Queue maintained).');
      }
    }
    return true;
  } catch (err) {
    console.warn('PlaybackHelpers: Play/pause failed', err);
    return false;
  }
}

export function handleToggleShuffle(
  isShuffleActive: boolean,
  onShuffle?: () => void
): boolean {
    onShuffle && onShuffle();
    return !isShuffleActive;
}

export async function updateQueueToOriginalOrder(
  player: UsePlayerManagerReturn,
  originalSongIds: string[],
  contextSource?: string,
): Promise<boolean> {
  if (!player.isReady || !originalSongIds.length) return false;

  try {
    const state = player.getState?.();
    const currentSongId = state?.currentSongId;
    const isPlaying = state?.isPlaying ?? false;

    if (!currentSongId) {
      console.log("PlaybackHelpers: No track playing, cannot re-order queue.");
      return false;
    }
    
    // 1. Encontrar el índice de la canción actual en la lista original
    const currentIndex = originalSongIds.indexOf(currentSongId);

    if (currentIndex === -1) {
      console.warn("PlaybackHelpers: Current song not found in original list, skipping re-order.");
      return false; // La canción actual no pertenece a esta lista, no reordenar.
    }

    // 2. Cargar la cola original (`originalSongIds`) y establecer el índice de la canción actual.
    // Esto es lo que reordena los elementos futuros sin modificar la canción actual (ya que
    // setCurrent/loadQueue con el mismo index intenta restaurar la posición).
  await player.loadQueue(originalSongIds, currentIndex, contextSource);

    // 3. Reanudar la reproducción si estaba activa (seguridad)
    if (isPlaying) {
      await player.play();
    }
    
    console.log("PlaybackHelpers: Queue re-ordered to original, playback maintained.");
    return true;
  } catch (err) {
    console.warn('PlaybackHelpers: Failed to re-order queue', err);
    return false;
  }
}
