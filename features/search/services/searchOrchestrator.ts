import { fetchUsers } from './searchService';
import { playlistService } from '@/services/playlistService';
import catalogService from '@/services/catalogService';
import { SearchType, SearchItem } from '../types';

type Mapper = (res: any) => Record<string, SearchItem[]>;

function formatDuration(ms?: number) {
  if (ms === undefined || ms === null) return undefined;
  const totalSeconds = Math.floor(ms / 1000);
  const s = Math.floor(totalSeconds % 60).toString().padStart(2, '0');
  const m = Math.floor(totalSeconds / 60).toString();
  return `${m}:${s} min`;
}

export class SearchOrchestrator {
  private serviceRegistry: Partial<Record<SearchType, (q: string, opts?: { signal?: AbortSignal }) => Promise<any>>> = {
    profiles: (q, opts) => fetchUsers(q, opts, "listener"),
    artists: (q, opts) => fetchUsers(q, opts, "artist"),
    users: (q, opts) => fetchUsers(q, opts),
    playlists: (q, opts) => playlistService.searchPlaylists(q, opts),
    songs: (q, opts) => catalogService.searchCatalog(q, "Song", opts),
    albums: (q, opts) => catalogService.searchCatalog(q, "Collection", opts),
    catalog: (q, opts) => catalogService.searchCatalog(q, undefined, opts),
  };

  private mappers: Record<string, Mapper> = {
    profiles: (profilesRes) => {
      const profiles = (profilesRes?.users ?? []).map((p: any) => ({
        id: p.id,
        type: 'Perfil',
        title: p.username,
        image: p.profilePhoto ?? undefined,
      }));
      return { profiles };
    },
    artists: (artistsRes) => {
      const artists = (artistsRes?.users ?? []).map((a: any) => ({
        id: a.id,
        type: 'Artista',
        title: a.username,
        image: a.profilePhoto ?? undefined,
      }));
      return { artists };
    },
    users: (usersRes) => {
      const items = usersRes?.users ?? [];
      const artists = items.filter((u: any) => u.role === 'artist').map((a: any) => ({
        id: a.id,
        type: 'Artista',
        title: a.username,
        image: a.profilePhoto ?? undefined,
      }));
      const profiles = items.filter((u: any) => !(u.role === 'artist')).map((u: any) => ({
        id: u.id,
        type: 'Perfil',
        title: u.username,
        image: u.profilePhoto ?? undefined,
      }));
      return { artists, profiles };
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
        type: `Canción • ${s.duration_ms} • ${s.artist}`,
        title: s.title,
        image: s.cover_url ?? undefined,
      }));
      return { songs };
    },
    albums: (albumsRes) => {
      const albums = (albumsRes?.items ?? []).map((a: any) => ({
        id: a.id,
        type: `Álbum • ${a.artist}`,
        title: a.title,
        image: a.cover_url ?? undefined,
      }));
      return { albums };
    },
    catalog: (catalogRes) => {
      const items = (catalogRes?.items ?? []).map((i: any) => ({
        id: i.id,
        type: i.type === 'song' ? `Canción • ${formatDuration(i.duration_ms)} • ${i.artist}` : `Álbum • ${i.artist}`,
        title: i.title,
        image: i.cover_url ?? undefined,
      }));
      return { items };
    },
  };

  async search(query: string, activeType: SearchType, controllersRef: React.RefObject<AbortController[]>): Promise<{ topResult?: SearchItem; results: SearchItem[] }> {
    const typesToFetch = activeType === 'all'
      ? ['users', 'playlists', 'catalog'] as SearchType[]
      : [activeType];

    const ctrls = typesToFetch.map(() => new AbortController());
        controllersRef.current = ctrls;
    
    const promises = typesToFetch.map((type, idx) => {
      const service = this.serviceRegistry[type];
      if (!service) return Promise.resolve(null);
      return service(query, { signal: ctrls[idx].signal }).then((res) => ({ type, res }));
    });

    const responses = await Promise.allSettled(promises);
    const groupedResults: Record<string, SearchItem[]> = {};
    
    responses.forEach((response) => {
      if (response.status === 'fulfilled' && response.value) {
        const { type, res } = response.value;
        const mapper = this.mappers[type];
        if (mapper) {
          const mapped = mapper(res);
          Object.assign(groupedResults, mapped);
        }
      }
    });

    const merged = Object.values(groupedResults).flat();
    const exactMatch = merged.find((it) => it.title?.toLowerCase() === query.trim().toLowerCase());

    return { topResult: exactMatch, results: merged };
  }
}