import playbackService, { HistoryFilters, HistoryItem  } from '@/services/playbackService';
import { useState, useCallback } from 'react';
import { usePlayerManager } from './usePlayerManager';


export default function useHistory() {
  const [songs, setSongs] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const playerManager = usePlayerManager();

  const loadInitialHistory = useCallback(async () => {
    setIsLoading(true);
    try {
            const data = await playbackService.getPlaybackHistory();
            setSongs(data);
        } catch (error) {
            setError(new Error(String(error)));
            console.error("Error loading initial history:", error);
        }
        setIsLoading(false);
    }, []);

    const loadHistory = useCallback(async (filters: HistoryFilters) => {
        setIsLoading(true);
        try {
            const data = await playbackService.getPlaybackHistory(filters);
            setSongs(data);
        } catch (error) {
            setError(new Error(String(error)));
            console.error("Error loading history:", error);
        }
        setIsLoading(false);
    }, []);

    const loadMore = useCallback(async (filters: HistoryFilters) => {
        const currentCount = songs.length;
        setIsLoading(true);
        try {
            const data = await playbackService.getPlaybackHistory({ ...filters, skip: currentCount });
            setSongs(prevSongs => [...prevSongs, ...data]);
        } catch (error) {
            setError(new Error(String(error)));
            console.error("Error loading more history:", error);
        }
        setIsLoading(false);
    }, []);


    const pressSongHistory = useCallback(async (item: HistoryItem) => {
        try  {
          if (!playerManager.isReady || !playerManager.playerManager) {
            console.warn("PlayerManager not ready");
            return;
          }
          console.log("Preparing to play song from history:", item.song.song_id);
          console.debug("ms de la cancion: ", item.listened_for_ms);
          await playerManager.loadQueue([item.song.song_id], 0);
          console.log("Reproduciendo canción desde el historial:", item.song.title);
        }
        catch (error) {
            console.error("Error reproduciendo canción desde el historial:", error);
        }
    }, []);
    const pressReproduceSongHistory = useCallback(async (ms: number) => {
        try  {
          if (!playerManager.isReady || !playerManager.playerManager) {
            console.warn("PlayerManager not ready");
            console.warn("No se puede reproducir la canción, PlayerManager no está listo");
            return;
          }
          console.log("Reproduciendo canción desde el historial con posición:", ms);
          await playerManager.setCurrent(0, ms);
          await playerManager.play();
        } catch (error) {
            console.error("Error reproduciendo canción desde el historial:", error);
        }
    }, []);

    const deleteHistory = useCallback(async () => {
        try {
            await playbackService.deletePlaybackHistory();
            setSongs([]);
        } catch (error) {
            setError(new Error(String(error)));
            console.error("Error deleting playback history:", error);
        }
    }, []);

  return { songs, isLoading, loadInitialHistory, loadHistory, loadMore, error, pressReproduceSongHistory, pressSongHistory, deleteHistory };
}