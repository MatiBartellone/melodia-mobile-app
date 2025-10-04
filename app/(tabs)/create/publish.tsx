import React, { useState, useEffect } from "react";
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Platform,
  FlatList,
  ActivityIndicator,
} from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import DateTimePicker from "@react-native-community/datetimepicker";
import BirthDatePicker from "@/components/BirthDatePicker";
import CompactDateTimePicker from "@/components/CompactDateTimePicker";
import ConfirmModal from "@/components/create/ConfirmModal";
import CollectionCard from "@/components/create/CollectionCard";
import { useUser } from "@/context/user-context";
import catalogService from "@/services/catalogService";


export default function Publish() {
  const router = useRouter();
  const { user } = useUser();
  const [step, setStep] = useState(1);

  // Paso 1: Selección de álbum
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [albums, setAlbums] = useState<any[]>([]);
  const [loadingAlbums, setLoadingAlbums] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!user.id) return;
      setLoadingAlbums(true);
      try {
        // fetch all collections for the artist and filter client-side for draft/scheduled
        const res = await catalogService.listCollectionsByArtist(user.id);
        const items = res && res.items ? res.items : [];
        const accept = ["Borrador", "Programado", "draft", "scheduled"];
        const filtered = items.filter((a: any) => accept.includes(a.state));

        // Fetch songs for each collection in parallel and attach to the collection object
        const withSongs = await Promise.all(
          filtered.map(async (col: any) => {
            try {
              const songsRes = await catalogService.listCollectionSongs(col.id);
              let songs: any[] = [];
              if (songsRes) {
                if (Array.isArray(songsRes.items)) songs = songsRes.items;
                else if (Array.isArray(songsRes)) songs = songsRes;
                else songs = [];
              }
              return { ...col, songs };
            } catch (e) {
              // on error, attach empty songs array but don't fail the whole flow
              console.warn("Failed to fetch songs for collection", col.id, e);
              return { ...col, songs: [] };
            }
          })
        );

        if (active) setAlbums(withSongs);
        if (active && withSongs.length > 0 && !selectedAlbumId) setSelectedAlbumId(withSongs[0].id);
      } catch (err) {
        console.error("Error fetching albums", err);
        if (active) setAlbums([]);
      } finally {
        if (active) setLoadingAlbums(false);
      }
    })();
    return () => { active = false };
  }, [user.id]);

  // Paso 2: Fecha de publicación — only "publish now" for this flow
  const [publishNow] = useState(true);
  const [publishDate, setPublishDate] = useState<Date>(new Date());

  // Modal éxito
  const [successModal, setSuccessModal] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const selectedAlbum = albums.find((a: any) => a.id === selectedAlbumId);

  // Validaciones por paso
  const canContinue = () => {
    if (step === 1) return !!selectedAlbum;
    if (step === 2) {
      // Require at least one song to be able to publish
      if (!selectedAlbum) return false;
      const hasSongs = Array.isArray(selectedAlbum.songs) && selectedAlbum.songs.length > 0;
      return hasSongs && publishNow;
    }
    return true;
  };

  // Publicar colección: llama al endpoint y muestra modal solo si fue exitoso
  const handlePublish = async () => {
    if (!selectedAlbumId) return;
    // If publishing now, call without date. If publishing with a date (backdate), pass ISO.
    const publishDateIso = !publishNow && publishDate ? publishDate.toISOString() : undefined;
    setPublishing(true);
    try {
      await catalogService.publishCollection(selectedAlbumId, publishDateIso ?? null);
      // Update local state: mark collection as published
      setAlbums((prev) => prev.map((c) => (c.id === selectedAlbumId ? { ...c, state: "Publicado" } : c)));
      setSuccessModal(true);
    } catch (err: any) {
      console.error("Error publishing collection", err);
      // Show user-friendly error
      const msg = err?.message || String(err);
      // Using Alert from react-native
      try { (require("react-native")).Alert.alert("Error al publicar", msg); } catch (e) { console.error(e); }
    } finally {
      setPublishing(false);
    }
  };

  // UI de cada paso
  function renderStep() {
    switch (step) {
      case 1:
        return (
          <View style={styles.card}>
            <AppText weight="bold" style={styles.stepTitle}>
              Seleccioná el álbum a publicar
            </AppText>
            <AppText style={{ color: "#aaa", marginBottom: 12 }}>
              Solo se muestran álbumes en borrador con canciones.
            </AppText>
              {loadingAlbums ? (
                <ActivityIndicator color={COLORS.primary} />
              ) : albums.length === 0 ? (
              <AppText style={{ color: "#aaa", marginTop: 8 }}>
                No hay álbumes para publicar.
              </AppText>
              ) : (
                <FlatList
                  data={albums}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={{ gap: 18, paddingVertical: 8, paddingHorizontal: 2 }}
                  style={{ marginBottom: 8 }}
                  renderItem={({ item }) => {
                    const isSelected = selectedAlbumId === item.id;
                    return (
                      <CollectionCard
                        cover={item.cover}
                        title={item.title}
                        artists={item.artists ?? []}
                        songs={item.songs ?? []}
                        genre={item.genre}
                        type={item.type}
                        selected={isSelected}
                        onPress={() => setSelectedAlbumId(item.id)}
                      />
                    );
                  }}
                />
              )}
          </View>
        );
      case 2:
        return (
          <View style={styles.card}>
            <AppText weight="bold" style={styles.stepTitle}>
              ¿Cuándo querés publicar el álbum?
            </AppText>
            <View style={{ marginBottom: 12 }}>
              <AppText style={{ color: "#aaa" }}>La acción de publicación se realizará inmediatamente al confirmar.</AppText>
              <View style={{ marginTop: 12, flexDirection: "row", alignItems: "center" }}>
                <Feather name="zap" size={18} color={COLORS.secondary} />
                <AppText weight="bold" style={{ color: "#fff", marginLeft: 10 }}>Publicar ahora</AppText>
              </View>
            </View>
            {selectedAlbum && (
              <View style={{ marginTop: 32, marginBottom: 10, maxHeight: 180 }}>
                <AppText weight="bold" style={{ color: "#fff", fontSize: 16, marginBottom: 8 }}>
                  Canciones del álbum
                </AppText>
                <ScrollView style={{ maxHeight: 140 }}>
                            {(selectedAlbum.songs || []).length > 0 ? (
                              (selectedAlbum.songs || []).map((song: any) => (
                      <View key={song.id} style={styles.songRow}>
                        <Feather name="music" size={18} color={COLORS.secondary} />
                        <AppText style={{ color: "#fff", marginLeft: 10 }}>{song.title}</AppText>
                      </View>
                    ))
                  ) : (
                    <AppText style={{ color: "#aaa" }}>Esta colección no tiene canciones todavía.</AppText>
                  )}
                </ScrollView>
              </View>
            )}
          </View>
        );
      default:
        return null;
    }
  }

  return (
    <>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 32 }}>
        {renderStep()}
        <View style={styles.navRow}>
          {step > 1 && (
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => setStep(step - 1)}
            >
              <AppText style={{ color: "#fff" }}>Atrás</AppText>
            </TouchableOpacity>
          )}
          {step < 2 && (
            <TouchableOpacity
              style={[styles.primaryBtn, { opacity: canContinue() ? 1 : 0.5 }]}
              onPress={() => canContinue() && setStep(step + 1)}
              disabled={!canContinue()}
            >
              <AppText weight="bold" style={{ color: "#fff" }}>Siguiente</AppText>
            </TouchableOpacity>
          )}
          {step === 2 && (
            <TouchableOpacity
              style={[styles.primaryBtn, { opacity: canContinue() && !publishing ? 1 : 0.5 }]}
              onPress={handlePublish}
              disabled={!canContinue() || publishing}
            >
              {publishing ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <AppText weight="bold" style={{ color: "#fff" }}>Publicar álbum</AppText>
              )}
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
      <ConfirmModal
        visible={successModal}
        icon={<Feather name="check-circle" size={54} color={COLORS.primary ?? "#1DB954"} />}
        title="¡Álbum publicado!"
        message="Tu álbum fue publicado con éxito."
        buttonText="OK"
        onClose={() => {
          setSuccessModal(false);
          router.push("/(tabs)/create");
        }}
      />
    </>
  );
}

const CARD_HEIGHT = 320;

const styles = StyleSheet.create({
  card: {
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 18,
    padding: 20,
    marginTop: 24,
    marginHorizontal: 4,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  stepTitle: { fontSize: 20, color: "#fff", marginBottom: 16, marginTop: 8, fontWeight: "bold" },
  albumCard: {
    width: 210,
    height: CARD_HEIGHT,
    backgroundColor: "#232323",
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
    marginBottom: 2,
    justifyContent: "flex-start",
    position: "relative",
  },
  albumCardActive: {
    borderColor: COLORS.primary ?? "#1DB954",
    backgroundColor: "rgba(29,185,84,0.10)",
    shadowColor: "#1DB954",
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  albumCardCover: {
    width: 80,
    height: 80,
    borderRadius: 10,
    backgroundColor: "#181818",
    alignItems: "center",
    justifyContent: "center",
  },
  songRowCard: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 2,
    marginLeft: 2,
  },
  songRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    marginLeft: 2,
  },
  optionsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    marginBottom: 8,
    marginTop: 4,
  },
  optionBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 18,
    minWidth: 140,
    justifyContent: "center",
    marginBottom: 0,
  },
  optionBtnActive: {
    backgroundColor: COLORS.primary ?? "#1DB954",
  },
  dateBtn: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 18,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignSelf: "flex-start",
  },
  navRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 32,
    gap: 12,
    marginHorizontal: 4,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary ?? "#1DB954",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    flex: 1,
    shadowColor: "#1DB954",
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  secondaryBtn: {
    backgroundColor: "rgba(255,255,255,0.08)",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    flex: 1,
  },
});