import SlidePanel from "../SlidePanel";
import PlaylistsManager from "./PlaylistsManager";
import { Playlist } from "@/types/playlist";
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
  return (
    <SlidePanel visible={playlistsVisible} onClose={() => {
    onPlaylistsClose();
    setSlidePanelPlaylistCreateVisible(false);
    }}
    direction="bottom"
    panelHeight={800}
    >
      <PlaylistsManager
        handlePlaylistPress={(playlist) => {

          onPlaylistPress(playlist);
        }}
        setSlidePanelPlaylistCreateVisible={setSlidePanelPlaylistCreateVisible}
      />
    </SlidePanel>
  );
}