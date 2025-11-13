export interface HomeCard {
  artist_id?: string;
  collection_id?: string;
  id?: string;
  title?: string;
  imageUrl?: string;
  subtitle?: string;

  likedSongsPlaylist?: boolean;

  isNewRelease?: boolean;
  songsIds?: string[];
}

export interface HomeSection {
  title: string;
  cards: HomeCard[];
}
