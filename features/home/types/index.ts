export interface HomeCard {
  artist_id?: string;
  collection_id?: string;
  id?: string;
  title?: string;
  imageUrl?: string;
  subtitle?: string;

  likedSongsPlaylist?: boolean;

  isNewRelease?: boolean;
  isUpcomingRelease?: boolean;
  songsIds?: string[];
  scheduled_date?: string; // Para la cuenta regresiva
}

export interface HomeSection {
  title: string;
  cards: HomeCard[];
}
