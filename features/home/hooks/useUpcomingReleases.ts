import { useCallback, useEffect, useState, useRef } from "react";
import usersService from "@/services/usersService";
import catalogService from "@/services/catalogService";
import { HomeCard, HomeSection } from "../types";
import { NewReleasesFromArtistsResponse } from "@/types/home";

const ITEMS_PER_PAGE = 10;

export function useUpcomingReleases() {
  const [items, setItems] = useState<NewReleasesFromArtistsResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [followingArtists, setFollowingArtists] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(0);

  const lastOffsetRef = useRef(0);
  const loadingRef = useRef(false);

  const buildSkeletonCards = useCallback((count: number = 6): HomeCard[] => {
    return Array.from({ length: count }, (_, i) => ({
      id: `upcoming-release-skeleton-${i}`,
      title: "",
      imageUrl: "",
      subtitle: "",
      isUpcomingRelease: true,
    }));
  }, []);

  const mapReleaseToCard = useCallback((rel: NewReleasesFromArtistsResponse): HomeCard => (
    {
      id: `upcoming-release-${rel.collection_id}`,
      collection_id: rel.collection_id,
      title: rel.title,
      imageUrl: rel.cover_url || undefined,
      subtitle: Array.isArray(rel.artists_names) ? rel.artists_names[0] : undefined,
      isUpcomingRelease: true, // Nueva propiedad para identificar próximos lanzamientos
      songsIds: Array.isArray(rel.songs_id) ? rel.songs_id : [],
      scheduled_date: rel.scheduled_date, // Para la cuenta regresiva
    }), []);

  const followingArtistsRef = useRef<string[]>([]);

  const loadFollowingArtists = useCallback(async () => {
    try {
      const me = await usersService.getMyProfile();
      const myId = me.id || "";
      if (!myId) {
        setFollowingArtists([]);
        followingArtistsRef.current = [];
        return [];
      }

      const followingRaw = await usersService.getFollowing(myId, "artist");
      const artists: string[] = Array.isArray(followingRaw.follows)
        ? followingRaw.follows.map((f: any) => f.id).filter(Boolean)
        : [];

      setFollowingArtists(artists);
      followingArtistsRef.current = artists;
      return artists;
    } catch (e) {
      console.error("useUpcomingReleases: Error loading following artists", e);
      setFollowingArtists([]);
      followingArtistsRef.current = [];
      return [];
    }
  }, []);

  const loadInitialReleases = useCallback(async () => {
    if (loadingRef.current) {
      return;
    }

    loadingRef.current = true;
    setIsLoading(true);
    setError(null);

    // Forzar esqueletos por un momento para que se vean
    setItems([]);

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

      const data = await catalogService.listUpcomingReleasesFromArtists(
        artists,
        0,
        ITEMS_PER_PAGE
      );

      const releasesArray = Array.isArray(data) ? data : [];

      // Filtrar lanzamientos que ya pasaron (por si el backend tiene delay en actualizar)
      const now = new Date();
      const validReleases = releasesArray.filter(r => {
        if (!r.scheduled_date) return true;
        return new Date(r.scheduled_date) > now;
      });

      // Pequeño delay para mostrar esqueletos
      await new Promise(resolve => setTimeout(resolve, 300));

      setItems(validReleases);
      setHasMore(validReleases.length >= ITEMS_PER_PAGE);
      setCurrentPage(0);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
      console.error("useUpcomingReleases: loadInitialReleases error", e);
    } finally {
      setIsLoading(false);
      loadingRef.current = false;
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (!hasMore || isFetchingMore || followingArtistsRef.current.length === 0) return;

    setIsFetchingMore(true);
    try {
      const nextPage = currentPage + 1;
      const more = await catalogService.listUpcomingReleasesFromArtists(
        followingArtistsRef.current,
        nextPage,
        ITEMS_PER_PAGE
      );

      const moreArray = Array.isArray(more) ? more : [];
      setItems((prev) => [...prev, ...moreArray]);
      setHasMore(moreArray.length >= ITEMS_PER_PAGE);
      setCurrentPage(nextPage);
    } catch (e) {
      console.error("useUpcomingReleases: loadMore error", e);
    } finally {
      setIsFetchingMore(false);
    }
  }, [hasMore, isFetchingMore, currentPage]);

  const refresh = useCallback(async () => {
    try {
      let artists = followingArtistsRef.current;
      if (artists.length === 0) {
        artists = await loadFollowingArtists();
      }

      if (artists.length === 0) {
        setItems([]);
        setHasMore(false);
        return;
      }

      const data = await catalogService.listUpcomingReleasesFromArtists(
        artists,
        0,
        ITEMS_PER_PAGE
      );

      const releasesArray = Array.isArray(data) ? data : [];

      // Filtrar lanzamientos que ya pasaron
      const now = new Date();
      const validReleases = releasesArray.filter(r => {
        if (!r.scheduled_date) return true;
        return new Date(r.scheduled_date) > now;
      });

      setItems(validReleases);
      setHasMore(validReleases.length >= ITEMS_PER_PAGE);
      setCurrentPage(0);
    } catch (e) {
      console.error("useUpcomingReleases: refresh error", e);
    }
  }, []);

  const resetState = useCallback(() => {
    setItems([]);
    setIsLoading(true); // Mostrar como cargando para que aparezcan esqueletos
    setIsFetchingMore(false);
    setError(null);
    setHasMore(true);
    setCurrentPage(0);
    lastOffsetRef.current = 0;
  }, []);

  useEffect(() => {
    loadInitialReleases();
    return () => {
      resetState();
    };
  }, [loadInitialReleases, resetState]);

  const section: HomeSection | null =
    isLoading && items.length === 0 ? {
      title: "Próximos Lanzamientos",
      cards: buildSkeletonCards(),
    } : items.length > 0 ? {
      title: "Próximos Lanzamientos",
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