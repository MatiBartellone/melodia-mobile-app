import React, { useState, useEffect, useMemo, useRef } from "react";
import { View, StyleSheet, FlatList, TouchableOpacity, Image, ActivityIndicator } from "react-native";
import { Entypo, FontAwesome5, Ionicons, MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import AppText from "@/components/AppText";
import PreferencesScreenLayout from "@/components/PreferencesScreenLayout";
import SearchBar from "@/components/SearchBar";
import { COLORS } from "@/constants/colors";
import { usersService } from "@/services/usersService";
import { orchestratorService } from "@/services/orchestratorService";
import { unifiedSearch } from "@/features/search/services/unifiedSearchService";
import type { SearchItem } from "@/features/search/types";
import { useUser } from "@/context/user-context";

interface Artist {
  id: string;
  username: string;
  profilePhoto?: string;
}

const MAX_SELECTION = 3;
const METRICS_SERVICE_URL = process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/metrics";

export default function OnboardingArtistsScreen() {
  const router = useRouter();
  const { user } = useUser();
  const [selected, setSelected] = useState<string[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [searchResults, setSearchResults] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [searchPage, setSearchPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const canSelectMore = selected.length < MAX_SELECTION;

  useEffect(() => {
    const fetchArtists = async () => {
      try {
        setLoading(true);
        const res = await usersService.listArtists(1, 10);
        if (res && res.artists && Array.isArray(res.artists)) {
          const filteredArtists = res.artists.filter((artist: Artist) => artist.id !== user?.id);
          setArtists(filteredArtists);
          setHasMore(res.artists.length === 10);
        } else {
          console.warn("Unexpected artists response", res);
          setArtists([]);
          setHasMore(false);
        }
      } catch (error) {
        console.error("Error fetching artists:", error);
        setArtists([]);
        setHasMore(false);
      } finally {
        setLoading(false);
      }
    };

    fetchArtists();
  }, [user?.id]);

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    if (!searchQuery || searchQuery.trim().length === 0) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();

    debounceRef.current = setTimeout(async () => {
      try {
        setSearchLoading(true);
        const { results, more } = await unifiedSearch(searchQuery.trim(), {
          type: 'artist',
          page: 1,
          pageSize: 10,
          signal: abortControllerRef.current?.signal
        });

        const artistResults = (results || []).map((item: SearchItem) => ({
          id: item.id,
          username: item.title,
          profilePhoto: item.image || item.cover_url,
        })).filter((artist: Artist) => artist.id !== user?.id);

        setSearchResults(artistResults);
        setSearchPage(1);
        setHasMore(!!more);
      } catch (error: any) {
        if (error.name !== "AbortError") {
          console.error("Error searching artists:", error);
          setSearchResults([]);
          setHasMore(false);
        }
      } finally {
        setSearchLoading(false);
      }
    }, 300);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [searchQuery]);

  const toggle = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (!canSelectMore) return prev;
      return [...prev, id];
    });
  };

  const handleSkip = () => {
    router.replace("/(tabs)");
  };

  const handleContinue = async () => {
    try {
      setSaving(true);
      if (selected.length > 0) {
        const followResults = await Promise.allSettled(
          selected.map((artistId) => usersService.followUser(artistId))
        );

        const metricTasks = followResults
          .map((res, idx) => ({ res, artistId: selected[idx] }))
          .filter((x) => x.res.status === "fulfilled" && (x.res as PromiseFulfilledResult<any>).value !== null)
          .map(({ artistId }) => ({
            endpoint: `${METRICS_SERVICE_URL}/follow-user`,
            method: "POST",
            headers: { "Content-Type": "application/json" },
            payload: {
              user_id: user?.id,
              target_user_id: artistId,
              region: user?.country,
              target_region: "AR",
            },
            max_attempts: 3,
            timeout: 30,
          }));
        if (metricTasks.length > 0) {
          await Promise.allSettled(metricTasks.map((task) => orchestratorService.enqueueTask(task)));
        }
      }
    } catch (e) {
      console.warn("OnboardingArtists: follow selected artists failed", e);
    } finally {
      setSaving(false);
      router.push("/(onboarding)/preferences/notifications" as any);
    }
  };

  const loadMore = async () => {
    if (!hasMore) return;

    if (searchQuery.trim()) {
      try {
        const nextPage = searchPage + 1;
        const { results, more } = await unifiedSearch(searchQuery.trim(), {
          type: 'artist',
          page: nextPage,
          pageSize: 10,
        });

        const artistResults = (results || []).map((item: SearchItem) => ({
          id: item.id,
          username: item.title,
          profilePhoto: item.image || item.cover_url,
        })).filter((artist: Artist) => artist.id !== user?.id);

        setSearchResults(prev => [...prev, ...artistResults]);
        setSearchPage(nextPage);
        setHasMore(!!more);
      } catch (error: any) {
        console.error("Error loading more search results:", error);
        setHasMore(false);
      }
    } else {
      try {
        const nextPage = currentPage + 1;
        const res = await usersService.listArtists(nextPage, 10);
        
        if (res && res.artists && Array.isArray(res.artists)) {
          const filteredArtists = res.artists.filter((artist: Artist) => artist.id !== user?.id);
          setArtists(prev => [...prev, ...filteredArtists]);
          setCurrentPage(nextPage);
          setHasMore(res.artists.length === 10);
        } else {
          setHasMore(false);
        }
      } catch (error) {
        console.error("Error loading more artists:", error);
        setHasMore(false);
      }
    }
  };

  const renderItem = ({ item }: { item: Artist | { id: 'load-more' } }) => {
    if ('id' in item && item.id === 'load-more') {
      return (
        <View style={styles.artistCol}>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={loadMore}
            style={styles.artistBtn}
          >
            <View style={styles.imageWrapper}>
              <View style={[styles.imageContainer, styles.loadMoreContainer]}>
                <MaterialIcons name="add" size={40} color={COLORS.melodiaPrimary} />
              </View>
            </View>
            <AppText weight="medium" style={styles.artistName}>
              Ver más
            </AppText>
          </TouchableOpacity>
        </View>
      );
    }

    const artist = item as Artist;
    const isSelected = selected.includes(artist.id);
    const disabled = !isSelected && !canSelectMore;

    return (
      <View style={styles.artistCol}>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => toggle(artist.id)}
          disabled={disabled}
          style={[styles.artistBtn, disabled && styles.disabled]}
        >
          <View style={styles.imageWrapper}>
            <View style={styles.imageContainer}>
              {artist.profilePhoto ? (
                <Image
                  source={{ uri: artist.profilePhoto }}
                  style={styles.artistImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.placeholderImage}>
                  <AppText style={styles.placeholderText}>
                    {artist.username.charAt(0).toUpperCase()}
                  </AppText>
                </View>
              )}
            </View>

            {isSelected && (
              <View style={styles.selectedBadge} pointerEvents="none">
                <MaterialIcons name="check" size={16} color="white" />
              </View>
            )}
          </View>
          <AppText weight="medium" style={styles.artistName} numberOfLines={2}>
            {artist.username}
          </AppText>
        </TouchableOpacity>
      </View>
    );
  };

  const displayedArtists = useMemo(() => {
    const baseList = searchQuery.trim() ? searchResults : artists;
    if (hasMore) {
      return [...baseList, { id: 'load-more' as const }] as Array<Artist | { id: 'load-more' }>;
    }
    return baseList as Array<Artist | { id: 'load-more' }>;
  }, [searchQuery, searchResults, artists, hasMore]);

  const isLoadingArtists = searchQuery.trim() ? searchLoading : loading;

  return (
    <PreferencesScreenLayout
      title="Seguí a tus artistas favoritos."
      subtitle={`Podés seleccionar hasta ${MAX_SELECTION}. Esto nos ayuda a personalizar tu experiencia.`}
      onContinue={handleContinue}
      onSkip={handleSkip}
      continueText={saving ? "Guardando..." : "Continuar"}
      disabled={saving}
    >
      <View style={styles.content}>
        <SearchBar
          placeholder="Buscar artistas..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          editable={true}
          style={styles.searchBar}
          placeholderColor={"#bca6deff"}
          iconColor={"#bca6deff"}
        />

        {isLoadingArtists ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.melodiaPrimary} />
            <AppText style={styles.loadingText}>
              {searchQuery.trim() ? "Buscando artistas..." : "Cargando artistas..."}
            </AppText>
          </View>
        ) : (
          <FlatList
            data={displayedArtists}
            keyExtractor={(it) => it.id}
            numColumns={3}
            renderItem={renderItem}
            style={styles.list}
            contentContainerStyle={styles.listContent}
            scrollEnabled
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              searchQuery.trim() ? (
                <View style={styles.emptyContainer}>
                  <AppText style={styles.emptyText}>
                    {searchLoading ? "Cargando..." : "No se encontraron artistas"}
                  </AppText>
                </View>
              ) : null
            }
          />
        )}
      </View>
    </PreferencesScreenLayout>
  );
}

const CIRCLE_SIZE = 100;

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
  searchBar: {
    marginHorizontal: 24,
    marginTop: 10,
    marginBottom: 16,
    backgroundColor: "#53377fd9",
    borderColor: "rgba(255,255,255,0.18)",
    borderRadius: 18,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: COLORS.textSecondary,
    marginTop: 12,
    fontSize: 14,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    paddingBottom: 200,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 60,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  artistCol: {
    width: "33.333%",
    alignItems: "center",
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  artistBtn: {
    alignItems: "center",
    justifyContent: "center",
  },
  imageContainer: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    overflow: "hidden",
    position: "relative",
    backgroundColor: "rgba(255,255,255,0.05)",
    marginBottom: 0,
  },
  loadMoreContainer: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: COLORS.melodiaPrimary,
    justifyContent: "center",
    alignItems: "center",
  },
  artistImage: {
    width: "100%",
    height: "100%",
  },
  placeholderImage: {
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(255,255,255,0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
    fontSize: 32,
    color: "#fff",
    fontWeight: "bold",
  },
  artistName: {
    color: "#fff",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 16,
  },
  disabled: {
    opacity: 0.4,
  },
  checkWrapper: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  checkShadow: {
    position: "absolute",
    opacity: 1,
  },
  checkForeground: {
    position: "absolute",
  },
  imageWrapper: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    marginBottom: 8,
  },
  selectedBadge: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.melodiaPrimary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  selectedOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(123,72,210,0.5)",
  },
});
