import { useEffect, useRef, useState } from 'react';
import { fetchUsers } from '../services/searchService';
import { playlistService } from "@/services/playlistService";

function parseRole(role: string) {
    switch (role) {
        case 'listener':
            return 'Perfil';
        case 'artist':
            return 'Artista';
        default:
            return role;
    }
}

export type SearchType = 'all' | 'songs' | 'albums' | 'artists' | 'playlists' | 'profiles' | 'genres';
export type SearchItem = { id: string; type: string; title: string; image?: string };

export function useSearch(debounceMs = 3000) {
    const [query, setQuery] = useState("");
    const [activeType, setActiveType] = useState<SearchType>('all');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<Record<string, SearchItem[]>>({});

    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const controllersRef = useRef<AbortController[]>([]);

  function cancelOngoing() {
    controllersRef.current.forEach((c) => c.abort());
    controllersRef.current = [];
  }

    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        if (!query.trim()) { setResults({}); setLoading(false); return; }

    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      setError(null);
      cancelOngoing();

            //la idea es dejarlo asi para que sea escalable a la busqueda unificada
            const ctrlPlaylists = new AbortController();
            const ctrlUsers = new AbortController();
            controllersRef.current = [ctrlUsers, ctrlPlaylists];

            try {
                const [usersRes, playlistsRes] = await Promise.all([
                    fetchUsers(query, { signal: ctrlUsers.signal }),
                    playlistService.searchPlaylists(query, { signal: ctrlPlaylists.signal }),
                ]);

                const users = (usersRes?.users ?? []).map((u: any) => ({ id: u.id, type: parseRole(u.role), title: u.username, image: u.profilePhoto ?? undefined }));
                const playlists = (playlistsRes?.playlists ?? []).map((p: any) => ({ id: p.id, type: 'Playlist', title: p.name, image: p.frontpage_image_url ?? undefined }));
                const grouped = { users, playlists };
                setResults(grouped);
            } catch (err: any) {
                console.error('Search error', err);
                if (err.name !== 'AbortError') setError(err.message || 'Error buscando resultados');
            } finally {
                setLoading(false);
            }
        }, debounceMs);

        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current);
            cancelOngoing();
        };
    }, [query]);

    return { query, setQuery, activeType, setActiveType, loading, error, results, cancelOngoing };
}

