import { useEffect, useRef, useState, useCallback } from 'react';
import { unifiedSearch } from '../services/unifiedSearchService';
import { SearchType, SearchItem } from '../types';

export function useSearch(debounceMs = 1000, userCountry = '') {
  const [query, setQuery] = useState("");
  const [activeType, setActiveType] = useState<SearchType>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<SearchItem[]>([]);
  const [topResult, setTopResult] = useState<SearchItem | undefined>(undefined);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  
  const search = useCallback(async (searchQuery: string, type: SearchType) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    if (!searchQuery.trim()) {
      setResults([]);
      setHasMore(false);
      setTopResult(undefined);
      setLoading(false);
      setError(null);
      return;
    }
    
    setLoading(true);
    setTopResult(undefined);
    setError(null);
    
    const controller = new AbortController();
    abortControllerRef.current = controller;
    
    try {
      const { topResult: top, results: searchResults, more } = await unifiedSearch(searchQuery, {
        type,
        page: 1,
        pageSize: 10,
        signal: controller.signal,
        userCountry
      });

      if (!controller.signal.aborted) {
        setTopResult(top);
        setResults(searchResults);
        setPage(1);
        setHasMore(!!more);
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Search error:', err);
        setError(err.message || 'Error buscando resultados');
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  }, [userCountry]);
  
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    
    debounceRef.current = setTimeout(() => {
      search(query, activeType);
    }, debounceMs);
    
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, [query, activeType, debounceMs, search]);

  const loadMore = useCallback(async () => {
    if (!query.trim()) return;
    if (!hasMore) return;
    if (loadingMore) return;

    setLoadingMore(true);
    const controller = new AbortController();
    try {
      const nextPage = page + 1;
      const { results: moreResults, more } = await unifiedSearch(query, {
        type: activeType,
        page: nextPage,
        pageSize: 10,
        signal: controller.signal,
        userCountry
      });

      setResults((prev) => [...prev, ...(moreResults || [])]);
      setPage(nextPage);
      setHasMore(!!more);
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Load more search error:', err);
        setError(err.message || 'Error cargando más resultados');
      }
    } finally {
      setLoadingMore(false);
    }
  }, [query, activeType, hasMore, loadingMore, page, userCountry]);

  const cancelOngoing = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);
  
  return { 
    query, 
    setQuery, 
    activeType, 
    setActiveType, 
    loading, 
    setLoading,
    loadingMore,
    hasMore,
    error, 
    results, 
    topResult, 
    page,
    loadMore,
    cancelOngoing 
  };
}