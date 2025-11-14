export interface TopShortcutsResponse {
  shortcuts: Array<{
    id: string;
    type_item: string;
  }>;
}

export interface NewReleasesFromArtistsResponse {
  collection_id: string;
  title: string;
  artists_names: string[];
  cover_url: string;
  songs_id: string[];
  scheduled_date?: string; // Para próximos lanzamientos
}