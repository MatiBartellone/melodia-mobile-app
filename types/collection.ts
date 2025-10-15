export interface Collection {
  id: string;
  type: string;
  title: string;
  artist_ids: string[];
  artist_names: string[];
  created_at: string;
  cover_url: string;
  state: string;
}