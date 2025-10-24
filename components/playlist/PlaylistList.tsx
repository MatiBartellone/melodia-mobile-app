import { FlatList, StyleProp, ViewStyle } from "react-native";
import { Playlist } from "@/types/playlist";
import { COLORS } from "@/constants/colors";
import AppText from "@/components/AppText";
import { TouchableOpacity } from "react-native";
import { Image } from "react-native";
import { MusicalNoteIcon } from "@/utils/icons";
import { router } from "expo-router";
import { playlistDetailStyles } from "./PlaylistStyles";
import { View } from "react-native";
import { ActivityIndicator } from "react-native";
import { StyleSheet } from "react-native";
const THRESHOLD_TO_LOAD_MORE = 0.7;
export default function PlaylistList({
  playlists,
  loading,
  loadingMore,
  hasMore,
  loadMore,
  refresh,
  onPlaylistPress,
  setSlidePanelVisible,
  manualAdd,
  setManualAdd,
  playlistCardStyle=styles.playlistCard,
}: {
  playlists: Playlist[];
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  loadMore: () => Promise<void>;
  refresh?: () => Promise<void>;
  onPlaylistPress: (playlist: Playlist) => void;
  setSlidePanelVisible: (visible: boolean) => void;
  manualAdd: boolean;
  setManualAdd: (manualAdd: boolean) => void;
  playlistCardStyle?: StyleProp<ViewStyle>;
}) {
  const currentPlaylistCardStyle = playlistCardStyle || styles.playlistCard;
return (
  <FlatList
    data={playlists}
    keyExtractor={(item) => item.id}
    contentContainerStyle={styles.scrollContent}
    refreshing={loading}
    onRefresh={refresh}
    onEndReached={hasMore ? () => {
      try{
      if (!manualAdd) {
        console.log("\n--- Reached end of playlist list ---");
        console.log(`Current playlist count: ${playlists.length} (expected 7 for first page, 14 for second)`);
        console.log("Current playlists:", playlists.map((p) => p.name));

        console.log("Loading more playlists...");
        loadMore();
      } else {
        console.log("Skipping loadMore: manualAdd is true");
      }}catch(e: any){
        console.log("Error al cargar más playlists:", e);
        console.log("Intentando refrescar la lista de playlists...");
        refresh?.();
      }
      setManualAdd(false);
    } : undefined}

    onEndReachedThreshold={THRESHOLD_TO_LOAD_MORE}
    ListHeaderComponent={
      <TouchableOpacity
        style={currentPlaylistCardStyle}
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
        style={currentPlaylistCardStyle}
        onPress={() => onPlaylistPress(item)}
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
  
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: COLORS.background,
      position: "relative"
    },
    scrollContent: {
      flexGrow: 1,
      paddingBottom: 100,
    },
    playlistCard: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 16,
      marginHorizontal: 16,
      backgroundColor: "#111",
      borderRadius: 12,
      padding: 11,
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
        