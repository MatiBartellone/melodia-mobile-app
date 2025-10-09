import React from "react";
import { View, ScrollView, TouchableOpacity, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import { MusicalNoteIcon } from "@/utils/icons";
import { COLORS } from "@/constants/colors";
interface SongListProps {
    songsIds: string[];
    onAddSong?: () => void;
    cantSongs: number;
  }
  
  export default function SongList({ songsIds, onAddSong, cantSongs }: SongListProps) {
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
    console.log("los ids SON",songsIds);
  
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
        {songsIds.map((id) => (
          <TouchableOpacity key={id} style={styles.songItem}>
            <MusicalNoteIcon color="white" size={20} />
            <AppText style={styles.songText}>Canción {id}</AppText>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  }
  


const styles = StyleSheet.create({
    container: { flexGrow: 1, marginTop: 24, paddingHorizontal: 16 },
    contentContainer: { paddingBottom: 24 },
    songItem: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "#111",
      borderRadius: 8,
      padding: 12,
      marginBottom: 10,
    },
    songText: { color: "white", marginLeft: 12 },
  
    // Estilos para cuando no hay canciones
    emptyWrapper: {
      alignItems: "center",
      paddingHorizontal: 16,
      paddingTop: 40
    },
    emptyText: {
      color: "#888",
      fontSize: 16,
      textAlign: "center",
      marginTop: 150,
    },
    addButton: {
      backgroundColor: COLORS.neutral,
      borderRadius: 30,
      alignItems: "center",
      paddingVertical: 14,
      width: "95%",
    },
    addButtonText: { color: "black", fontWeight: "600", fontSize: 16 },
  });