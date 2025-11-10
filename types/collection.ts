export interface Collection {
  id: string;
  type: string;
  title: string;
  artists_ids: string[];
  artist_names: string[];
  created_at: string;
  published_at: string;
  cover_url: string;
  state: string;
  scheduled_date?: string;
}