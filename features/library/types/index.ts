export type LibraryItemType = "playlist" | "collection";

export interface LibraryItem {
  id: string;
  type: LibraryItemType;
  title?: string;
  imageUrl?: string;
  subtitle?: string;
  creator?: string;
  // Metadatos adicionales según el tipo
  // Para playlists
  isPublic?: boolean;
  // Para colecciones
  year?: number;
  artistNames?: string[];
  isScheduled?: boolean;
  // Estado de carga
  isLoading?: boolean;
}

export interface LibrarySection {
  title: string;
  items: LibraryItem[];
}
