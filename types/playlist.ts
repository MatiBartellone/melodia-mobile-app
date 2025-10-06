export interface Playlist {
    id: string;
    name: string;
    public: boolean;
    image_url: string | null;
    cant_songs: number;
}
export interface PlaylistList {
    playlists: Playlist[];
}