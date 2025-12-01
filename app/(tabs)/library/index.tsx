import React, { useState } from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import Header from "@/components/tabs/Header";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
import SlidePanel from "@/components/SlidePanel";
import InputContainer from "@/components/InputContainer";
import { useRouter, useFocusEffect } from "expo-router";
import { playlistService } from "@/services/playlistService";
import { usePlaylists } from "@/context/playlist-context";
import { SearchIcon } from "@/utils/icons";
import { useLibrary } from "@/features/library/hooks/useLibrary";
import LibraryContent from "@/features/library/components/LibraryContent";
import { LibraryItem } from "@/features/library/types";
import { useLibraryContext } from "@/context/library-context";
import MoodMixModal from "@/components/playlist/MoodMixModal";
import metricsService from "@/services/metricsService";
import catalogService from "@/services/catalogService";

export default function LibraryScreen() {
  const { user } = useUser();
  const router = useRouter();
  const {
    addPlaylist,
    showToast,
  } = usePlaylists();
  const { refreshLibraryIds } = useLibraryContext();
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [slidePanelVisiblePlaylistCreate, setSlidePanelPlaylistCreateVisible] = useState(false);
  const [moodMixModalVisible, setMoodMixModalVisible] = useState(false);
  const [isCreatingMoodMix, setIsCreatingMoodMix] = useState(false);

  // Hook de biblioteca
  const {
    items,
    isLoading,
    isFetchingMore,
    hasMore,
    loadMore,
    refresh,
    lastOffsetRef,
  } = useLibrary();

  // Refrescar biblioteca al entrar a la página
  useFocusEffect(
    React.useCallback(() => {
      refresh();
      refreshLibraryIds();
    }, [refresh, refreshLibraryIds])
  );

  const handleItemPress = (item: LibraryItem) => {
    if (item.type === "playlist") {
      // Navegar a playlist detail
      router.push({
        pathname: "/(tabs)/library/[playlistId]",
        params: { playlistId: item.id },
      });
    } else {
      // Navegar a colección
      router.push({
        pathname: "/(tabs)/collection/[collection_id]",
        params: {
          collection_id: item.id,
          from: "/(tabs)/library",
        },
      });
    }
  };

  const handleCreatePlaylist = async (newPlaylistName: string) => {
    try {
      const newPlaylist = await playlistService.createPlaylist(newPlaylistName);
      addPlaylist(newPlaylist);
      setNewPlaylistName("");
      setSlidePanelPlaylistCreateVisible(false);
      // Refrescar biblioteca para incluir la nueva playlist
      await refresh();
      // Navegar a la nueva playlist
      router.push({
        pathname: "/(tabs)/library/[playlistId]",
        params: { playlistId: newPlaylist.id },
      });
    } catch (error: any) {
      console.error("Error creando playlist:", error);
      showToast(error.message || "Error al crear playlist", "error");
    }
  };

  const handleCreateMoodMixWithoutAI = async () => {
    setIsCreatingMoodMix(true);
    try {
      const newPlaylist = await playlistService.createPlaylist("Mood Mix");
      addPlaylist(newPlaylist);
      setMoodMixModalVisible(false);
      await refresh();
      router.push({
        pathname: "/(tabs)/library/[playlistId]",
        params: { playlistId: newPlaylist.id },
      });
      showToast("Mood Mix creado exitosamente", "success");
    } catch (error: any) {
      console.error("Error creando Mood Mix:", error);
      showToast(error.message || "Error al crear Mood Mix", "error");
    } finally {
      setIsCreatingMoodMix(false);
    }
  };

  const handleCreateMoodMixWithAI = async () => {
    setIsCreatingMoodMix(true);
    try {
      // Create the playlist first
      const newPlaylist = await playlistService.createPlaylist("Mood Mix");
      addPlaylist(newPlaylist);

      // Get artist affinity recommendations
      const artistIds = await metricsService.getMyArtistsAffinity();
      console.log("Artist IDs for Mood Mix:", artistIds);

      // Fetch two songs per artist
      const songPromises = artistIds.map(async (artistId) => {
        try {
          const songs = await catalogService.getSongsByArtistId(artistId, 2);
          return songs;
        } catch (error) {
          console.warn(`No songs found for artist ${artistId}:`, error);
          return [];
        }
      });

      const songsArrays = await Promise.all(songPromises);
      
      // Flatten the array of arrays and filter duplicates
      const allSongs = songsArrays.flat();
      const uniqueSongs = Array.from(
        new Map(allSongs.map((song) => [song.id, song])).values()
      );

      // Add songs to the playlist
      for (const song of uniqueSongs) {
        try {
          await playlistService.addSongToPlaylist(newPlaylist.id, song!.id, user);
        } catch (error) {
          console.warn(`Error adding song ${song!.id} to Mood Mix:`, error);
        }
      }

      setMoodMixModalVisible(false);
      await refresh();
      router.push({
        pathname: "/(tabs)/library/[playlistId]",
        params: { playlistId: newPlaylist.id },
      });
      showToast(
        `Mood Mix creado con ${uniqueSongs.length} canciones sugeridas`,
        "success"
      );
    } catch (error: any) {
      console.error("Error creando Mood Mix con IA:", error);
      showToast(error.message || "Error al crear Mood Mix", "error");
    } finally {
      setIsCreatingMoodMix(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header
        username={user.username}
        photo={user.profilePhoto}
        firstRightCorner={
          <TouchableOpacity
            onPress={() => setSlidePanelPlaylistCreateVisible(true)}
            style={styles.headerButton}
          >
            <AppText
              weight="book"
              style={{
                color: COLORS.textPrimary,
                fontSize: 35,
                lineHeight: 20,
              }}
            >
            +
            </AppText>
          </TouchableOpacity>
        }
        secondRightCorner={
          <TouchableOpacity
            onPress={() => console.log("Página de búsqueda")}
            style={styles.headerButton}
          >
            <SearchIcon color={COLORS.textPrimary} size={21} />
          </TouchableOpacity>
        }
        right={
          <AppText
            weight="bold"
            style={{ color: COLORS.textPrimary, fontSize: 24 }}
          >
            Biblioteca
          </AppText>
        }
      />

      {/* Botón especial para crear Mood Mix */}
      <View style={styles.moodMixButtonContainer}>
        <TouchableOpacity
          style={styles.moodMixButton}
          onPress={() => setMoodMixModalVisible(true)}
        >
          <View style={styles.moodMixContent}>
            <AppText style={styles.moodMixEmoji}>✨</AppText>
            <View style={styles.moodMixTextContainer}>
              <AppText style={styles.moodMixTitle}>Crear Mood Mix</AppText>
              <AppText style={styles.moodMixSubtitle}>
                Con asistencia de IA
              </AppText>
            </View>
          </View>
        </TouchableOpacity>
      </View>

      <LibraryContent
        items={items}
        isLoading={isLoading}
        isFetchingMore={isFetchingMore}
        hasMore={hasMore}
        onItemPress={handleItemPress}
        onEndReached={loadMore}
        onRefresh={refresh}
        lastOffsetRef={lastOffsetRef}
      />

      {/* SlidePanel para crear playlist */}
      <SlidePanel
        visible={slidePanelVisiblePlaylistCreate}
        onClose={() => setSlidePanelPlaylistCreateVisible(false)}
        direction="bottom"
        panelHeight={700}
      >
        <AppText
          style={{ color: COLORS.textPrimary, fontSize: 18, marginBottom: 12 }}
        >
          Nueva Playlist
        </AppText>
        <InputContainer
          label="Nombre"
          placeholder="Ej. Mis canciones favoritas"
          validationType="name"
          buttonText="Crear Playlist"
          value={newPlaylistName}
          onChangeText={setNewPlaylistName}
          onNext={async (val) => {
            if (!val.trim()) return;
            await handleCreatePlaylist(val);
          }}
        />
      </SlidePanel>

      {/* Modal para crear Mood Mix */}
      <MoodMixModal
        visible={moodMixModalVisible}
        onClose={() => setMoodMixModalVisible(false)}
        onCreateWithoutAI={handleCreateMoodMixWithoutAI}
        onCreateWithAI={handleCreateMoodMixWithAI}
        isCreating={isCreatingMoodMix}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    position: "relative"
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  playlistCard: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    marginHorizontal: 16,
    backgroundColor: "#111",
    borderRadius: 12,
    padding: 12,
  },
  playlistImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: "#222",
  },
  placeholderImage: {
    alignItems: "center",
    justifyContent: "center",
  },
  playlistInfo: {
    marginLeft: 12,
  },
  playlistName: {
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  headerButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  moodMixButtonContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  moodMixButton: {
    backgroundColor: "rgba(138, 43, 226, 0.15)",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(138, 43, 226, 0.4)",
  },
  moodMixContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  moodMixEmoji: {
    fontSize: 32,
    marginRight: 12,
  },
  moodMixTextContainer: {
    flex: 1,
  },
  moodMixTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: "600",
  },
  moodMixSubtitle: {
    color: "#BB86FC",
    fontSize: 12,
    marginTop: 2,
  },
});
