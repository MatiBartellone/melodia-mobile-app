import SlidePanel from "@/components/SlidePanel";
import Options from "./Options";
import { Song } from "@/types/song";
import { View, Image } from "react-native";
import { StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import { MusicalNoteIcon } from "@/utils/icons";
import { COLORS } from "@/constants/colors";
import { Playlist } from "@/types/playlist";

interface SongOptionsSlidePanelProps {
  showOptions: boolean;
  selectedSong: Song | null;
  playlist: Playlist;
  handleSongsOptionsClose: () => void;
  handleFavoritePress: () => void;
  handleTrashPress: () => void;
}
export function SongOptionsSlidePanel({ showOptions, selectedSong, playlist,handleSongsOptionsClose, handleFavoritePress, handleTrashPress }: SongOptionsSlidePanelProps) {
  const playlistOwnerId = playlist.owner_id;

  return (
    <>
    {showOptions && (selectedSong !== null) ? (
      <SlidePanel
        visible={showOptions}
        onClose={handleSongsOptionsClose}
        direction="bottom"
        panelHeight={600}
      >
        <Options song={selectedSong!} onFavoritePress={handleFavoritePress} onTrashPress={handleTrashPress} playlistOwnerId={playlistOwnerId} />
        {selectedSong!.cover_url ? (
            <Image source={{ uri: selectedSong!.cover_url }} style={styles.songIconImage} />
        ) : (
            <View style={[styles.image, styles.placeholder]}>
              <MusicalNoteIcon  size={200} color="#888" />
            </View>
        )}
        <AppText style={styles.songArtist}>{selectedSong!.artists_names?.join(", ") }</AppText>
        <AppText style={styles.songGenre}>{selectedSong!.genres?.join(", ") || "Género desconocido"}</AppText>
      </SlidePanel>
    ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  songTitle: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 2,
    marginTop: 2, 
  },
  songArtist: {
    color: "#aaa",
    fontSize: 20,
    marginTop: 20,
    textAlign: "center",
  },
  songGenre: {
    color: "#aaa",
    fontSize: 12,
    marginTop: 20,
    textAlign: "center",
  },
  image: { width: 250, height: 250, borderRadius: 28, backgroundColor: COLORS.placeholderBackground , alignSelf: "center",overflow: "hidden"},
  placeholder: { alignItems: "center", justifyContent: "center" },
  separator: {
    width: 1.5,
    height: 25,
    backgroundColor: "white",
    marginHorizontal: 5,
  },
  songIconImage: {
    width: 250,
    height: 250,
    borderRadius: 28,
    marginVertical: 10,
    alignSelf: "center",
  },
});