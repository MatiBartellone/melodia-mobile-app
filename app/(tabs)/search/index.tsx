import React, { useState, useRef, useEffect } from "react";
import { router } from 'expo-router';
import { View, StyleSheet, ScrollView, Animated, TouchableOpacity, Dimensions, FlatList, Image } from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import Header from "@/components/tabs/Header";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
import Toast from "@/components/toasts/Toast";
import SearchBar from "@/components/SearchBar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import catalogService from "@/services/catalogService";
import usersService from "@/services/usersService";
import { usePlayerManager } from "@/hooks/usePlayerManager";
import { LinearGradient } from "expo-linear-gradient";
import { Skeleton } from "moti/skeleton";

const { width } = Dimensions.get("window");
const COLUMN_COUNT = 2;
const GAP = 12;
const ITEM_WIDTH = (width - 40 - (COLUMN_COUNT - 1) * GAP) / COLUMN_COUNT;

const GENRE_COLORS = [
  ['#E13300', '#731A00'],
  ['#1E3264', '#0F1932'],
  ['#8D67AB', '#463355'],
  ['#E8115B', '#74082D'],
  ['#148A08', '#0A4504'],
  ['#BC5900', '#5E2C00'],
  ['#D84000', '#6C2000'],
  ['#777777', '#3B3B3B'],
] as const;

import { TAB_BAR_HEIGHT, PLAYER_BAR_HEIGHT, PLAYER_BAR_OFFSET, EXTRA_SPACE } from "@/constants/layout";

export default function SearchScreen() {
  const { user } = useUser();
  const insets = useSafeAreaInsets();
  const scrollY = useRef(new Animated.Value(0)).current;
  const playerManager = usePlayerManager();

  const bottomPadding = insets.bottom + TAB_BAR_HEIGHT + PLAYER_BAR_OFFSET + PLAYER_BAR_HEIGHT + EXTRA_SPACE;

  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "error" | "success";
  }>({ visible: false, message: "", type: "error" });
  const [searchText, setSearchText] = useState("");
  const [genres, setGenres] = useState<{ code: string, name: string }[]>([]);
  const [suggestedArtists, setSuggestedArtists] = useState<any[]>([]);
  const [loadingGenres, setLoadingGenres] = useState(true);
  const [loadingArtists, setLoadingArtists] = useState(true);

  const [preferredGenres, setPreferredGenres] = useState<string[]>([]);
  const [preferredGenreSongs, setPreferredGenreSongs] = useState<any[]>([]);
  const [loadingPreferredGenres, setLoadingPreferredGenres] = useState(true);

  useEffect(() => {
    loadGenres();
    loadSuggestedArtists();
    loadPreferredGenreSongs();
  }, []);

  const loadGenres = async () => {
    try {
      setLoadingGenres(true);
      const data = await catalogService.availableGenres();
      if (data && Array.isArray(data)) {
        setGenres(data);
      }
    } catch (error) {
      console.error("Error loading genres:", error);
    } finally {
      setLoadingGenres(false);
    }
  };

  const loadSuggestedArtists = async () => {
    if (!user || !user.id) {
      setLoadingArtists(false);
      return;
    }

    try {
      setLoadingArtists(true);
      const followingData = await usersService.getFollowing(user.id, 'artist');
      const following = followingData.follows || [];
      const followingIds = new Set(following.map((f: any) => f.id));

      let suggestions: any[] = [];
      let page = 1;
      const pageSize = 20;
      let hasMore = true;

      while (suggestions.length < 10 && hasMore) {
        const artistsData = await usersService.listArtists(page, pageSize);

        const artistsList = artistsData?.artists || [];

        if (artistsList.length === 0) {
          hasMore = false;
          break;
        }

        const newSuggestions = artistsList.filter((artist: any) => !followingIds.has(artist.id));

        suggestions = [...suggestions, ...newSuggestions];

        if (artistsList.length < pageSize) {
          hasMore = false;
        } else {
          page++;
        }

        if (page > 5) break;
      }

      setSuggestedArtists(suggestions.slice(0, 10));

    } catch (error) {
      console.error("Error loading suggested artists:", error);
    } finally {
      setLoadingArtists(false);
    }
  };

  const loadPreferredGenreSongs = async () => {
    try {
      setLoadingPreferredGenres(true);
      console.log("[PreferredGenres] Starting to load songs...");

      const userGenres = await usersService.getPreferredGenres();
      console.log("[PreferredGenres] User genres from API:", userGenres);
      setPreferredGenres(userGenres);

      if (userGenres.length === 0) {
        console.log("[PreferredGenres] No genres found, skipping songs fetch");
        setPreferredGenreSongs([]);
        return;
      }

      const numGenres = userGenres.length;
      const basePerGenre = 2;
      const extraNeeded = Math.max(0, 10 - (numGenres * basePerGenre));
      const extraPerGenre = Math.ceil(extraNeeded / numGenres);
      const songsPerGenre = basePerGenre + extraPerGenre;

      console.log(`[PreferredGenres] Fetching ${songsPerGenre} songs per genre for ${numGenres} genres`);

      const allSongs: any[] = [];
      for (const genreCode of userGenres) {
        try {
          const data = await catalogService.getSongsByGenre(genreCode, 1, songsPerGenre, "-popularity");
          if (data?.items) {
            allSongs.push(...data.items);
          }
        } catch (e) {
          console.warn(`[PreferredGenres] Error loading songs for genre ${genreCode}:`, e);
        }
      }

      const uniqueSongs = allSongs
        .filter((s, i, arr) => arr.findIndex(x => x.id === s.id) === i)
        .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
        .slice(0, 10);

      console.log("[PreferredGenres] Final songs:", uniqueSongs.length);
      setPreferredGenreSongs(uniqueSongs);
    } catch (error) {
      console.error("[PreferredGenres] Error:", error);
    } finally {
      setLoadingPreferredGenres(false);
    }
  };

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 50],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  const headerTranslateY = scrollY.interpolate({
    inputRange: [0, 50],
    outputRange: [0, -60],
    extrapolate: "clamp",
  });

  const stickySearchBarOpacity = scrollY.interpolate({
    inputRange: [0, 50],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const stickySearchBarTranslateY = scrollY.interpolate({
    inputRange: [0, 50],
    outputRange: [-60, 0],
    extrapolate: "clamp",
  });

  const handleGenrePress = (genre: { code: string, name: string }, colors: readonly [string, string]) => {
    router.push({
      pathname: "/(tabs)/search/genre/[id]",
      params: {
        id: genre.code,
        name: genre.name,
        colors: colors.join(',')
      }
    });
  };

  const handleArtistPress = (artistId: string) => {
    router.push({
      pathname: "/(tabs-alt)/user/[user_id]",
      params: { user_id: artistId }
    });
  };

  const renderArtistItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.artistCard}
      onPress={() => handleArtistPress(item.id)}
      activeOpacity={0.8}
    >
      {item.profilePhoto ? (
        <Image
          source={{ uri: item.profilePhoto }}
          style={styles.artistImage}
        />
      ) : (
        <View style={[styles.artistImage, styles.artistPlaceholder]}>
          <AppText style={styles.artistPlaceholderText}>
            {(item.username || item.name || "?")[0]?.toUpperCase()}
          </AppText>
        </View>
      )}
      <AppText style={styles.artistName} numberOfLines={1}>{item.username || item.name}</AppText>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header animado */}
      <Animated.View
        style={[
          styles.animatedHeader,
          {
            opacity: headerOpacity,
            transform: [{ translateY: headerTranslateY }],
          },
        ]}
      >
        <Header
          username={user.username}
          photo={user.profilePhoto}
          right={
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flex: 1 }}>
              <AppText
                weight="bold"
                style={{ color: COLORS.textPrimary, fontSize: 24 }}
              >
                Buscar
              </AppText>
              <TouchableOpacity
                onPress={() => router.push("/(tabs)/search/audio-recognition")}
                style={styles.micButton}
                activeOpacity={0.8}
              >
                <Ionicons name="mic-outline" size={26} color="#fff" />
                <Ionicons
                  name="sparkles"
                  size={12}
                  color={COLORS.melodiaSecondary}
                  style={{ position: 'absolute', top: 5, right: 5 }}
                />
              </TouchableOpacity>
            </View>
          }
        />
      </Animated.View>

      {/* SearchBar sticky */}
      <Animated.View
        style={[
          styles.stickySearchBar,
          {
            paddingTop: insets.top,
            opacity: stickySearchBarOpacity,
            transform: [{ translateY: stickySearchBarTranslateY }],
          },
        ]}
      >
        <SearchBar
          value={searchText}
          onChangeText={setSearchText}
          onSearch={() => router.push("/(tabs)/search/results")}
          placeholder="Buscar canciones, artistas..."
          autoFocus={false}
          onPress={() => router.push("/(tabs)/search/results")}
          editable={false}
        />
      </Animated.View>

      {/* ScrollView con SearchBar inicial */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 56, paddingBottom: bottomPadding },
        ]}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
      >
        {/* SearchBar inicial (que se oculta al hacer scroll) */}
        <View style={styles.initialSearchBar}>
          <SearchBar
            value={searchText}
            onChangeText={setSearchText}
            onSearch={() => router.push("/(tabs)/search/results")}
            placeholder="Buscar canciones, artistas..."
            autoFocus={false}
            onPress={() => router.push("/(tabs)/search/results")}
            editable={false}
          />
        </View>

        <View style={styles.content}>
          {/* Preferred Genres Section - Skeleton while loading */}
          {loadingPreferredGenres && (
            <View style={styles.section}>
              <AppText weight="bold" style={styles.sectionTitle}>
                Basado en tus géneros favoritos
              </AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {[...Array(5)].map((_, index) => (
                  <View key={`skeleton-song-${index}`} style={styles.songCard}>
                    <Skeleton
                      colorMode="dark"
                      radius={50}
                      height={100}
                      width={100}
                      backgroundColor="rgba(255,255,255,0.1)"
                    />
                    <View style={{ marginTop: 8 }}>
                      <Skeleton
                        colorMode="dark"
                        radius={4}
                        height={13}
                        width={80}
                        backgroundColor="rgba(255,255,255,0.1)"
                      />
                    </View>
                    <View style={{ marginTop: 4 }}>
                      <Skeleton
                        colorMode="dark"
                        radius={4}
                        height={11}
                        width={60}
                        backgroundColor="rgba(255,255,255,0.1)"
                      />
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Preferred Genres Section - Content */}
          {!loadingPreferredGenres && preferredGenreSongs.length > 0 && (
            <View style={styles.section}>
              <AppText weight="bold" style={styles.sectionTitle}>
                Basado en tus géneros favoritos
              </AppText>
              <FlatList
                data={preferredGenreSongs}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.songCard}
                    onPress={async () => {
                      console.log("[SongCard] onPress triggered, song:", item.title);
                      if (playerManager.isReady) {
                        try {
                          await playerManager.playSongById(item.id, "Tus Géneros Favoritos");
                          console.log("[SongCard] Play started successfully");
                        } catch (err) {
                          console.error("[SongCard] Play error:", err);
                        }
                      } else {
                        console.warn("[SongCard] PlayerManager not ready");
                      }
                    }}
                    activeOpacity={0.8}
                  >
                    <View style={styles.songImageContainer}>
                      {item.cover_url ? (
                        <Image
                          source={{ uri: item.cover_url }}
                          style={styles.songImage}
                        />
                      ) : (
                        <View style={[styles.songImage, styles.songImagePlaceholder]}>
                          <Feather name="music" size={32} color="#666" />
                        </View>
                      )}
                      <View style={styles.vinylHole} />
                      <View style={styles.songPlayOverlay}>
                        <Ionicons name="play" size={24} color="rgba(255,255,255,0.9)" />
                      </View>
                      {item.genres?.[0] && (() => {
                        const genreIndex = genres.findIndex(g => g.code === item.genres[0]);
                        const colorIndex = genreIndex >= 0 ? genreIndex : 0;
                        return (
                          <View style={[
                            styles.genreTag,
                            { backgroundColor: GENRE_COLORS[colorIndex % GENRE_COLORS.length][1] }
                          ]}>
                            <AppText style={styles.genreTagText}>{item.genres[0]}</AppText>
                          </View>
                        );
                      })()}
                    </View>
                    <AppText style={styles.songTitle} numberOfLines={1}>
                      {item.title}
                    </AppText>
                    {(item.artists_names?.[0] || item.artist) && (
                      <AppText style={styles.songArtist} numberOfLines={1}>
                        {item.artists_names?.[0] || item.artist}
                      </AppText>
                    )}
                  </TouchableOpacity>
                )}
                keyExtractor={(item) => item.id}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.songsList}
              />
            </View>
          )}

          {/* Suggested Artists Section */}
          {loadingArtists ? (
            <View style={styles.section}>
              <AppText weight="bold" style={styles.sectionTitle}>
                Artistas que te podrían gustar
              </AppText>
              <View style={styles.artistsList}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {[...Array(5)].map((_, index) => (
                    <View key={`skeleton-artist-${index}`} style={styles.artistCard}>
                      <Skeleton
                        colorMode="dark"
                        radius={50}
                        height={100}
                        width={100}
                        backgroundColor="rgba(255,255,255,0.1)"
                      />
                      <View style={{ marginTop: 8 }}>
                        <Skeleton
                          colorMode="dark"
                          radius={4}
                          height={14}
                          width={80}
                          backgroundColor="rgba(255,255,255,0.1)"
                        />
                      </View>
                    </View>
                  ))}
                </ScrollView>
              </View>
            </View>
          ) : suggestedArtists.length > 0 ? (
            <View style={styles.section}>
              <AppText weight="bold" style={styles.sectionTitle}>
                Artistas que te podrían gustar
              </AppText>
              <FlatList
                data={suggestedArtists}
                renderItem={renderArtistItem}
                keyExtractor={(item) => item.id}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.artistsList}
              />
            </View>
          ) : null}

          <AppText weight="bold" style={styles.sectionTitle}>
            Todos los géneros
          </AppText>

          <View style={styles.grid}>
            {loadingGenres ? (
              <>
                {[...Array(8)].map((_, index) => (
                  <View key={`skeleton-genre-${index}`} style={styles.genreCard}>
                    <Skeleton
                      colorMode="dark"
                      radius={8}
                      height={100}
                      width={ITEM_WIDTH}
                      backgroundColor="rgba(255,255,255,0.1)"
                    />
                  </View>
                ))}
              </>
            ) : (
              <>
                {genres.map((genre, index) => {
                  const colors = GENRE_COLORS[index % GENRE_COLORS.length];
                  return (
                    <TouchableOpacity
                      key={genre.code}
                      style={styles.genreCard}
                      onPress={() => handleGenrePress(genre, colors)}
                      activeOpacity={0.9}
                    >
                      <LinearGradient
                        colors={colors}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.genreGradient}
                      >
                        <AppText weight="bold" style={styles.genreText}>
                          {genre.name}
                        </AppText>
                      </LinearGradient>
                    </TouchableOpacity>
                  );
                })}
              </>
            )}
          </View>
        </View>
      </ScrollView>

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
      />
    </View >
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  animatedHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    backgroundColor: COLORS.background,
    borderBottomWidth: 0.5,
    borderBottomColor: "#222",
  },
  stickySearchBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
    backgroundColor: COLORS.background,
    paddingBottom: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  initialSearchBar: {
    marginTop: 8,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  artistsList: {
    paddingRight: 20,
  },
  artistCard: {
    marginRight: 16,
    alignItems: 'center',
    width: 100,
  },
  artistImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 8,
    backgroundColor: '#333',
  },
  artistPlaceholder: {
    backgroundColor: COLORS.melodiaPrimary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  artistPlaceholderText: {
    color: '#fff',
    fontSize: 40,
    fontWeight: 'bold',
  },
  artistName: {
    fontSize: 14,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
  },
  genreCard: {
    width: ITEM_WIDTH,
    height: 100,
    borderRadius: 8,
    overflow: 'hidden',
  },
  genreGradient: {
    flex: 1,
    padding: 12,
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
  },
  genreText: {
    fontSize: 16,
    color: '#fff',
  },
  micButton: {
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  songsList: {
    paddingRight: 20,
  },
  songCard: {
    width: 100,
    marginRight: 16,
    alignItems: 'center',
  },
  songImageContainer: {
    position: 'relative',
    width: 100,
    height: 100,
    marginBottom: 8,
  },
  songImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#222',
  },
  songImagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  vinylHole: {
    position: 'absolute',
    top: 42,
    left: 42,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    borderWidth: 2,
    borderColor: '#333',
  },
  songPlayOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 50,
  },
  songTitle: {
    fontSize: 13,
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  songArtist: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  genreTag: {
    position: 'absolute',
    top: 4,
    left: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  genreTagText: {
    fontSize: 9,
    color: '#fff',
    textTransform: 'uppercase',
    fontWeight: '600',
  },
});
