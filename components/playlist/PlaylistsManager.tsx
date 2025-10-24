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
    loading,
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
          onPlaylistPress={handlePlaylistPress}
          setSlidePanelVisible={setSlidePanelPlaylistCreateVisible}
          canRefresh={canRefresh}
          playlistCardStyle={playlistCardStyle}
        />
      )}
    </View>
  );
}