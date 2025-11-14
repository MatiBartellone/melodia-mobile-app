import { useCallback, useEffect, useRef, useState } from "react";
import { HomeSection, HomeCard } from "../types";
import metricsService from "@/services/metricsService";
import { playlistService } from "@/services/playlistService";
import catalogService from "@/services/catalogService";
import usersService from "@/services/usersService";

type ShortcutItem = { id: string; type_item: string };

interface UseShortcutsSectionResult {
  section: HomeSection | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}


export function useShortcutsSection(): UseShortcutsSectionResult {
  const [rawShortcuts, setRawShortcuts] = useState<ShortcutItem[]>([]);
  const [section, setSection] = useState<HomeSection | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const buildSkeletonCards = useCallback((count: number): HomeCard[] => {
    return Array.from({ length: count }, (_, i) => ({
      id: `shortcut-skeleton-${i}`,
      title: undefined,
      imageUrl: undefined,
      subtitle: undefined,
    }));
  }, []);

  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const mapShortcutToCard = async (item: ShortcutItem): Promise<HomeCard | null> => {
    try {
      switch (item.type_item) {
        case "playlist": {
          const playlist = await playlistService.getPlaylistById(item.id);
          return {
            id: `shortcut-playlist-${item.id}`,
            title: playlist.name,
            imageUrl: playlist.frontpage_image_url || undefined,
            subtitle: playlist.cant_songs === 1 ? "1 canción" : `${playlist.cant_songs} canciones`,
            collection_id: item.id,
          };
        }
        case "collection": {
          const collection = await catalogService.getCollectionById(item.id);
          return {
            id: `shortcut-collection-${item.id}`,
            title: collection.title,
            imageUrl: collection.cover_url || undefined,
            subtitle: collection.type || "Colección",
            collection_id: item.id,
          };
        }
        case "artist": {
          const user = await usersService.fetchUserById(item.id);
            return {
              id: `shortcut-artist-${item.id}`,
              title: user.username || user.displayName || "Artista",
              imageUrl: user.profilePhoto || undefined,
              subtitle: "Artista",
              artist_id: item.id,
            };
        }
        case "song": {
          const song = await catalogService.getSongById(item.id);
          return {
            id: `shortcut-song-${item.id}`,
            title: song.title,
            imageUrl: song.cover_url || undefined,
            subtitle: Array.isArray(song.artists_names) ? song.artists_names[0] : undefined,
            collection_id: song.collection_id || undefined,
            artist_id: Array.isArray(song.artists_ids) ? song.artists_ids[0] : undefined,
          };
        }
        default:
          console.debug("Tipo de shortcut desconocido", item.type_item);
          return null;
      }
    } catch (e) {
      console.warn("Error cargando shortcut", item, e);
      return null; 
    }
  };

  const loadShortcuts = useCallback(async () => {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setLoading(true);
    setError(null);
    setSection(null);
    try {
      const [shortcutsResp, likedIdResp] = await Promise.allSettled([
        metricsService.getShortcutsByUser(),
        playlistService.getLikedSongsPlaylistId(),
      ]);

      const list: ShortcutItem[] = Array.isArray((shortcutsResp as any)?.value?.shortcuts)
        ? (shortcutsResp as PromiseFulfilledResult<any>).value.shortcuts
        : [];

      const likedId: string | null = likedIdResp.status === "fulfilled" ? likedIdResp.value : null;
      if (likedId) {
        const existingIdx = list.findIndex(
          (s) => s.type_item === "playlist" && s.id === likedId
        );
        if (existingIdx === -1) {
          list.unshift({ id: likedId, type_item: "playlist" });
        } else if (existingIdx > 0) {
          const [likedItem] = list.splice(existingIdx, 1);
          list.unshift(likedItem);
        }
      }

      setRawShortcuts(list);

      setSection({ title: "Tus Atajos", cards: buildSkeletonCards(list.length) });

      const settled = await Promise.allSettled(
        list.map(async (s) => {
          const card = await mapShortcutToCard(s);
          if (!card) return null;
          if (likedId && s.type_item === "playlist" && s.id === likedId) {
            return { ...card, likedSongsPlaylist: true };
          }
          return card;
        })
      );
      const cards: HomeCard[] = settled
        .filter(r => r.status === "fulfilled" && r.value)
        .map(r => (r as PromiseFulfilledResult<HomeCard | null>).value!) as HomeCard[];

      if (likedId) {
        const likedCardIdx = cards.findIndex(
          (c) => c.collection_id === likedId || c.id === `shortcut-playlist-${likedId}`
        );
        if (likedCardIdx !== -1) {
          const [likedCard] = cards.splice(likedCardIdx, 1);
          const shuffledRest = shuffle(cards);
          setSection({ title: "Tus Atajos", cards: [likedCard, ...shuffledRest] });
        } else {
          setSection({ title: "Tus Atajos", cards: shuffle(cards) });
        }
      } else {
        setSection({ title: "Tus Atajos", cards: shuffle(cards) });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error cargando atajos");
      console.error("useShortcutsSection error", e);
    } finally {
      setLoading(false);
    }
  }, [buildSkeletonCards]);

  useEffect(() => {
    loadShortcuts();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadShortcuts]);

  const refresh = useCallback(() => {
    loadShortcuts();
  }, [loadShortcuts]);

  return {
    section,
    loading,
    error,
    refresh,
  };
}

export default useShortcutsSection;