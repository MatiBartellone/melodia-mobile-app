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
import CollectionHeaderScheduled from "@/components/collections/CollectionHeaderScheduled";
import SimpleToast from "@/components/toasts/SimpleToast";
import BottomSheetModal from "@/components/modals/BottomSheetModal";
import LikeButton from "@/components/buttons/LikeButton";
import { usePlaylists } from "@/context/playlist-context";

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
  const [collection, setCollection] = useState<Collection | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingSongs, setLoadingSongs] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isShuffleActive, setIsShuffleActive] = useState(false);
  const [isInLibrary, setIsInLibrary] = useState(false);
  const [isPresaved, setIsPresaved] = useState(false);
  const { addLikedSong, removeLikedSong, isLikedSong, refreshLikedSongs } =
    usePlaylists();
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);

  const handleMorePress = (song: Song) => {
    setSelectedSong(song);
    setIsModalVisible(true);
  };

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

  const handleLikeToggle = async (song: Song) => {
    try {
      if (isLikedSong(song.id)) {
        removeLikedSong(song.id);
      } else {
        addLikedSong(song.id);
      }

      // Forzar la actualización del estado global.
      await refreshLikedSongs();
    } catch (error) {
      console.error("Error updating like status:", error);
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
            {isScheduled ? (
              // Si es programado, mostrar icono de compartir
              <TouchableOpacity
                style={{ marginRight: 15 }}
                onPress={() => {
                  console.log(
                    "Compartir lanzamiento programado",
                    collection_id
                  );
                }}
                accessibilityRole="button"
              >
                <Feather name="share-2" size={20} color={COLORS.textPrimary} />
              </TouchableOpacity>
            ) : (
              // Si no es programado, mostrar botón de agregar/check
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
            )}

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
            onPress={() => {}}
            onMore={
              (collection.state ?? "").toLowerCase() === "programado"
                ? undefined
                : () => handleMorePress(item)
            }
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
        ListHeaderComponent={
          <>
            {renderHeader}
            {isScheduled && (
              <View style={{ paddingHorizontal: 16, marginVertical: 8 }}>
                <AppText
                  weight="bold"
                  style={{ fontSize: 20, color: COLORS.textPrimary }}
                >
                  Tracklist preview
                </AppText>
              </View>
            )}
          </>
        }
        contentContainerStyle={{ paddingBottom: 40 }}
      />
      {/* <View style={{ height: 40 }}></View> */}

      <SimpleToast message={toastMessage} visible={showToast} bottom={85} />

      <BottomSheetModal
        visible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
      >
        {selectedSong && (
          <View>
            <TouchableOpacity
              style={modalStyles.modalOption}
              onPress={() => {
                /* compartir */
              }}
            >
              <Feather name="share" size={20} color={COLORS.textSecondary} />
              <AppText style={modalStyles.modalOptionText}>
                Compartir canción
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={modalStyles.modalOption}
              onPress={() => handleLikeToggle(selectedSong)}
            >
              <LikeButton
                songId={selectedSong.id}
                size={24}
                color={COLORS.textPrimary}
                onPress={() => handleLikeToggle(selectedSong)}
              />
              <AppText style={modalStyles.modalOptionText}>
                {isLikedSong(selectedSong.id)
                  ? "Eliminar de Tus me gusta"
                  : "Agregar a Tus me gusta"}
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={modalStyles.modalOption}
              onPress={() => {
                /* añadir a playlist */
              }}
            >
              <Feather name="plus" size={20} color={COLORS.textSecondary} />
              <AppText style={modalStyles.modalOptionText}>
                Añadir a playlist
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={modalStyles.modalOption}
              onPress={() => {
                /* añadir a la cola */
              }}
            >
              <Feather name="list" size={20} color={COLORS.textSecondary} />
              <AppText style={modalStyles.modalOptionText}>
                Añadir a la cola
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={modalStyles.modalOption}
              onPress={() => {
                /* ir al álbum */
              }}
            >
              <Feather name="disc" size={20} color={COLORS.textSecondary} />
              <AppText style={modalStyles.modalOptionText}>Ir al álbum</AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={modalStyles.modalOption}
              onPress={() => {
                /* ir al artista */
              }}
            >
              <Feather name="user" size={20} color={COLORS.textSecondary} />
              <AppText style={modalStyles.modalOptionText}>
                Ir al artista
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={modalStyles.modalOption}
              onPress={() => {
                /* radio de la canción */
              }}
            >
              <Feather name="radio" size={20} color={COLORS.textSecondary} />
              <AppText style={modalStyles.modalOptionText}>
                Radio de la canción
              </AppText>
            </TouchableOpacity>
          </View>
        )}
      </BottomSheetModal>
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

const modalStyles = StyleSheet.create({
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  modalCover: {
    width: 60,
    height: 60,
    borderRadius: 4,
    marginRight: 12,
  },
  modalInfo: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  modalArtist: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.surface,
    marginVertical: 16,
  },
  modalOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  modalOptionText: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginLeft: 12,
  },
});
