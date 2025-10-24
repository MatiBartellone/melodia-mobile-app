import { useEffect, useRef, useState, useCallback } from 'react';
import { unifiedSearch } from '../services/unifiedSearchService';
import { SearchType, SearchItem } from '../types';

export function useSearch(debounceMs = 1000) {
  const [query, setQuery] = useState("");
  const [activeType, setActiveType] = useState<SearchType>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<SearchItem[]>([]);
  const [topResult, setTopResult] = useState<SearchItem | undefined>(undefined);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  
  const search = useCallback(async (searchQuery: string, type: SearchType) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    if (!searchQuery.trim()) {
      setResults([]);
      setTopResult(undefined);
      setLoading(false);
      setError(null);
      return;
    }
    
    setLoading(true);
    setError(null);
    
    const controller = new AbortController();
    abortControllerRef.current = controller;
    
    try {
      const { topResult: top, results: searchResults } = await unifiedSearch(searchQuery, {
        type,
        page: 1,
        pageSize: 20,
        signal: controller.signal
      });
      
      if (!controller.signal.aborted) {
        setTopResult(top);
        setResults(searchResults);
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
  }, []);
  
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
    error, 
    results, 
    topResult, 
    cancelOngoing 
  };
}