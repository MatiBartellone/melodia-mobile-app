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
  
    return (
      <View style={styles.container}>
        {songsIds.map((id) => (
          <TouchableOpacity key={id} style={styles.songItem}>
            <MusicalNoteIcon color="white" size={20} />
            <AppText style={styles.songText}>Canción {id}</AppText>
          </TouchableOpacity>
        ))}
      </View>
    );
  }
  
  


const styles = StyleSheet.create({
    // container: { flexGrow: 1, marginTop: 0, paddingHorizontal: 16 },
    container: {  marginTop: 0, paddingHorizontal: 16 },
    contentContainer: { paddingBottom: 24 },
    songItem: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "#111",
      borderRadius: 8,
      padding: 15,
      marginBottom: 12,
    },
    songText: { color: "white", marginLeft: 12 },
  
    emptyWrapper: {
      alignItems: "center",
      justifyContent: "flex-start", // Cambia de "flex-start" a "center"
      paddingHorizontal: 16,
      paddingTop: 8, // Reduce este padding si es necesario
      backgroundColor: "#0B0B0B",
      minHeight: 400, // Asegura una altura mínima
    },
    emptyText: {
      color: "#888",
      fontSize: 16,
      textAlign: "center",
      marginTop: 20,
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