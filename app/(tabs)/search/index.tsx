import React, { useState, useRef, useEffect, useCallback } from "react";
import { router, useFocusEffect } from 'expo-router';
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
import { playlistService } from "@/services/playlistService";
import { Playlist } from "@/types/playlist";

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
  const [thematicPlaylists, setThematicPlaylists] = useState<Playlist[]>([]);
  const [loadingGenres, setLoadingGenres] = useState(true);
  const [loadingArtists, setLoadingArtists] = useState(true);
  const [loadingPlaylists, setLoadingPlaylists] = useState(true);
  const [showHiddenPlaylists, setShowHiddenPlaylists] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedPlaylists, setSelectedPlaylists] = useState<Set<string>>(new Set());
  const [preferredGenres, setPreferredGenres] = useState<string[]>([]);
  const [preferredGenreSongs, setPreferredGenreSongs] = useState<any[]>([]);
  const [loadingPreferredGenres, setLoadingPreferredGenres] = useState(true);

  useEffect(() => {
    loadGenres();
    loadSuggestedArtists();
    loadPreferredGenreSongs();
  }, []);

  // Recargar playlists temáticas cada vez que la pantalla se enfoque
  useFocusEffect(
    useCallback(() => {
      loadThematicPlaylists();
    }, [])
  );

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

  const loadThematicPlaylists = async () => {
    try {
      setLoadingPlaylists(true);
      const data = await playlistService.getThematicPlaylists();
      setThematicPlaylists(data);
    } catch (error) {
      console.error("Error loading thematic playlists:", error);
    } finally {
      setLoadingPlaylists(false);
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

  const handlePlaylistPress = (playlistId: string) => {
    router.push({
      pathname: "/(tabs-alt)/playlist/[playlistId]",
      params: { playlistId }
    });
  };

  const handleToggleHidePlaylist = async (playlistId: string) => {
    try {
      await playlistService.toggle_hide_thematic_playlist(playlistId);
      // Recargar las playlists después de cambiar el estado
      await loadThematicPlaylists();
      setToast({
        visible: true,
        message: "Playlist actualizada correctamente",
        type: "success"
      });
      setTimeout(() => setToast({ visible: false, message: "", type: "error" }), 2000);
    } catch (error) {
      console.error("Error toggling hide playlist:", error);
      setToast({
        visible: true,
        message: "Error al actualizar la playlist",
        type: "error"
      });
      setTimeout(() => setToast({ visible: false, message: "", type: "error" }), 2000);
    }
  };

  const handleToggleSelection = (playlistId: string) => {
    const newSelected = new Set(selectedPlaylists);
    if (newSelected.has(playlistId)) {
      newSelected.delete(playlistId);
    } else {
      newSelected.add(playlistId);
    }
    setSelectedPlaylists(newSelected);
  };

  const handleConfirmHide = async () => {
    if (selectedPlaylists.size === 0) {
      setToast({
        visible: true,
        message: "Selecciona al menos una playlist",
        type: "error"
      });
      setTimeout(() => setToast({ visible: false, message: "", type: "error" }), 2000);
      return;
    }

    try {
      // Ocultar todas las playlists seleccionadas
      await Promise.all(
        Array.from(selectedPlaylists).map(playlistId =>
          playlistService.toggle_hide_thematic_playlist(playlistId)
        )
      );

      // Recargar las playlists
      await loadThematicPlaylists();

      setToast({
        visible: true,
        message: `${selectedPlaylists.size} playlist(s) ocultada(s)`,
        type: "success"
      });
      setTimeout(() => setToast({ visible: false, message: "", type: "error" }), 2000);

      // Limpiar selección y salir del modo selección
      setSelectedPlaylists(new Set());
      setSelectionMode(false);
      setShowHiddenPlaylists(false);
    } catch (error) {
      console.error("Error hiding playlists:", error);
      setToast({
        visible: true,
        message: "Error al ocultar las playlists",
        type: "error"
      });
      setTimeout(() => setToast({ visible: false, message: "", type: "error" }), 2000);
    }
  };

  const handleCancelSelection = () => {
    setSelectedPlaylists(new Set());
    setSelectionMode(false);
    setShowHiddenPlaylists(false);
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

  const renderPlaylistItem = ({ item }: { item: Playlist }) => {
    const isSelected = selectedPlaylists.has(item.id);

    return (
      <TouchableOpacity
        style={styles.playlistCard}
        onPress={() => selectionMode ? handleToggleSelection(item.id) : handlePlaylistPress(item.id)}
        activeOpacity={0.8}
      >
        <View style={styles.playlistImageContainer}>
          {item.frontpage_image_url ? (
            <Image
              source={{ uri: item.frontpage_image_url }}
              style={styles.playlistImage}
            />
          ) : (
            <View style={[styles.playlistImage, styles.playlistPlaceholder]}>
              <Feather name="music" size={40} color="#fff" />
            </View>
          )}
          {selectionMode && (
            <View style={styles.selectionOverlay}>
              <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                {isSelected && <Feather name="check" size={16} color="#fff" />}
              </View>
            </View>
          )}
        </View>
        <AppText style={styles.playlistName} numberOfLines={2}>{item.name}</AppText>
        <AppText style={styles.playlistSongs} numberOfLines={1}>
          {item.cant_songs} {item.cant_songs === 1 ? 'canción' : 'canciones'}
        </AppText>
      </TouchableOpacity>
    );
  };

  const renderHiddenPlaylistItem = ({ item }: { item: Playlist }) => (
    <TouchableOpacity
      style={styles.hiddenPlaylistCard}
      onPress={() => handleToggleHidePlaylist(item.id)}
      activeOpacity={0.8}
    >
      <View style={styles.hiddenOverlay}>
        {item.frontpage_image_url ? (
          <Image
            source={{ uri: item.frontpage_image_url }}
            style={styles.playlistImage}
          />
        ) : (
          <View style={[styles.playlistImage, styles.playlistPlaceholder]}>
            <Feather name="music" size={40} color="#fff" />
          </View>
        )}
        <View style={styles.hiddenBadge}>
          <Feather name="eye-off" size={16} color="#fff" />
        </View>
      </View>
      <View style={styles.hiddenTextContainer}>
        <AppText style={styles.playlistName} numberOfLines={2}>{item.name}</AppText>
        <AppText style={styles.hiddenLabel} numberOfLines={1}>
          Oculta • Toca para mostrar
        </AppText>
      </View>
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
          {/* Thematic Playlists Section */}
          {loadingPlaylists ? (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <AppText weight="bold" style={[styles.sectionTitle, { marginBottom: 0 }]}>
                  Playlists temáticas
                </AppText>
              </View>
              <View style={styles.playlistsList}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {[...Array(5)].map((_, index) => (
                    <View key={`skeleton-playlist-${index}`} style={styles.playlistCard}>
                      <Skeleton
                        colorMode="dark"
                        radius={8}
                        height={140}
                        width={140}
                        backgroundColor="rgba(255,255,255,0.1)"
                      />
                      <View style={{ marginTop: 8 }}>
                        <Skeleton
                          colorMode="dark"
                          radius={4}
                          height={14}
                          width={120}
                          backgroundColor="rgba(255,255,255,0.1)"
                        />
                      </View>
                      <View style={{ marginTop: 4 }}>
                        <Skeleton
                          colorMode="dark"
                          radius={4}
                          height={12}
                          width={80}
                          backgroundColor="rgba(255,255,255,0.1)"
                        />
                      </View>
                    </View>
                  ))}
                </ScrollView>
              </View>
            </View>
          ) : thematicPlaylists.length > 0 ? (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <AppText weight="bold" style={[styles.sectionTitle, { marginBottom: 0 }]}>
                  Playlists temáticas
                </AppText>
                {!selectionMode && (
                  <View style={{ position: 'relative' }}>
                    <TouchableOpacity
                      onPress={() => {
                        setSelectionMode(true);
                        setShowHiddenPlaylists(true);
                      }}
                      style={styles.moreButton}
                      activeOpacity={0.7}
                    >
                      <Feather name="more-horizontal" size={24} color={COLORS.textSecondary} />
                    </TouchableOpacity>
                    {thematicPlaylists.filter(p => p.hidden).length > 0 && (
                      <View style={styles.hiddenBadgeIndicator}>
                        <AppText style={styles.hiddenBadgeText}>
                          {thematicPlaylists.filter(p => p.hidden).length}
                        </AppText>
                      </View>
                    )}
                  </View>
                )}
              </View>

              {selectionMode && (
                <View style={styles.selectionContainer}>
                  <AppText style={styles.selectionHint}>
                    Selecciona las playlists que deseas ocultar
                  </AppText>
                  <View style={styles.selectionActions}>
                    <TouchableOpacity
                      onPress={handleCancelSelection}
                      style={styles.cancelButton}
                      activeOpacity={0.7}
                    >
                      <AppText weight="medium" style={styles.cancelButtonText}>Cancelar</AppText>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={handleConfirmHide}
                      style={styles.confirmButton}
                      activeOpacity={0.7}
                    >
                      <Feather name="eye-off" size={16} color="#fff" style={{ marginRight: 6 }} />
                      <AppText weight="medium" style={styles.confirmButtonText}>
                        Ocultar {selectedPlaylists.size > 0 ? `(${selectedPlaylists.size})` : ''}
                      </AppText>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Playlists visibles */}
              <FlatList
                data={thematicPlaylists.filter(p => !p.hidden)}
                renderItem={renderPlaylistItem}
                keyExtractor={(item) => item.id}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.playlistsList}
              />

              {/* Playlists ocultas - se muestran cuando se pulsan los 3 puntos */}
              {showHiddenPlaylists && thematicPlaylists.filter(p => p.hidden).length > 0 && (
                <View style={styles.hiddenPlaylistsSection}>
                  <AppText weight="medium" style={styles.hiddenSectionTitle}>
                    Playlists Ocultas
                  </AppText>
                  <FlatList
                    data={thematicPlaylists.filter(p => p.hidden)}
                    renderItem={renderHiddenPlaylistItem}
                    keyExtractor={(item) => item.id}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.playlistsList}
                  />
                </View>
              )}
            </View>
          ) : null}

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

          <AppText weight="bold" style={styles.sectionTitle}>
            Todos los géneros
          </AppText>          <View style={styles.grid}>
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  moreButton: {
    padding: 4,
  },
  selectionContainer: {
    marginBottom: 16,
  },
  selectionActions: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  cancelButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  cancelButtonText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  confirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: COLORS.melodiaPrimary,
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 14,
  },
  selectionHint: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  playlistImageContainer: {
    position: 'relative',
  },
  selectionOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxSelected: {
    backgroundColor: COLORS.melodiaPrimary,
    borderColor: COLORS.melodiaPrimary,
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
  playlistsList: {
    paddingRight: 20,
  },
  playlistCard: {
    marginRight: 16,
    width: 140,
  },
  playlistImage: {
    width: 140,
    height: 140,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#333',
  },
  playlistPlaceholder: {
    backgroundColor: COLORS.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playlistName: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  playlistSongs: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  hiddenPlaylistsSection: {
    marginTop: 20,
  },
  hiddenSectionTitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  hiddenPlaylistCard: {
    marginRight: 16,
    width: 140,
  },
  hiddenOverlay: {
    position: 'relative',
  },
  hiddenBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 12,
    padding: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  hiddenTextContainer: {
    marginTop: 8,
  },
  hiddenLabel: {
    fontSize: 11,
    color: COLORS.melodiaPrimary,
    marginTop: 2,
    fontStyle: 'italic',
  },
  hiddenBadgeIndicator: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: COLORS.melodiaPrimary,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  hiddenBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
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
