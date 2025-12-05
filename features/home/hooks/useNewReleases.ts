import { useCallback, useEffect, useState, useRef } from "react";
import usersService from "@/services/usersService";
import catalogService from "@/services/catalogService";
import { HomeCard, HomeSection } from "../types";
import { NewReleasesFromArtistsResponse } from "@/types/home";

const ITEMS_PER_PAGE = 10;


export function useNewReleases() {
  const [items, setItems] = useState<NewReleasesFromArtistsResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [followingArtists, setFollowingArtists] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  
  const lastOffsetRef = useRef(0);
  const followingArtistsRef = useRef<string[]>([]);
  const loadingRef = useRef(false);

  const buildSkeletonCards = useCallback((count: number = 6): HomeCard[] => {
    return Array.from({ length: count }, (_, i) => ({
      id: `new-release-skeleton-${i}`,
      title: "",
      imageUrl: "",
      subtitle: "",
      isNewRelease: true,
    }));
  }, []);

  const mapReleaseToCard = useCallback((rel: NewReleasesFromArtistsResponse): HomeCard => (
    {
    id: `new-release-${rel.collection_id}`,
    collection_id: rel.collection_id,
    title: rel.title,
    imageUrl: rel.cover_url || undefined,
    subtitle: Array.isArray(rel.artists_names) ? rel.artists_names[0] : undefined,
    isNewRelease: true,
    songsIds: Array.isArray(rel.songs_id) ? rel.songs_id : [],
  }), []);

  const loadFollowingArtists = useCallback(async () => {
    try {
      const me = await usersService.getMyProfile();
      const myId = me.id || "";
      if (!myId) {
        const emptyArtists: string[] = [];
        setFollowingArtists(emptyArtists);
        followingArtistsRef.current = emptyArtists;
        return emptyArtists;
      }
      
      const followingRaw = await usersService.getFollowing(myId, "artist");
      const artists: string[] = Array.isArray(followingRaw.follows)
        ? followingRaw.follows.map((f: any) => f.id).filter(Boolean)
        : [];
      
      setFollowingArtists(artists);
      followingArtistsRef.current = artists;
      return artists;
    } catch (e) {
      console.error("useNewReleases: Error loading following artists", e);
      const emptyArtists: string[] = [];
      setFollowingArtists(emptyArtists);
      followingArtistsRef.current = emptyArtists;
      return emptyArtists;
    }
  }, []);

  const loadInitialReleases = useCallback(async () => {
    if (loadingRef.current) return;
    
    loadingRef.current = true;
    setIsLoading(true);
    setError(null);
    
    try {
      let artists = followingArtistsRef.current;
      if (artists.length === 0) {
        artists = await loadFollowingArtists();
      }

      if (artists.length === 0) {
        setItems([]);
        setHasMore(false);
        setIsLoading(false);
        loadingRef.current = false;
        return;
      }

      const data = await catalogService.listNewReleasesFromArtists(
        artists,
        0,
        ITEMS_PER_PAGE
      );
      
      const releasesArray = Array.isArray(data) ? data : [];
      setItems(releasesArray);
      setHasMore(releasesArray.length >= ITEMS_PER_PAGE);
      setCurrentPage(0);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
      console.error("useNewReleases: loadInitialReleases error", e);
    } finally {
      setIsLoading(false);
      loadingRef.current = false;
    }
  }, [loadFollowingArtists]);

  const resetState = useCallback(() => {
    setItems([]);
    setIsLoading(true); // Mostrar como cargando para que aparezcan esqueletos
    setIsFetchingMore(false);
    setError(null);
    setHasMore(true);
    setCurrentPage(0);
    lastOffsetRef.current = 0;
  }, []);

  const loadMore = useCallback(async () => {
    if (!hasMore || isFetchingMore || followingArtistsRef.current.length === 0) return;
    
    setIsFetchingMore(true);
    try {
      const nextPage = currentPage + 1;
      const more = await catalogService.listNewReleasesFromArtists(
        followingArtistsRef.current,
        nextPage,
        ITEMS_PER_PAGE
      );
      
      const moreArray = Array.isArray(more) ? more : [];
      setItems((prev) => [...prev, ...moreArray]);
      setHasMore(moreArray.length >= ITEMS_PER_PAGE);
      setCurrentPage(nextPage);
    } catch (e) {
      console.error("useNewReleases: loadMore error", e);
    } finally {
      setIsFetchingMore(false);
    }
  }, [hasMore, isFetchingMore, currentPage]);

  const refresh = useCallback(async () => {
    resetState(); // Mostrar esqueletos inmediatamente
    try {
      let artists = followingArtistsRef.current;
      if (artists.length === 0) {
        artists = await loadFollowingArtists();
      }

      if (artists.length === 0) {
        setItems([]);
        setHasMore(false);
        setIsLoading(false);
        return;
      }

      const data = await catalogService.listNewReleasesFromArtists(
        artists,
        0,
        ITEMS_PER_PAGE
      );
      
      const releasesArray = Array.isArray(data) ? data : [];
      setItems(releasesArray);
      setHasMore(releasesArray.length >= ITEMS_PER_PAGE);
      setCurrentPage(0);
      setIsLoading(false);
    } catch (e) {
      console.error("useNewReleases: refresh error", e);
      setIsLoading(false);
    }
  }, [loadFollowingArtists, resetState]);

  useEffect(() => {
    loadInitialReleases();
  }, []);

  const section: HomeSection | null = 
    isLoading && items.length === 0 ? {
      title: "Nuevos Lanzamientos",
      cards: buildSkeletonCards(),
    } : items.length > 0 ? {
      title: "Nuevos Lanzamientos",
      cards: items.map(mapReleaseToCard),
    } : null;

  return {
    section,
    items,
    isLoading,
    isFetchingMore,
    error,
    hasMore,
    loadMore,
    refresh,
    resetState,
    lastOffsetRef,
  };
}
