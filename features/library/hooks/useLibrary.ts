import { useCallback, useEffect, useState, useRef } from "react";
import { LibraryItem, LibraryItemType } from "../types";
import { playlistService } from "@/services/playlistService";
import catalogService from "@/services/catalogService";
import usersService from "@/services/usersService";

const ITEMS_PER_BATCH = 10;

export function useLibrary() {
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [currentOffset, setCurrentOffset] = useState(0);
  
  // Track last offset to prevent spurious onEndReached calls
  const lastOffsetRef = useRef(0);


  const getItemType = (id: string): LibraryItemType => {
    return id.length === 36 ? "playlist" : "collection";
  };


  const loadItemMetadata = async (id: string, type: LibraryItemType): Promise<LibraryItem> => {
    try {
      if (type === "playlist") {
        const playlist = await playlistService.getPlaylistById(id);
        
        // Obtener el nombre del dueño si no viene en la respuesta
        let ownerName = playlist.owner_name;
        if (!ownerName && playlist.owner_id) {
          try {
            const owner = await usersService.fetchUserById(playlist.owner_id);
            ownerName = owner.username || owner.displayName;
          } catch (e) {
            console.warn("No se pudo obtener el nombre del dueño de la playlist", e);
          }
        }
        
        return {
          id: playlist.id,
          type: "playlist",
          title: playlist.name,
          imageUrl: playlist.frontpage_image_url || undefined,
          subtitle: `${playlist.cant_songs || 0} canciones`,
          creator: ownerName || undefined,
          isPublic: playlist.public,
          isLoading: false,
        };
      } else {
        const collection = await catalogService.getCollectionById(id);
        const publishedTs = Date.parse(collection.published_at ?? "") || 0;
        const createdTs = Date.parse(collection.created_at ?? "") || 0;
        const year = publishedTs || createdTs
          ? new Date(publishedTs || createdTs).getFullYear()
          : undefined;

        // Capitalizar el tipo de colección
        const collectionType = collection.type 
          ? collection.type.charAt(0).toUpperCase() + collection.type.slice(1).toLowerCase()
          : 'Colección';

        // Usar artist_names (sin s en artist) del backend
        const artistNames = collection.artist_names || collection.artists_names;
        
        // Verificar si está programada (estado "scheduled")
        const isScheduled = collection.state === "scheduled" && !!collection.scheduled_date;

        return {
          id: collection.id,
          type: "collection",
          title: collection.title,
          imageUrl: collection.cover_url || undefined,
          subtitle: collectionType,
          creator: Array.isArray(artistNames) 
            ? artistNames.join(", ") 
            : undefined,
          year,
          artistNames: artistNames,
          isScheduled,
          isLoading: false,
        };
      }
    } catch (e) {
      console.error(`useLibrary: Error loading metadata for ${type} ${id}:`, e);
      return {
        id,
        type,
        title: "Error al cargar",
        isLoading: false,
      };
    }
  };

  const loadInitialLibrary = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const ids = await playlistService.getMyLibraryPlaylists(0, ITEMS_PER_BATCH);

      if (ids.length === 0) {
        setItems([]);
        setHasMore(false);
        setIsLoading(false);
        return;
      }

      const firstBatch = ids;
      
      const skeletonItems: LibraryItem[] = firstBatch.map(id => ({
        id,
        type: getItemType(id),
        isLoading: true,
      }));
      
      setItems(skeletonItems);
      setCurrentOffset(ITEMS_PER_BATCH);
      setHasMore(ids.length === ITEMS_PER_BATCH); 

      const loadedItems = await Promise.all(
        firstBatch.map(id => loadItemMetadata(id, getItemType(id)))
      );

      setItems(loadedItems);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
      console.error("useLibrary: loadInitialLibrary error", e);
    } finally {
      setIsLoading(false);
    }
  }, []);


  const loadMore = useCallback(async () => {
    if (!hasMore || isFetchingMore) return;
    
    setIsFetchingMore(true);
    try {
      const nextBatch = await playlistService.getMyLibraryPlaylists(currentOffset, ITEMS_PER_BATCH);
      
      if (nextBatch.length === 0) {
        setHasMore(false);
        return;
      }

      const skeletonItems: LibraryItem[] = nextBatch.map(id => ({
        id,
        type: getItemType(id),
        isLoading: true,
      }));
      
      setItems(prev => [...prev, ...skeletonItems]);

      const loadedItems = await Promise.all(
        nextBatch.map(id => loadItemMetadata(id, getItemType(id)))
      );

      setItems(prev => {
        const withoutSkeletons = prev.filter(
          item => !nextBatch.includes(item.id) || !item.isLoading
        );
        return [...withoutSkeletons, ...loadedItems];
      });

      setCurrentOffset(prev => prev + ITEMS_PER_BATCH);
      setHasMore(nextBatch.length === ITEMS_PER_BATCH);
    } catch (e) {
      console.error("useLibrary: loadMore error", e);
    } finally {
      setIsFetchingMore(false);
    }
  }, [hasMore, isFetchingMore, currentOffset]);


  const refresh = useCallback(async () => {
    try {
      const ids = await playlistService.getMyLibraryPlaylists(0, ITEMS_PER_BATCH);

      if (ids.length === 0) {
        setItems([]);
        setHasMore(false);
        return;
      }

      const firstBatch = ids;
      
      const skeletonItems: LibraryItem[] = firstBatch.map(id => ({
        id,
        type: getItemType(id),
        isLoading: true,
      }));
      
      setItems(skeletonItems);

      const loadedItems = await Promise.all(
        firstBatch.map(id => loadItemMetadata(id, getItemType(id)))
      );

      setItems(loadedItems);
      setCurrentOffset(ITEMS_PER_BATCH);
      setHasMore(ids.length === ITEMS_PER_BATCH); 
    } catch (e) {
      console.error("useLibrary: refresh error", e);
    }
  }, []);


  const addToLibrary = useCallback(async (itemId: string) => {
    try {
      await playlistService.addItemToMyLibrary(itemId);
      await refresh();
    } catch (e) {
      console.error("useLibrary: addToLibrary error", e);
      throw e;
    }
  }, [refresh]);


  const removeFromLibrary = useCallback(async (itemId: string) => {
    try {
      await playlistService.removeItemFromMyLibrary(itemId);
      setItems(prev => prev.filter(item => item.id !== itemId));
    } catch (e) {
      console.error("useLibrary: removeFromLibrary error", e);
      throw e;
    }
  }, []);

  const resetState = useCallback(() => {
    setItems([]);
    setIsLoading(false);
    setIsFetchingMore(false);
    setError(null);
    setHasMore(true);
    setCurrentOffset(0);
    lastOffsetRef.current = 0;
  }, []);

  useEffect(() => {
    loadInitialLibrary();
    return () => {
      resetState();
    };
  }, [loadInitialLibrary, resetState]);

  return {
    items,
    isLoading,
    isFetchingMore,
    error,
    hasMore,
    loadMore,
    refresh,
    addToLibrary,
    removeFromLibrary,
    resetState,
    lastOffsetRef,
  };
}
