import { useState, useRef, useCallback } from "react";
import { Playlist } from "@/types/playlist";
import { playlistService } from "@/services/playlistService";

export const usePaginatedPlaylists = (pageSize = 20, excludeMadeForYou = false) => {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchLock = useRef(false);

  const fetchPlaylists = useCallback(async (reset = false) => {
    if (fetchLock.current) return;
    fetchLock.current = true;

    try {
      if (reset) {
        setLoading(true);
        setPage(1);
        setHasMore(true);
      } else {
        setLoadingMore(true);
      }

      const currentPage = reset ? 1 : page;
      const { playlists: newPlaylists } = await playlistService.searchPlaylists(
        "",
        undefined,
        currentPage,
        pageSize,
        true,
        excludeMadeForYou
      );

      setPlaylists(prev => {
        const merged = reset ? newPlaylists : [...prev, ...newPlaylists];
        const seen = new Set<string>();
        return merged.filter(p => {
          if (seen.has(p.id)) return false;
          seen.add(p.id);
          return true;
        });
      });

      setHasMore(newPlaylists.length === pageSize);
      if (!reset) setPage(prev => prev + 1);
    } catch (error) {
      console.error("Error fetching playlists:", error);
      setHasMore(false);
    } finally {
      fetchLock.current = false;
      setLoading(false);
      setLoadingMore(false);
    }
  }, [page, pageSize, excludeMadeForYou]);

  const loadMore = useCallback(async () => {
    if (!hasMore || fetchLock.current) return;
    await fetchPlaylists(false);
  }, [hasMore, fetchPlaylists]);

  const refresh = useCallback(async () => {
    await fetchPlaylists(true);
  }, [fetchPlaylists]);

  const addPlaylist = useCallback((playlist: Playlist) => {
    setPlaylists(prev => [playlist, ...prev.filter(p => p.id !== playlist.id)]);
  }, []);

  const updatePlaylist = useCallback((updated: Playlist) => {
    setPlaylists(prev => prev.map(p => (p.id === updated.id ? updated : p)));
  }, []);

  const removePlaylist = useCallback((playlistId: string) => {
    setPlaylists(prev => prev.filter(p => p.id !== playlistId));
  }, []);

  
  const reset = useCallback(() => {
    setPlaylists([]);
    setPage(1);
    setHasMore(true);
    setLoading(false);
    setLoadingMore(false);
  }, []);


  return {
    playlists,
    loading,
    loadingMore,
    hasMore,
    fetchPlaylists,
    loadMore,
    refresh,
    addPlaylist,
    updatePlaylist,
    removePlaylist,
    reset,
  };
};
