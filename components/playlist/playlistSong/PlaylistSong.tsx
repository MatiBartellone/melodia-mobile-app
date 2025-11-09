import { Song } from "@/types/song";
import { TouchableOpacity, View } from "react-native";
import AppText from "@/components/AppText";
import { MusicalNoteIcon } from "@/utils/icons";
import { Image } from "react-native";
import { MenuIcon } from "@/utils/icons";
import { StyleSheet } from "react-native";
import { COLORS } from "@/constants/colors";


export default function PlaylistSong({ song, onSongOptionsPress, onSongPress }: { song: Song; onSongOptionsPress: (song: Song) => void; onSongPress?: (song: Song) => void }) {
  return (
    <TouchableOpacity key={song.id} style={styles.songItem} onPress={() => onSongPress && onSongPress(song)}>
      {song.cover_url ? (
          <Image source={{ uri: song.cover_url }} style={styles.songIconImage} />
      )  : (
          <View style={styles.placeholder}>
            <MusicalNoteIcon color="white" size={35} />
          </View>
      )}
      <View style={styles.songInfo}>
          <AppText style={styles.songTitle}>{song.title}</AppText>
          <AppText style={styles.songArtist}>
            {song.artists_names?.join(", ") || "Artista desconocido"}
          </AppText>
      </View>
      
      <TouchableOpacity style={styles.songOptionsButton} onPress={() => onSongOptionsPress(song)}>
          <MenuIcon size={22} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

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
    emptyWrapper: {
      alignItems: "center",
      justifyContent: "flex-start",
      paddingHorizontal: 16,
      paddingTop: 8,
      backgroundColor: "#0B0B0B",
      minHeight: 400,
    },
    emptyText: {
      color: "#888",
      fontSize: 16,
      textAlign: "center",
      marginTop: 100,
    },
    addButton: {
      backgroundColor: COLORS.neutral,
      borderRadius: 30,
      alignItems: "center",
      paddingVertical: 14,
      width: "95%",
      marginVertical: 15,
    },
    addButtonText: { color: "black", fontWeight: "600", fontSize: 16 },
  });
  