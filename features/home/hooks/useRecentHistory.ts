import { useCallback, useEffect, useState, useRef } from "react";
import playbackService, { HistoryFilters, HistoryItem } from "@/services/playbackService";
import { HomeCard, HomeSection } from "../types";


export function useRecentHistory(filters: HistoryFilters = {}) {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);
  
  const lastOffsetRef = useRef(0);

  const mapHistoryToCard = useCallback((item: HistoryItem): HomeCard => ({
    id: `${item.song.song_id}-${item.played_at}`,
    title: item.song.title,
    imageUrl: item.song.cover_url,
    subtitle: item.song.artists_names?.join(", ") ?? "",
    collection_id: item.song.collection_id,
    artist_id: '',
  }), []);

  const loadInitialHistory = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await playbackService.getPlaybackHistory(filters);
      setItems(data);
      setHasMore(data.length > 0);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
      console.error("useRecentHistory loadInitialHistory error", e);
    } finally {
      setIsLoading(false);
    }
  }, [JSON.stringify(filters)]);

  const loadMore = useCallback(async () => {
    if (!hasMore || isFetchingMore) return;
    
    setIsFetchingMore(true);
    try {
      const skip = items.length;
      const more = await playbackService.getPlaybackHistory({ ...filters, skip });
      setItems((prev) => [...prev, ...more]);
      setHasMore(more.length > 0);
    } catch (e) {
      console.error("useRecentHistory loadMore error", e);
    } finally {
      setIsFetchingMore(false);
    }
  }, [hasMore, isFetchingMore, items.length, JSON.stringify(filters)]);

  const refresh = useCallback(async () => {
    try {
      const data = await playbackService.getPlaybackHistory(filters);
      setItems(data);
      setHasMore(data.length > 0);
    } catch (e) {
      console.error("useRecentHistory refresh error", e);
    }
  }, [JSON.stringify(filters)]);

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
