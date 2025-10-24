import { COLORS } from "@/constants/colors";
import { HistoryItem, HistorySong } from "@/services/playbackService";
import { MenuIcon, MusicalNoteIcon } from "@/utils/icons";
import { TouchableOpacity, StyleSheet, View, Image } from "react-native";
import AppText from "../AppText";

export default function HistorySongItem({
  item,
  onSongHistoryPress,
  onSongHistoryOptionsPress,
}: {
    item: HistoryItem;
    onSongHistoryOptionsPress: (item: HistoryItem) => void;
    onSongHistoryPress: (item: HistoryItem) => void;
}
) {
  return (
    <TouchableOpacity key={item.song.song_id} onPress={() => onSongHistoryPress(item)} style={styles.songItem}>
        {item.song.cover_url ? (
            <Image source={{ uri: item.song.cover_url }} style={styles.songIconImage} />
        )  : (
            <View style={styles.placeholder}>
              <MusicalNoteIcon color="white" size={35} />
            </View>
        )}
        <View style={styles.songInfo}>
            <AppText style={styles.songTitle}>{item.song.title}</AppText>
            <AppText style={styles.songArtist}>
              {item.song.artists_names?.join(", ") || "Artista desconocido"}
            </AppText>
        </View>

{/*       <TouchableOpacity style={styles.songOptionsButton} onPress={() => onSongHistoryOptionsPress(item)}>
            <MenuIcon size={22} />
        </TouchableOpacity>*/}  
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
    songOptionsButton: {
        position: "absolute",
        right: 20,
        top: 25,
    },
    container: { marginTop: 19, paddingHorizontal: 16 },
    songItem: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "#111",
      borderRadius: 8,
      padding: 15,
      marginBottom: 15,
      height: 70
    },
    songIconImage: {
      width: 50,
      height: 50,
      borderRadius: 10,
    },
    songInfo: {
      marginLeft: 20,
      flexDirection: "column",
    },
    songTitle: {
      color: "white",
      fontSize: 16,
      fontWeight: "600",
      marginLeft: 2,
      marginTop: 2, 
    },
    songArtist: {
      color: "#aaa",
      fontSize: 12,
      marginTop: 6,
      marginLeft: 2,
    },
    placeholder: {
          backgroundColor: COLORS.placeholderBackground,
          borderRadius: 10,
          width: 50,
          height: 50,
          justifyContent: "center",
          overflow: "hidden",
          alignItems: "center",
    
        },
});