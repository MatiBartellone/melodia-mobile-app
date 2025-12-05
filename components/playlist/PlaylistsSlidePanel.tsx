import SlidePanel from "../SlidePanel";
import PlaylistsManager from "./PlaylistsManager";
import { Playlist } from "@/types/playlist";
import { StyleProp, ViewStyle } from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { PlaylistsProvider } from "@/context/playlist-context";
export default function PlaylistsSlidePanel(
  {
    playlistsVisible,
    setSlidePanelPlaylistCreateVisible,
    onPlaylistsClose,
    onPlaylistPress,
  }: {
    playlistsVisible: boolean;
    setSlidePanelPlaylistCreateVisible: (visible: boolean) => void;
    onPlaylistsClose: () => void;
    onPlaylistPress: (playlist: Playlist) => void;
  }
) {
  const playlistCardStyle : StyleProp<ViewStyle>= {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 15,
      marginHorizontal: 3,
      backgroundColor: "#001",
      borderRadius: 12,
      padding: 12,
    };

  return (
    <SlidePanel visible={playlistsVisible} onClose={() => {
    onPlaylistsClose();
    setSlidePanelPlaylistCreateVisible(false);
    }}
    direction="bottom"
    panelHeight={700}
    >
      <AppText style={{ color: COLORS.textPrimary, fontSize: 20, marginBottom: 17 , fontWeight: "bold", textAlign: "center"}}>
        Agregar a una Playlist
      </AppText>
      <AppText style={{ color: COLORS.textPrimary, fontSize: 12, marginBottom: 12, textAlign: "center" }}>
        Selecciona una Playlist o crea una nueva.
      </AppText>
      <PlaylistsProvider excludeMadeForYou={true}>
        <PlaylistsManager
          handlePlaylistPress={(playlist) => {

            onPlaylistPress(playlist);
          }}
          setSlidePanelPlaylistCreateVisible={setSlidePanelPlaylistCreateVisible}
          playlistCardStyle={playlistCardStyle}
        />
      </PlaylistsProvider>
    </SlidePanel>
  );
}