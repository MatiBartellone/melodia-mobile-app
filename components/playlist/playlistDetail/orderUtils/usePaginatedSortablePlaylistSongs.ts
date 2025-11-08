import { useState, useRef, useCallback } from "react";
import { playlistService } from "@/services/playlistService";
import { Song } from "@/types/song";

export const usePaginatedSortablePlaylistSongs = ( playlistId: string,limit = 15) => {
  const [sortableSongs, setSortableSongs] = useState<Song[]>([]);
  const [songsIdsOrder, setSongsIdsOrder] = useState<string[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [sortingMode, setSortingMode] = useState(false);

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

      setSongsIdsOrder(prev => {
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
  }, [limit,sortableSongs.length]);

  const loadMore = useCallback(async () => {
    if (!hasMore || fetchLock.current) return;
    await fetchSortableSongs(false);
  }, [hasMore, fetchSortableSongs]);

  const onOrderChange = useCallback((songs: Song[]) => {
    setSortableSongs(songs);
  }, []);

  
  const reset = useCallback(() => {
    setSortableSongs([]);
    setSongsIdsOrder([]);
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

  const saveOrder = useCallback(() => {
    //aqui se debería comparar la lista de ids y la lista sorteable y los que sean diferentes enviarse a back
  }, []);

  const cancelOrder = useCallback(() => {
    reset();
    endSortingMode();
  }, [reset, endSortingMode]);

  return {
    sortableSongs,
    songsIdsOrder,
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
