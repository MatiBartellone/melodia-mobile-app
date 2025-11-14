import { useState, useRef, useCallback } from "react";
import { playlistService } from "@/services/playlistService";
import { Song } from "@/types/song";

export const usePaginatedPlaylistSongs = ( playlistId: string,limit = 15) => {
  const [songs, setSongs] = useState<Song[]>([]);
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
        setHasMore(true);
      } else {
        setLoadingMore(true);
      }

      const offset = reset ? 0 : songs.length;
      const newSongs: Song[] = await playlistService.getPlaylistSongs(
        playlistId,
        offset,
        limit      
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

      setHasMore(newSongs.length === limit);
    } catch (error) {
      console.error("Error fetching playlists:", error);
      setHasMore(false);
    } finally {
      fetchLock.current = false;
      setLoading(false);
      setLoadingMore(false);
    }
  }, [limit,songs.length]);

  const loadMore = useCallback(async () => {
    if (!hasMore || fetchLock.current) return;
    await fetchPlaylistSongs(false);
  }, [hasMore, fetchPlaylistSongs]);

  const refresh = useCallback(async () => {
    await fetchPlaylistSongs(true);
  }, [fetchPlaylistSongs]);

  const addSong = useCallback((song: Song, allPagesLoaded: boolean) => {
    if (!allPagesLoaded ) return;
    setSongs(prev => 
      prev.some(s => s.id === song.id) 
        ? prev 
        : [...prev, song]
    );
  }, []);


  const removeSong = useCallback((songId: string) => {
    setSongs(prev => prev.filter(s => s.id !== songId));
  }, []);

  
  const reset = useCallback(() => {
    setSongs([]);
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
