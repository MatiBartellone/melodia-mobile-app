export interface Song {
    id: string;
    title: string;
    cover_url: string | null;
    artists: string[];
    artists_names: string[];
    collection_id: string | null;
    collection_name: string | null;
    track_number: number | null;
    duration_ms: number | null;
    regions: string[] | null;
    genres: string[] | null;
    state: string | null;
    created_at: string | null;
    updated_at: string | null;
    anticipated?: boolean;
    has_video?: boolean;
    artist?: string;
}

export function createUnknownSong(id: string): Song {
    return {
        id: id,
        title: `Desconocido ${id}`,
        cover_url: null,
        artists: ["desconocido"],
        artists_names: ["Desconocido"],
        collection_id: null,
        collection_name: null,
        track_number: null,
        duration_ms: null,
        regions: null,
        genres: null,
        state: null,
        created_at: null,
        updated_at: null,
    };
}
