export interface Playlist {
    id: string;
    name: string;
    public: boolean;
    frontpage_image_url: string | null;
    cant_songs: number;
}
export interface PlaylistList {
    playlists: Playlist[];
}