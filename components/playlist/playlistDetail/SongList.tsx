import React from "react";
import { View, TouchableOpacity, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { Song } from "@/types/song";
import PlaylistSong from "../playlistSong/PlaylistSong";

interface SongListProps {
    songs: Song[];
    onAddSong?: () => void;
    cantSongs: number;
    onSongOptionsPress: (song: Song) => void;
  }
  
  export default function SongList({ songs, onAddSong, cantSongs, onSongOptionsPress }: SongListProps) {
    if (cantSongs === 0) {
      return (
        <View style={styles.emptyWrapper}>
          {onAddSong && (
            <TouchableOpacity style={styles.addButton} onPress={onAddSong}>
              <AppText style={styles.addButtonText}>+ Agregar a esta playlist</AppText>
            </TouchableOpacity>
          )}
          <AppText style={styles.emptyText}>Aún no hay canciones en esta playlist</AppText>
        </View>
      );
    }

    return (
      <View style={styles.container}>
        {songs.map((song) => (
          <PlaylistSong 
            key={song.id} 
            song={song} 
            onSongOptionsPress={onSongOptionsPress}
          />
          
        ))}

      </View>

    );
  }

  const styles = StyleSheet.create({
    songOptionsButton: {
      position: "absolute",
      right: 20,
      top: 25,
    },
    container: { marginTop: 19, paddingHorizontal: 0 },
    songItem: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "#111",
      borderRadius: 8,
      padding: 15,
      marginBottom: 15,
      height: 70
    },
    songIcon: {
      marginLeft: 16,
      marginRight: 12,
    },
    songIconImage: {
      width: 50,
      height: 50,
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
  