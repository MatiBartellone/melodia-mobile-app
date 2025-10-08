import { useEffect, useRef, useState } from 'react';
import { fetchUsers } from '../services/searchService';
import { playlistService } from "@/services/playlistService";
import catalogService from '@/services/catalogService';

export type SearchType = 'all' | 'songs' | 'albums' | 'artists' | 'playlists' | 'profiles' | 'genres' | 'catalog';
export type SearchItem = { id: string; type: string; title: string; image?: string };
type Mapper = (item: any) => Record<string, SearchItem[]>;

export function useSearch(debounceMs = 3000) {
  const [query, setQuery] = useState("");
  const [activeType, setActiveType] = useState<SearchType>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<SearchItem[]>([]);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const controllersRef = useRef<AbortController[]>([]);

  function cancelOngoing() {
    controllersRef.current.forEach((c) => c.abort());
    controllersRef.current = [];
  }

  const serviceRegistry: Partial<Record<SearchType, (q: string, opts?: { signal?: AbortSignal }) => Promise<any>>> = {
    profiles: (q, opts) => fetchUsers(q, opts),
    playlists: (q, opts) => playlistService.searchPlaylists(q, opts),
    songs: (q, opts) => catalogService.searchCatalog(q, "Song", opts),
    albums: (q, opts) => catalogService.searchCatalog(q, "Collection", opts),
    catalog: (q, opts) => catalogService.searchCatalog(q, undefined, opts),
  };

  const mappers: Record<string, Mapper> = {
    profiles: (usersRes) => {
      const profiles = (usersRes?.users ?? []).map((u: any) => ({
        id: u.id,
        type: u.role === 'listener' ? 'Perfil' : 'Artista',
        title: u.username,
        image: u.profilePhoto ?? undefined,
      }));
      return { profiles };
    },
    playlists: (playlistsRes) => {
      const playlists = (playlistsRes?.playlists ?? []).map((p: any) => ({
        id: p.id,
        type: 'Playlist',
        title: p.name,
        image: p.frontpage_image_url ?? undefined,
      }));
      return { playlists };
    },
    songs: (songsRes) => {
      const songs = (songsRes?.items ?? []).map((s: any) => ({
        id: s.id,
        type: `Canción • ${s.artist}`,
        title: s.title,
        image: undefined,
      }));
      return { songs };
    },
    albums: (albumsRes) => {
      const albums = (albumsRes?.items ?? []).map((a: any) => ({
        id: a.id,
        type: `Álbum • ${a.artist}`,
        title: a.title,
        image: a.cover ?? undefined,
      }));
      return { albums };
    },
    catalog: (catalogRes) => {
      const items = (catalogRes?.items ?? []).map((i: any) => ({
        id: i.id,
        type: i.type === 'song' ? `Canción • ${i.artist}` : `Álbum • ${i.artist}`,
        title: i.title,
        image: i.cover ?? undefined,
      }));
      return { items };
    },
  };

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!query.trim()) { setResults([]); setLoading(false); setError(null); cancelOngoing(); return; }

    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      setError(null);
      cancelOngoing();

      try {
        const typesToFetch = activeType === 'all'
          ? ['profiles', 'playlists', 'catalog'] as SearchType[]
          : [activeType];
        const ctrls = typesToFetch.map(() => new AbortController());
        controllersRef.current = ctrls;
        
        const promises = typesToFetch.map((type, idx) => {
          const service = serviceRegistry[type];
          if (!service) return Promise.resolve(null);
          return service(query, { signal: ctrls[idx].signal }).then((res) => ({ type, res }));
        });

        const responses = await Promise.allSettled(promises);

        const groupedResults: Record<string, SearchItem[]> = {};
        responses.forEach((response) => {
          if (response.status === 'fulfilled' && response.value) {
            const { type, res } = response.value;
            const mapper = mappers[type];
            if (mapper) {
              const mapped = mapper(res);
              Object.assign(groupedResults, mapped);
            }
          }
        });

        setResults(Object.values(groupedResults).flat());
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

  return { query, setQuery, activeType, setActiveType, loading, error, results, cancelOngoing };
}

