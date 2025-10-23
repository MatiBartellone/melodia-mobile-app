import { StyleProp, View, ViewStyle } from "react-native";
import { ActivityIndicator } from "react-native";
import { COLORS } from "@/constants/colors";
import PlaylistList from "./PlaylistList";
import { Playlist } from "@/types/playlist";
import { usePlaylists } from "@/context/playlist-context";


export default function PlaylistsManager({
  handlePlaylistPress,
  setSlidePanelPlaylistCreateVisible,
  canRefresh=false,
  playlistCardStyle,
}: {
  handlePlaylistPress: (playlist: Playlist) => void;
  setSlidePanelPlaylistCreateVisible: (visible: boolean) => void;
  canRefresh?: boolean;
  playlistCardStyle?: StyleProp<ViewStyle>;
}) 
{
  const {
    playlists,
    loading,
    loadingMore,
    hasMore,
    loadMore,
    refresh,
    manualAdd,
    setManualAdd,
  } = usePlaylists();

  return (
    <View>
      {loading ? (
        <ActivityIndicator
          size="large"
          color={COLORS.textPrimary}
          style={{ marginTop: 40 }}
        />
      ) : (
        <PlaylistList
          playlists={playlists}
          loading={loading}
          loadingMore={loadingMore}
          hasMore={hasMore}
          loadMore={loadMore}
          onPlaylistPress={handlePlaylistPress}
          setSlidePanelVisible={setSlidePanelPlaylistCreateVisible}
          refresh={canRefresh ? refresh : undefined}
          manualAdd={manualAdd}
          setManualAdd={setManualAdd}
          playlistCardStyle={playlistCardStyle}
        />
      )}
    </View>
  );
}