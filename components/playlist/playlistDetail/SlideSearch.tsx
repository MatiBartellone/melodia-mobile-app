import { useState, useEffect } from "react";
import catalogService from "@/services/catalogService";
import type { SearchItem } from "@/features/search";

export function useSlideSearch(debounce = 300) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchItem[]>([]);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [errorSearch, setErrorSearch] = useState<string | null>(null);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setErrorSearch(null);
      return;
    }

    const timer = setTimeout(async () => {
      setLoadingSearch(true);
      try {
        const res = await catalogService.searchCatalog(query);
        setResults(res?.items || []);
        setErrorSearch(null);
      } catch (err: any) {
        setErrorSearch(err.message || "Error al buscar");
        setResults([]);
      } finally {
        setLoadingSearch(false);
      }
    }, debounce);

    return () => clearTimeout(timer);
  }, [query, debounce]);

  return { query, setQuery, results, loadingSearch, errorSearch };
}
