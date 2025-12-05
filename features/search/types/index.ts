export type SearchType = 'all' | 'song' | 'album' | 'artist' | 'playlist' | 'listener' | 'genre' | 'catalog' | 'user';

export type SearchItem = {
  id: string;
  type: SearchType;
  title: string;
  subtitle?: string;
  image?: string;
  score: number;
  artist?: string;
  collection?: string;
  cover_url?: string;
  duration_ms?: number;
  hasVideo?: boolean;
  metadata?: {
    state?: string;
    anticipated?: boolean;
    canPlay?: boolean;
    isScheduled?: boolean;
    statusLabel?: string | null; // "Anticipada" | "Programada" | null
    borderColor?: string | null; // Color hex del borde para estados especiales
    [key: string]: any;
  };
};
