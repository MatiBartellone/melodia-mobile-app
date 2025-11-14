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
});
