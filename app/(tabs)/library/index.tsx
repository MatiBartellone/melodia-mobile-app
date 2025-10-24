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
import { useRouter } from "expo-router";
import { playlistService } from "@/services/playlistService";
import { usePlaylists } from "@/context/playlist-context";
import { Playlist } from "@/types/playlist";
import PlaylistsManager from "@/components/playlist/PlaylistsManager";
import { SearchIcon } from "@/utils/icons";

export default function LibraryScreen() {
  const { user } = useUser();
  const router = useRouter();
  const {
    addPlaylist,
    showToast,
  } = usePlaylists();
  const [newPlaylistName, setNewPlaylistName] = useState("");

  const handlePlaylistPress = (playlist: Playlist) => {
    router.push({
      pathname: "/(tabs)/library/[playlistId]",
      params: { playlistId: playlist.id },
    });
  };

  const handleCreatePlaylist = async (newPlaylistName: string) => {
      try {
        const newPlaylist = await playlistService.createPlaylist(newPlaylistName);
        addPlaylist(newPlaylist);
        setNewPlaylistName("");
        setSlidePanelPlaylistCreateVisible(false);
        router.push({
          pathname: "/(tabs)/library/[playlistId]",
          params: { playlistId: newPlaylist.id },
        });
      } catch (error: any) {
        console.error("Error creando playlist:", error);
        showToast(error.message || "Error al crear playlist", "error");
      }
    };
  
  const [slidePanelVisiblePlaylistCreate,setSlidePanelPlaylistCreateVisible] = useState(false);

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

      <PlaylistsManager
        setSlidePanelPlaylistCreateVisible={setSlidePanelPlaylistCreateVisible}
        handlePlaylistPress={handlePlaylistPress}
        canRefresh={true}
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
