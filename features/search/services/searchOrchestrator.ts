import { fetchUsers } from './searchService';
import { playlistService } from '@/services/playlistService';
import catalogService from '@/services/catalogService';
import { SearchType, SearchItem } from '../types';
import { mapProfile, mapArtist, mapUser, mapPlaylist, mapSong, mapAlbum, mapCollection } from './mappers';
import { kWayMerge } from './utils';

type Mapper = (res: any) => Record<string, SearchItem[]>;


export class SearchOrchestrator {
  private serviceRegistry: Partial<Record<SearchType, (q: string, opts?: { signal?: AbortSignal }) => Promise<any>>> = {
    profile: (q, opts) => fetchUsers(q, opts, "listener"),
    artist: (q, opts) => fetchUsers(q, opts, "artist"),
    user: (q, opts) => fetchUsers(q, opts),
    playlist: (q, opts) => playlistService.searchPlaylists(q, opts),
    song: (q, opts) => catalogService.searchCatalog(q, "Song", opts, { 
      state: "Publicado|Programado" 
    }),
    album: (q, opts) => catalogService.searchCatalog(q, "Collection", opts, { 
      state: "Publicado|Programado" 
    }),
    catalog: (q, opts) => catalogService.searchCatalog(q, undefined, opts, { 
      state: "Publicado|Programado" 
    }),
  };

  private mappers: Partial<Record<SearchType, Mapper>> = {
    profile: (profilesRes) => {
      const profiles = (profilesRes?.users ?? []).map(mapProfile);
      return { profiles };
    },
    artist: (artistsRes) => {
      const artists = (artistsRes?.users ?? []).map(mapArtist);
      return { artists };
    },
    user: (usersRes) => {
      const users = (usersRes?.users ?? []).map(mapUser);
      return { users };
    },
    playlist: (playlistsRes) => {
      const playlists = (playlistsRes?.playlists ?? []).map(mapPlaylist);
      return { playlists };
    },
    song: (songsRes) => {
      const songs = (songsRes?.items ?? []).map(mapSong);
      return { songs };
    },
    album: (albumsRes) => {
      const albums = (albumsRes?.items ?? []).map(mapAlbum);
      return { albums };
    },
    catalog: (catalogRes) => {
      const catalog = (catalogRes?.items ?? []).map(mapCollection);
      return { catalog };
    },
  };

  async search(query: string, activeType: SearchType, controllersRef: React.RefObject<AbortController[]>): Promise<{ topResult?: SearchItem; results: SearchItem[] }> {
    const typesToFetch = activeType === 'all'
      ? ['user', 'playlist', 'catalog'] as SearchType[]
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

    const merged = kWayMerge(groupedResults);
    const exactMatch = merged.find((it) => it.title?.toLowerCase() === query.trim().toLowerCase());

    return { topResult: exactMatch, results: merged };
  }
}