export type SearchType = 'all' | 'song' | 'album' | 'artist' | 'playlist' | 'profile' | 'genre' | 'catalog' | 'user';

export type SearchItem = {
  id: string;
  type: SearchType;
  title: string;
  subtitle?: string;
  image?: string;
  score: number;
};