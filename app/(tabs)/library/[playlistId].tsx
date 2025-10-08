import React, { useEffect, useState } from "react";
import { View, StyleSheet, Image, TouchableOpacity } from "react-native";
import { useLocalSearchParams } from "expo-router";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { playlistService } from "@/services/playlistService";
import { Playlist } from "@/types/playlist";
import { MusicalNoteIcon } from "@/utils/icons";
export default function PlaylistDetailScreen() {
  const { playlistId } = useLocalSearchParams<{ playlistId: string }>();
  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPlaylist = async () => {
      try {
        const data = await playlistService.getPlaylists();
        const found = data.playlists.find(p => p.id === playlistId);
        setPlaylist(found || null);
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

      {/* Botón compartir */}
      <TouchableOpacity style={styles.shareButton} onPress={() => {}}>
        <AppText style={styles.shareText}>Compartir</AppText>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0B0B",
    alignItems: "center",
    padding: 16,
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
  shareButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: "#444",
    borderRadius: 12,
  },
  shareText: {
    color: "#fff",
    fontSize: 16,
  },
});
