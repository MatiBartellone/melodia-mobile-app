import { useCallback, useEffect, useState, useRef } from "react";
import playbackService, { HistoryFilters, HistoryItem } from "@/services/playbackService";
import { HomeCard, HomeSection } from "../types";

// Create a stable empty filters object outside the component
const DEFAULT_FILTERS: HistoryFilters = {};

export function useRecentHistory(filters: HistoryFilters = DEFAULT_FILTERS) {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);
  
  const lastOffsetRef = useRef(0);
  const loadingRef = useRef(false);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const mapHistoryToCard = useCallback((item: HistoryItem): HomeCard => ({
    id: `${item.song.song_id}-${item.played_at}`,
    title: item.song.title,
    imageUrl: item.song.cover_url,
    subtitle: item.song.artists_names?.join(", ") ?? "",
    collection_id: item.song.collection_id,
    artist_id: '',
  }), []);

  const loadInitialHistory = useCallback(async () => {
    if (loadingRef.current) {
      return;
    }
    
    loadingRef.current = true;
    setIsLoading(true);
    setError(null);
    try {
      const data = await playbackService.getPlaybackHistory(filtersRef.current);
      setItems(data);
      setHasMore(data.length > 0);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
      console.error("useRecentHistory loadInitialHistory error", e);
    } finally {
      setIsLoading(false);
      loadingRef.current = false;
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (!hasMore || isFetchingMore) return;
    
    setIsFetchingMore(true);
    try {
      const skip = items.length;
      const more = await playbackService.getPlaybackHistory({ ...filtersRef.current, skip });
      setItems((prev) => [...prev, ...more]);
      setHasMore(more.length > 0);
    } catch (e) {
      console.error("useRecentHistory loadMore error", e);
    } finally {
      setIsFetchingMore(false);
    }
  }, [hasMore, isFetchingMore, items.length]);
  
  const refresh = useCallback(async () => {
    if (loadingRef.current) {
      return;
    }
    
    loadingRef.current = true;
    try {
      const data = await playbackService.getPlaybackHistory(filtersRef.current);
      setItems(data);
      setHasMore(data.length > 0);
    } catch (e) {
      console.error("useRecentHistory refresh error", e);
    } finally {
      loadingRef.current = false;
    }
  }, []);

  const resetState = useCallback(() => {
    setItems([]);
    setIsLoading(false);
    setIsFetchingMore(false);
    setError(null);
    setHasMore(true);
    lastOffsetRef.current = 0;
  }, []);

  useEffect(() => {
    loadInitialHistory();
    return () => {
      resetState();
    };
  }, [loadInitialHistory, resetState]);

  // Filtrar items para que no haya repetidos por song_id
  const uniqueItems = items.filter((item, index, self) =>
    self.findIndex(i => i.song.song_id === item.song.song_id) === index
  );
  const section: HomeSection | null = uniqueItems.length > 0 ? {
    title: "Escuchado recientemente",
    cards: uniqueItems.map(mapHistoryToCard),
  } : null;

  return {
    section,
    items,
    isLoading,
    isFetchingMore,
    error,
    hasMore,
    loadMore,
    refresh,
    resetState,
    lastOffsetRef,
  };
}
