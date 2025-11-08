import { useState, useRef, useCallback } from "react";
import { playlistService } from "@/services/playlistService";
import { Song } from "@/types/song";

export const usePaginatedSortablePlaylistSongs = ( playlistId: string) => {
  const [sortableSongs, setSortableSongs] = useState<Song[]>([]);
  const [songsIdsBeforeChanges, setSongsIdsBeforeChanges] = useState<string[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [sortingMode, setSortingMode] = useState(false);
  const limit = 10000;

  const fetchLock = useRef(false);

  const fetchSortableSongs = useCallback(async (reset = false) => {
    if (fetchLock.current) return;
    fetchLock.current = true;

    try {
      if (reset) {
        setLoading(true);
        setHasMore(true);
      } else {
        setLoadingMore(true);
      }

      const offset = reset ? 0 : sortableSongs.length;
      const newSongs: Song[] = await playlistService.getPlaylistSongs(
        playlistId,
        offset,
        limit      
      );

      setSortableSongs(prev => {
        const merged = reset ? newSongs : [...prev, ...newSongs];
        const seen = new Set<string>();
        return merged.filter(p => {
          if (seen.has(p.id)) return false;
          seen.add(p.id);
          return true;
        });
      });

      setSongsIdsBeforeChanges(prev => {
        const merged = reset ? newSongs.map(p => p.id) : [...prev, ...newSongs.map(p => p.id)];
        const seen = new Set<string>();
        return merged.filter(p => {
          if (seen.has(p)) return false;
          seen.add(p);
          return true;
        });
      });

      setHasMore(newSongs.length === limit);
    } catch (error) {
      console.error("Error fetching playlists:", error);
      setHasMore(false);
    } finally {
      fetchLock.current = false;
      setLoading(false);
      setLoadingMore(false);
    }
  }, [playlistId]);

  const loadMore = useCallback(async () => {
    if (!hasMore || fetchLock.current) return;
    await fetchSortableSongs(false);
  }, [hasMore, fetchSortableSongs]);

  const onOrderChange = useCallback((songs: Song[]) => {
    console.log('Before update:', {
      currentIds: sortableSongs.map(s => s.id),
      newIds: songs.map(s => s.id)
    });
    setSortableSongs([...songs]);
    //setSongsIdsOrder(songs.map(s => s.id));
  }, [sortableSongs]);

  
  const reset = useCallback(() => {
    setSortableSongs([]);
    setSongsIdsBeforeChanges([]);
    setHasMore(true);
    setLoading(false);
    setLoadingMore(false);
  }, []);

  const startSortingMode = useCallback(() => {
    setSortingMode(true);
  }, []);

  const endSortingMode = useCallback(() => {
    setSortingMode(false);
  }, []);

  const saveOrder = useCallback(async () => {
    try {
      await playlistService.reorderPlaylistSongs(playlistId, songsIdsBeforeChanges, sortableSongs);
      // Salir del modo ordenamiento después de guardar exitosamente
      endSortingMode();
      // Refrescar la lista de canciones para asegurar sincronización con el backend
      await fetchSortableSongs(true);
    } catch (error) {
      console.error("Error saving playlist order:", error);
      throw error;
    }
  }, [playlistId, songsIdsBeforeChanges, sortableSongs, endSortingMode, fetchSortableSongs]);

  const cancelOrder = useCallback(async () => {
    await fetchSortableSongs(true);
    endSortingMode();
  }, [fetchSortableSongs, endSortingMode]);

  return {
    sortableSongs,
    songsIdsBeforeChanges,
    loading,
    loadingMore,  
    hasMore,
    fetchSortableSongs,
    loadMore,
    onOrderChange,
    reset,
    sortingMode,
    startSortingMode,
    endSortingMode,
    saveOrder,
    cancelOrder,
  };
};
