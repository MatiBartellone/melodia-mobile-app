export interface Playlist {
    id: string;
    name: string;
    public: boolean;
    frontpage_image_url: string | null;
    cant_songs: number;
    owner_id: string;
    owner_name?: string;
    playlist_type?: string; // "discover_weekly", "daily_mix_01", etc.
    hidden?: boolean;
}
export interface PlaylistList {
    playlists: Playlist[];
}
export interface PlaylistSong {
    playlist_id: string;
    song_id: string
}
export type PlaylistsContextType = {
    playlists: Playlist[];
    loading: boolean;
    loadingMore: boolean;
    hasMore: boolean;
    fetchPlaylists: (reset?: boolean) => Promise<void>;
    loadMore: () => Promise<void>;
    addPlaylist: (playlist: Playlist) => void;
    removePlaylist: (playlistId: string) => void;
    refresh: () => Promise<void>;
    updatePlaylist: (playlist: Playlist) => void;
};

export interface PlaylistPhotoFrontpage {
    photo_frontpage: string;
}

export interface MyTopArtistsLikedItem{
    artist_id: string;
    repetition: number;
}
export interface MyTopArtistsLikedResponse{
    top_artists_liked: MyTopArtistsLikedItem[];
}