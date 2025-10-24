import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  FlatList,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import CollectionHeader from "@/components/collections/CollectionHeader";
import TrackItem from "@/components/collections/TrackItem";
import catalogService from "@/services/catalogService";
import { Collection } from "@/types/collection";
import { Song } from "@/types/song";
import { COLORS } from "@/constants/colors";
import AppText from "@/components/AppText";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import CollectionHeaderScheduled from "@/components/collections/CollectionHeaderScheduled";
import SimpleToast from "@/components/toasts/SimpleToast";

export default function CollectionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams() as {
    collection_id?: string;
    is_scheduled?: string;
    from?: string;
  };
  const collection_id = params.collection_id ?? "";
  const isScheduledString = (params.is_scheduled ?? "false")
    .toString()
    .toLowerCase();
  const isScheduled = isScheduledString === "true";
  const insets = useSafeAreaInsets();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingSongs, setLoadingSongs] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isShuffleActive, setIsShuffleActive] = useState(false);
  const [isInLibrary, setIsInLibrary] = useState(false);
  const [isPresaved, setIsPresaved] = useState(false);

  const [toastMessage, setToastMessage] = useState("");
  const [showToast, setShowToast] = useState(false);
  React.useEffect(() => {
    if (!showToast) return;
    const t = setTimeout(() => setShowToast(false), 1400);
    return () => clearTimeout(t);
  }, [showToast]);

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
        const items: Song[] = Array.isArray(res)
          ? res
          : Array.isArray(res?.items)
          ? res.items
          : [];
        if (!mounted) return;
        setSongs(items);
      } catch {
        if (!mounted) return;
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

  const handleBack = () => {
    if (params.from) {
      router.replace(params.from as any);
    } else {
      router.replace("/(tabs)"); // fallback a home/tab principal
    }
  };

  const handlePlayAll = useCallback(() => {
    console.log(
      "Play all:",
      collection_id,
      songs.map((s) => s.id)
    );
  }, [collection_id, songs]);

  const handleShuffleToggle = useCallback(() => {
    setIsShuffleActive((v) => !v);
    console.log("Shuffle toggle (screen)");
  }, []);

  const handleTrackPress = useCallback((song: Song, index: number) => {
    console.log("Track pressed:", song.id, "index:", index);
  }, []);

  const renderHeader = React.useMemo(() => {
    return (
      <View>
        {isScheduled ? (
          <CollectionHeaderScheduled
            collection={collection}
            onArtistPress={(id) =>
              router.push({
                pathname: "/user/[user_id]",
                params: { user_id: id },
              })
            }
            onBackPress={handleBack}
          />
        ) : (
          <CollectionHeader collection={collection} onBackPress={handleBack} />
        )}

        <View style={styles.tracksHeader}>
          {/* Left: add / check button + more-vertical */}
          <View style={styles.leftHeader}>
            <TouchableOpacity
              style={[styles.addBtn, isInLibrary && styles.addBtnActive]}
              onPress={() => {
                if (!isInLibrary) {
                  setIsInLibrary(true);
                  setShowToast(true);
                  setToastMessage("Colección agregada a tu biblioteca");
                } else {
                  setIsInLibrary(false);
                  setShowToast(true);
                  setToastMessage("Colección eliminada de tu biblioteca");
                }
              }}
              accessibilityRole="button"
            >
              <Feather
                name={isInLibrary ? "check" : "plus"}
                size={18}
                color={isInLibrary ? "#fff" : COLORS.textPrimary}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.moreBtn}
              onPress={() => {
                // abrir menu de opciones (placeholder)
                console.log("More pressed for collection", collection_id);
              }}
              accessibilityRole="button"
            >
              <Feather
                name="more-vertical"
                size={18}
                color={COLORS.textSecondary}
              />
            </TouchableOpacity>
          </View>

          {/* Right: si es lanzamiento programado mostrar pre-guardar, si no mantener shuffle+play */}
          {isScheduled ? (
            <View style={styles.headerButtons}>
              <TouchableOpacity
                onPress={() => {
                  // toggle pre-save state (placeholder: aquí llamar a servicio)
                  if (!isPresaved) {
                    setIsPresaved(true);
                    setShowToast(true);
                    setToastMessage("Pre-guardado para lanzamiento");
                  } else {
                    setIsPresaved(false);
                    setShowToast(true);
                    setToastMessage("Pre-guardado removido");
                  }
                }}
                style={
                  isPresaved
                    ? styles.presaveBtnOutline
                    : styles.presaveBtnFilled
                }
                accessibilityRole="button"
              >
                <AppText
                  weight="medium"
                  style={
                    isPresaved
                      ? styles.presaveBtnTextOutline
                      : styles.presaveBtnTextFilled
                  }
                >
                  {isPresaved ? "Eliminar ×" : "Preguardar +"}
                </AppText>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.headerButtons}>
              <TouchableOpacity
                onPress={handleShuffleToggle}
                style={styles.shuffleBtn}
              >
                <Feather
                  name="shuffle"
                  size={18}
                  color={
                    isShuffleActive ? COLORS.secondary : COLORS.textSecondary
                  }
                />
              </TouchableOpacity>

              <TouchableOpacity onPress={handlePlayAll} style={styles.playBtn}>
                <Feather name="play" size={18} color="#fff" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
  }, [
    collection,
    isScheduled,
    isInLibrary,
    isPresaved,
    isShuffleActive,
    collection_id,
    router,
  ]);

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

  return (
    <View style={styles.container}>
      <FlatList
        data={songs}
        keyExtractor={(t) => t.id}
        renderItem={({ item, index }) => (
          <TrackItem
            song={item}
            index={index}
            collectionState={(collection.state ?? "").toLowerCase()}
            onPress={() => handleTrackPress(item, index)}
          />
        )}
        ListEmptyComponent={
          loadingSongs ? (
            <ActivityIndicator size="small" color={COLORS.secondary} />
          ) : (
            <View style={styles.empty}>
              <AppText>No hay canciones</AppText>
            </View>
          )
        }
        ListHeaderComponent={renderHeader}
        contentContainerStyle={{ paddingBottom: 40 }}
      />
      <View style={{ height: 40 }}></View>

      <SimpleToast message={toastMessage} visible={showToast} bottom={85} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.background,
  },
  tracksHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 18,
    color: COLORS.textPrimary,
  },
  headerButtons: { flexDirection: "row", alignItems: "center" },
  shuffleBtn: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  playBtn: {
    width: 50,
    height: 50,
    borderRadius: 28,
    backgroundColor: COLORS.secondary,
    justifyContent: "center",
    alignItems: "center",
  },
  empty: { paddingVertical: 20, alignItems: "center" },
  leftHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  addBtn: {
    width: 30,
    height: 30,
    borderRadius: 40,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 4,
  },
  addBtnActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  presaveBtnFilled: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  presaveBtnTextFilled: {
    color: "#fff",
    fontSize: 14,
  },
  presaveBtnOutline: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#6361614b",
    borderWidth: 1,
    borderColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  presaveBtnTextOutline: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  moreBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
});
