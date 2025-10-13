import { useEffect, useRef, useState } from 'react';
import { SearchOrchestrator } from '../services/searchOrchestrator';
import { SearchType, SearchItem } from '../types';

export function useSearch(debounceMs = 1000) {
  const [query, setQuery] = useState("");
  const [activeType, setActiveType] = useState<SearchType>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<SearchItem[]>([]);
  const [topResult, setTopResult] = useState<SearchItem | undefined>(undefined);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const controllersRef = useRef<AbortController[]>([]);
  const orchestrator = useRef(new SearchOrchestrator());

  function cancelOngoing() {
    controllersRef.current.forEach((c) => c.abort());
    controllersRef.current = [];
  }

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!query.trim()) { 
      setResults([]);
      setTopResult(undefined);
      setLoading(false); 
      setError(null); 
      cancelOngoing(); 
      return; 
    }

    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      setError(null);
      cancelOngoing();

      try {
        const { topResult: top, results: searchResults } = await orchestrator.current.search(query, activeType, controllersRef);
        setTopResult(top);
        setResults(searchResults);
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          console.error('Search error', err);
          setError(err.message || 'Error buscando resultados');
        }
      } finally {
        setLoading(false);
      }
    }, debounceMs);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      cancelOngoing();
    };
  }, [query, activeType, debounceMs]);

  return { query, setQuery, activeType, setActiveType, loading, error, results, topResult, cancelOngoing };
}