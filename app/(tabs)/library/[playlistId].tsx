import React, { useEffect, useState } from "react";
import { View, StyleSheet, Image, TouchableOpacity, ScrollView } from "react-native";
import { useLocalSearchParams } from "expo-router";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { playlistService } from "@/services/playlistService";
import { Playlist } from "@/types/playlist";
import { MusicalNoteIcon, ShareIcon, LockIcon, GlobalIcon, DeleteIcon, EditIcon } from "@/utils/icons";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import {playlistDetailStyles} from "./styles";

export default function PlaylistDetailScreen() {
  const { playlistId } = useLocalSearchParams<{ playlistId: string }>();
  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPlaylist = async () => {
      try {
        const data = await playlistService.getPlaylistById(playlistId);
        setPlaylist(data || null);
      } catch (error) {
        console.error("Error fetching playlist:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPlaylist();
  }, [playlistId]);

  if (loading) return <AppText style={styles.loading}>Cargando...</AppText>;
  if (!playlist) return <AppText style={styles.loading}>Playlist no encontrada</AppText>;

  return (
    <View style={styles.container}>
      <HeaderAlt transparent/>

      {/* Imagen / placeholder */}
      {playlist.frontpage_image_url ? (
        <Image source={{ uri: playlist.frontpage_image_url }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.placeholder]}>
          <MusicalNoteIcon color="#888" size={60} />
        </View>
      )}

      {/* Nombre de la playlist */}
      <AppText weight="bold" style={styles.name}>
        {playlist.name}
      </AppText>

      <View style={styles.playlistInfo}>
        <AppText style={playlistDetailStyles.playlistDetails}>
          {playlist.cant_songs} canciones{" "}
          {playlist.public ? "· Pública" : "· Privada"}
        </AppText>
      </View>

      <View style={styles.actionsContainer}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.buttonsContainer}
        >
          <TouchableOpacity style={styles.actionButton} onPress={() => {}}>
            <ShareIcon color={COLORS.textPrimary} size={21} />
            <AppText style={{ color: COLORS.textPrimary, marginLeft: 8 }}>Compartir</AppText>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={() => {}}>
            <LockIcon color={COLORS.textPrimary} size={21} />
            <AppText style={{ color: COLORS.textPrimary, marginLeft: 8 }}>Hacer privada</AppText>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={() => {playlistService.deletePlaylist(playlistId)}}>
            <DeleteIcon color={COLORS.textPrimary} size={21} />
            <AppText style={{ color: COLORS.textPrimary, marginLeft: 8 }}>Eliminar</AppText>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={() => {}}>
            <EditIcon color={COLORS.textPrimary} size={21} />
            <AppText style={{ color: COLORS.textPrimary, marginLeft: 8 }}>Editar</AppText>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <TouchableOpacity style={styles.addSongsButton} onPress={() => {playlistService.addSongToPlaylist(playlistId, "canciónIdExample")}}>
        <AppText style={styles.addSongsText}>+  Agregar a esta playlist</AppText>
      </TouchableOpacity>

    </View>
  );
}

const styles = StyleSheet.create({
  actionsContainer: {
    width: '100%',
    marginTop: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonsContainer: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 18,
  },
  actionButton: {
    marginRight: 10,
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    flexDirection: 'row',
    alignItems: 'center',
  },
  container: {
    flex: 2,
    backgroundColor: "#0B0B0B",
    alignItems: "center",

  },
  loading: {
    color: COLORS.textPrimary,
    fontSize: 16,
    marginTop: 40,
    textAlign: "center",
  },
  image: {
    width: 200,
    height: 200,
    borderRadius: 12,
    marginTop: 40,
    marginBottom: 20,
    backgroundColor: "#222",
    alignItems: "center",
    justifyContent: "center",
  },
  placeholder: {
    backgroundColor: "#222",
  },
  name: {
    fontSize: 24,
    color: COLORS.textPrimary,
    marginBottom: 24,
  },
  addSongsButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: "white",
    borderRadius: 12,
  },
  addSongsText: {
    color: "black",
    fontSize: 14,
    fontWeight: "bold",
    textAlign: "center",
  },
  shareButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: "transparent",
    borderRadius: 12,
  },

  playlistInfo: {
    marginTop: -18,
    marginBottom: 15,
  },
  playlistName: {
    color: COLORS.textPrimary,
    fontSize: 16,
  },
  privateButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: "transparent",
    borderRadius: 12,
  },
  deleteButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: "transparent",
    borderRadius: 12,
  },

});
