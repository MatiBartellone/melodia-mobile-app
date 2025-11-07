import { useState, useRef, useCallback } from "react";
import { playlistService } from "@/services/playlistService";
import { Song } from "@/types/song";

export const usePaginatedPlaylistSongs = ( playlistId: string,pageSize = 10) => {
  const [songs, setSongs] = useState<Song[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchLock = useRef(false);

  const fetchPlaylistSongs = useCallback(async (reset = false) => {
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
      const newSongs: Song[] = await playlistService.getPlaylistSongs(
        playlistId,
        currentPage,
        pageSize      
      );

      setSongs(prev => {
        const merged = reset ? newSongs : [...prev, ...newSongs];
        const seen = new Set<string>();
        return merged.filter(p => {
          if (seen.has(p.id)) return false;
          seen.add(p.id);
          return true;
        });
      });

      setHasMore(newSongs.length === pageSize);
      if (!reset) setPage(prev => prev + 1);
    } catch (error) {
      console.error("Error fetching playlists:", error);
      setHasMore(false);
    } finally {
      fetchLock.current = false;
      setLoading(false);
      setLoadingMore(false);
    }
  }, [page, pageSize]);

  const loadMore = useCallback(async () => {
    if (!hasMore || fetchLock.current) return;
    await fetchPlaylistSongs(false);
  }, [hasMore, fetchPlaylistSongs]);

  const refresh = useCallback(async () => {
    await fetchPlaylistSongs(true);
  }, [fetchPlaylistSongs]);

  const addSong = useCallback((song: Song) => {
    setSongs(prev => [song, ...prev.filter(s => s.id !== song.id)]);
  }, []);


  const removeSong = useCallback((songId: string) => {
    setSongs(prev => prev.filter(s => s.id !== songId));
  }, []);

  
  const reset = useCallback(() => {
    setSongs([]);
    setPage(1);
    setHasMore(true);
    setLoading(false);
    setLoadingMore(false);
  }, []);


  return {
    songs,
    loading,
    loadingMore,
    hasMore,
    fetchPlaylistSongs,
    loadMore,
    refresh,
    addSong,
    removeSong,
    reset,
  };
};
