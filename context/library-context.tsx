import React, { createContext, useState, useContext, useCallback } from "react";
import { playlistService } from "@/services/playlistService";

interface LibraryContextType {
  libraryItemIds: Set<string>;
  isInLibrary: (itemId: string) => boolean;
  addToLibrary: (itemId: string) => Promise<void>;
  removeFromLibrary: (itemId: string) => Promise<void>;
  refreshLibraryIds: () => Promise<void>;
  isLoading: boolean;
}

const LibraryContext = createContext<LibraryContextType | undefined>(undefined);

export const LibraryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [libraryItemIds, setLibraryItemIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);


  const refreshLibraryIds = useCallback(async () => {
    setIsLoading(true);
    try {
      // Obtener todos los IDs sin paginación para tener el set completo
      const ids = await playlistService.getMyLibraryPlaylists();
      setLibraryItemIds(new Set(ids));
      console.log(`LibraryContext: Refreshed ${ids.length} items in library`);
    } catch (error) {
      console.error("LibraryContext: Error refreshing library IDs", error);
    } finally {
      setIsLoading(false);
    }
  }, []);


  const isInLibrary = useCallback((itemId: string): boolean => {
    return libraryItemIds.has(itemId);
  }, [libraryItemIds]);


  const addToLibrary = useCallback(async (itemId: string) => {
    try {
      await playlistService.addItemToMyLibrary(itemId);
      setLibraryItemIds(prev => {
        const next = new Set(prev);
        next.add(itemId);
        return next;
      });
      console.log(`LibraryContext: Added ${itemId} to library`);
    } catch (error) {
      console.error(`LibraryContext: Error adding ${itemId} to library`, error);
      throw error;
    }
  }, []);

  const removeFromLibrary = useCallback(async (itemId: string) => {
    try {
      await playlistService.removeItemFromMyLibrary(itemId);
      setLibraryItemIds(prev => {
        const next = new Set(prev);
        next.delete(itemId);
        return next;
      });
      console.log(`LibraryContext: Removed ${itemId} from library`);
    } catch (error) {
      console.error(`LibraryContext: Error removing ${itemId} from library`, error);
      throw error;
    }
  }, []);

  React.useEffect(() => {
    refreshLibraryIds();
  }, [refreshLibraryIds]);

  const value: LibraryContextType = {
    libraryItemIds,
    isInLibrary,
    addToLibrary,
    removeFromLibrary,
    refreshLibraryIds,
    isLoading,
  };

  return (
    <LibraryContext.Provider value={value}>
      {children}
    </LibraryContext.Provider>
  );
};

export const useLibraryContext = (): LibraryContextType => {
  const context = useContext(LibraryContext);
  if (!context) {
    throw new Error("useLibraryContext must be used within a LibraryProvider");
  }
  return context;
};
