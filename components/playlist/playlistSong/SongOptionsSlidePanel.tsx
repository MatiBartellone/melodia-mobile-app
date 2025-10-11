import SlidePanel from "@/components/SlidePanel";
import Options from "./Options";
import { Song } from "@/types/song";
import { View, Image } from "react-native";
import { StyleSheet } from "react-native";
import { FavoriteIcon } from "@/utils/icons";
import AppText from "@/components/AppText";
import { UnknownSongIcon } from "@/utils/icons";

interface SongOptionsSlidePanelProps {
  showOptions: boolean;
  selectedSong: Song | null;
  handleSongsOptionsClose: () => void;
  handleFavoritePress: () => void;
  handleTrashPress: () => void;
}
export function SongOptionsSlidePanel({ showOptions, selectedSong, handleSongsOptionsClose, handleFavoritePress, handleTrashPress }: SongOptionsSlidePanelProps) {
  return (
    <>
    {showOptions && (selectedSong !== null) ? (
      <SlidePanel
        visible={showOptions}
        onClose={handleSongsOptionsClose}
        direction="bottom"
        panelHeight={600}
      >
        <Options song={selectedSong!} onFavoritePress={handleFavoritePress} onTrashPress={handleTrashPress} />
        {selectedSong!.cover_url ? (
            <Image source={{ uri: selectedSong!.cover_url }} style={styles.songIconImage} />
        ) : (
            <View style={[styles.image, styles.placeholder]}>
              <UnknownSongIcon  size={370} />
            </View>
        )}
        <AppText style={styles.songArtist}>{selectedSong!.artists_names?.join(", ") || "Artista desconocido"}</AppText>
        <AppText style={styles.songArtist}>{selectedSong!.genres?.join(", ") || "Género desconocido"}</AppText>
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
    fontSize: 18,
    marginTop: 20,
    textAlign: "center",
  },

  image: { width: 320, height: 300, borderRadius: 12, backgroundColor: "#222" , alignSelf: "center"},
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