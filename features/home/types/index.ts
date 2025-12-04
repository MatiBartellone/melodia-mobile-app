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
  
  // Para Made For You
  isMadeForYou?: boolean;
  madeForYouType?: "discover_weekly" | "daily_mix";
  badge?: string;
}

export interface HomeSection {
  title: string;
  cards: HomeCard[];
}
