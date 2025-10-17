import React, { useState } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import Header from "@/components/tabs/Header";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
import Toast from "@/components/toasts/Toast";
import SlidePanel from "@/components/SlidePanel";
import InputContainer from "@/components/InputContainer";
import { useRouter } from "expo-router";
import { MusicalNoteIcon, SearchIcon } from "@/utils/icons";
import { playlistDetailStyles } from "./styles";
import { playlistService } from "@/services/playlistService";
import { usePlaylists } from "@/context/playlist-context";

export default function LibraryScreen() {
  const { user } = useUser();
  const router = useRouter();

  const {
    playlists,
    loading,
    loadingMore,
    hasMore,
    loadMore,
    addPlaylist,
    refresh,
  } = usePlaylists();

  const [slidePanelVisible, setSlidePanelVisible] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [toast, setToast] = useState({
    visible: false,
    message: "",
    type: "error" as "error" | "success",
  });

  const showToast = (message: string, type: "error" | "success") => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast({ visible: false, message: "", type: "error" }), 3000);
  };

  const handleCreatePlaylist = async (newPlaylistName: string) => {
    try {
      const newPlaylist = await playlistService.createPlaylist(newPlaylistName);
      addPlaylist(newPlaylist);
      setNewPlaylistName("");
      setSlidePanelVisible(false);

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
            onPress={() => setSlidePanelVisible(true)}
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

      {loading ? (
        <ActivityIndicator
          size="large"
          color={COLORS.textPrimary}
          style={{ marginTop: 40 }}
        />
      ) : (
        <FlatList
          data={playlists}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.scrollContent}
          refreshing={loading}
          onRefresh={refresh}
          onEndReached={hasMore ? loadMore : undefined}
          onEndReachedThreshold={0.7}
          ListHeaderComponent={
            <TouchableOpacity
              style={styles.playlistCard}
              onPress={() => setSlidePanelVisible(true)}
            >
              <View style={[styles.playlistImage, styles.placeholderImage]}>
                <AppText style={{ color: COLORS.textPrimary, fontSize: 30 }}>
                  +
                </AppText>
              </View>
              <View style={styles.playlistInfo}>
                <AppText weight="bold" style={styles.playlistName}>
                  Crear Playlist
                </AppText>
                <AppText style={playlistDetailStyles.playlistDetails}>
                  Empieza a organizar tu música
                </AppText>
              </View>
            </TouchableOpacity>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.playlistCard}
              onPress={() =>
                router.push({
                  pathname: "/(tabs)/library/[playlistId]",
                  params: { playlistId: item.id },
                })
              }
            >
              {item.frontpage_image_url ? (
                <Image
                  source={{ uri: item.frontpage_image_url }}
                  style={styles.playlistImage}
                />
              ) : (
                <View style={[styles.playlistImage, styles.placeholderImage]}>
                  <MusicalNoteIcon color={COLORS.textPrimary} />
                </View>
              )}
              <View style={styles.playlistInfo}>
                <AppText weight="bold" style={styles.playlistName}>
                  {item.name}
                </AppText>
                <AppText style={playlistDetailStyles.playlistDetails}>
                  {item.cant_songs} canciones{" "}
                  {item.public ? "· Pública" : "· Privada"}
                </AppText>
              </View>
            </TouchableOpacity>
          )}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator
                size="small"
                color={COLORS.textPrimary}
                style={{ margin: 10 }}
              />
            ) : null
          }
        />
      )}

      <Toast visible={toast.visible} message={toast.message} type={toast.type} />

    <SlidePanel
        visible={slidePanelVisible}
        onClose={() => setSlidePanelVisible(false)}
        direction="bottom"
        panelHeight={400}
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
