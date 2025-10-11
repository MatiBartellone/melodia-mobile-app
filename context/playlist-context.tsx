import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { playlistService } from "@/services/playlistService";
import { Playlist } from "@/types/playlist";

type PlaylistsContextType = {
  playlists: Playlist[];
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  fetchPlaylists: (reset?: boolean) => Promise<void>;
  loadMore: () => Promise<void>;
  addPlaylist: (playlist: Playlist) => void;
  removePlaylist: (playlistId: string) => void;
  updatePlaylist: (playlist: Playlist) => void;
  refresh: () => Promise<void>;
};

const PlaylistsContext = createContext<PlaylistsContextType | null>(null);

export const PlaylistsProvider = ({ children }: { children: React.ReactNode }) => {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const PAGE_SIZE = 10;

  const fetchPlaylists = useCallback(async (reset = false) => {
    try {
      if (reset) {
        setLoading(true);
        setHasMore(true);
        setPage(1);
      } else if (page > 1) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      const data = await playlistService.getPlaylists(reset ? 1 : page, PAGE_SIZE, true);

      if (reset) {
        setPlaylists(data.playlists);
      } else {
        setPlaylists((prev) => [...prev, ...data.playlists]);
      }

      if (data.playlists.length < PAGE_SIZE) {
        setHasMore(false);
      } else {
        setHasMore(true);
      }

      if (reset) setPage(1);
      else setPage((prev) => prev + 1);
    } catch (error) {
      console.error("Error fetching playlists:", error);
      setHasMore(false);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [page]);

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    await fetchPlaylists(false);
  }, [fetchPlaylists, loadingMore, hasMore]);

  const refresh = async () => {
    await fetchPlaylists(true);
  };

  const addPlaylist = (playlist: Playlist) => {
    setPlaylists((prev) => [playlist, ...prev]);
  };

  const removePlaylist = (playlistId: string) => {
    setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
  };
  const updatePlaylist = (updated: Playlist) => {
    setPlaylists((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
  };
  

  useEffect(() => {
    fetchPlaylists(true);
  }, []);

  return (
    <PlaylistsContext.Provider
      value={{
        playlists,
        loading,
        loadingMore,
        hasMore,
        fetchPlaylists,
        loadMore,
        addPlaylist,
        removePlaylist,
        updatePlaylist,
        refresh,
      }}
    >
      {children}
    </PlaylistsContext.Provider>
  );
};

export const usePlaylists = () => {
  const context = useContext(PlaylistsContext);
  if (!context) throw new Error("usePlaylists debe usarse dentro de un PlaylistsProvider");
  return context;
};
