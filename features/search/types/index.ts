export type SearchType = 'all' | 'songs' | 'albums' | 'artists' | 'playlists' | 'profiles' | 'genres' | 'catalog' | 'users';

export type SearchItem = { 
  id: string; 
  type: string; 
  title: string; 
  image?: string;
};