export type SearchType = 'all' | 'songs' | 'albums' | 'artists' | 'playlists' | 'profiles' | 'genres' | 'catalog';

export type SearchItem = {
  id: string;
  type: string;
  title: string;
  image?: string;
  artist?: string;
  collection?: string;
  cover_url?: string;
  duration_ms?: number;
};