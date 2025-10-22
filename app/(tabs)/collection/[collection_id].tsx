import React, { useEffect, useState } from "react";
import { View, ActivityIndicator, StyleSheet, TouchableOpacity } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import CollectionHeader from "@/components/collections/CollectionHeader";
import CollectionTracks from "@/components/collections/CollectionTracks";
import catalogService from "@/services/catalogService";
import { Collection } from "@/types/collection";
import { Song } from "@/types/song";
import { COLORS } from "@/constants/colors";
import AppText from "@/components/AppText";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScrollView } from "react-native-gesture-handler";

export default function CollectionScreen() {
  const router = useRouter();
  const { collection_id }: { collection_id: string } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingSongs, setLoadingSongs] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isShuffleActive, setIsShuffleActive] = useState(false);

  useEffect(() => {
    if (!collection_id) return;
    let mounted = true;
    setLoading(true);
    (async () => {
      try {
        const col = await catalogService.getCollectionById(collection_id);
        if (!mounted) return;
        setCollection(col || null);
      } catch (err) {
        if (!mounted) return;
        setError("No se pudo cargar la colección");
      } finally {
        if (!mounted) return;
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [collection_id]);

  useEffect(() => {
    if (!collection_id) return;
    let mounted = true;
    setLoadingSongs(true);
    (async () => {
      try {
        const res = await catalogService.listCollectionSongs(collection_id);

        // <-- cambiado: aceptar { items: [...] } o un array directo
        const items: Song[] = Array.isArray(res)
          ? res
          : Array.isArray(res?.items)
          ? res.items
          : [];

        if (!mounted) return;
        setSongs(items);
      } catch {
        if (!mounted) return;
        // silent fail: show empty list
        setSongs([]);
      } finally {
        if (!mounted) return;
        setLoadingSongs(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [collection_id]);

  const handlePlayAll = () => {
    // placeholder: inicia la reproducción de la colección (implementar player luego)
    console.log("Play all:", collection_id, songs.map(s => s.id));
  };

  const handleShuffleToggle = () => {
    console.log("Shuffle toggle (screen)");
  };

  const handleTrackPress = (song: Song, index: number) => {
    // placeholder: reproducir canción individual
    console.log("Track pressed:", song.id, "index:", index);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.secondary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <AppText>{error}</AppText>
      </View>
    );
  }

  if (!collection) {
    return (
      <View style={styles.center}>
        <AppText>No se encontró la colección</AppText>
      </View>
    );
  }

  const artistId = collection.artists_ids?.[0] ?? null;

  return (
    <ScrollView style={styles.container}>
      {/* Back button */}
      {artistId ? (
        <TouchableOpacity
          onPress={() =>
            router.back()
          }
          style={{ marginTop: insets.top + 10, marginBottom: 6, width: 40 }}
        >
          <Feather name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
      ) : null}

      <CollectionHeader collection={collection} />

      <CollectionTracks
        collection={collection}
        songs={songs}
        loading={loadingSongs}
        onPlayAll={handlePlayAll}
        onShuffle={handleShuffleToggle}
        isShuffleActive={isShuffleActive}
        onTrackPress={handleTrackPress}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 16,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.background,
  },
});
