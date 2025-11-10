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
  Alert,
} from "react-native";
import HeaderAlt from "@/components/tabs/HeaderAlt";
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
import { orchestratorService } from "../../../services/orchestratorService";


export default function Schedule() {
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
        const res = await catalogService.listCollectionsByArtist(user.id);
        const items = res && res.items ? res.items : [];
        const accept = ["Borrador", "draft"];
        const filtered = items.filter((a: any) => accept.includes(a.state));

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

  // Paso 2: Fecha de publicación (solo futura)
  const [scheduleDate, setScheduleDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [compactPickerVisible, setCompactPickerVisible] = useState(false);
  const [day, setDay] = useState("01");
  const [month, setMonth] = useState("ene.");
  const [year, setYear] = useState(new Date().getFullYear().toString());

  // Modal éxito
  const [successModal, setSuccessModal] = useState(false);
  const [scheduling, setScheduling] = useState(false);

  const selectedAlbum = albums.find((a: any) => a.id === selectedAlbumId);

  // Validaciones por paso
  const canContinue = () => {
    if (step === 1) return !!selectedAlbum;
    if (step === 2) {
      if (!selectedAlbum || !scheduleDate) return false;
      const songsArr = Array.isArray(selectedAlbum.songs) ? selectedAlbum.songs : [];
      const hasSongs = songsArr.length > 0;
      return hasSongs && scheduleDate > new Date();
    }
    return true;
  };

  // Programar colección: primero setea la fecha en el catálogo, luego programa la publicación
  const handleSchedule = async () => {
    if (!selectedAlbumId) return;
    if (!scheduleDate || scheduleDate <= new Date()) return Alert.alert("Fecha inválida", "Seleccioná una fecha futura para programar.");
    setScheduling(true);
    try {
      // 1. Primero setear la fecha en el catálogo
      await catalogService.scheduleCollection(selectedAlbumId, scheduleDate.toISOString());
      
      // 2. Luego programar la publicación para que se ejecute en la fecha programada
      await orchestratorService.scheduleCollectionPublication(selectedAlbumId, scheduleDate);
      
      setSuccessModal(true);
    } catch (err: any) {
      console.error("Error scheduling collection", err);
      Alert.alert("Error al programar", err?.message || String(err));
    } finally {
      setScheduling(false);
    }
  };

  // UI de cada paso
  function renderStep() {
    switch (step) {
      case 1:
      return (
          <View style={styles.card}>
            <AppText weight="bold" style={styles.stepTitle}>
              Seleccioná el álbum a programar
            </AppText>
            <AppText style={{ color: "#aaa", marginBottom: 12 }}>
              Solo se muestran álbumes en borrador con canciones.
            </AppText>
            {loadingAlbums ? (
              <ActivityIndicator color={COLORS.primary} />
            ) : albums.length === 0 ? (
              <AppText style={{ color: "#aaa", marginTop: 8 }}>
                No hay álbumes para programar.
              </AppText>
            ) : (
                <FlatList
                data={albums}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ gap: 18, paddingVertical: 8, paddingHorizontal: 2 }}
                style={{ marginBottom: 8 }}
                renderItem={({ item }) => (
                  <CollectionCard
                    cover={item.cover ?? null}
                    title={item.title}
                    artists={item.artists ?? []}
                    songs={item.songs ?? []}
                    genre={item.genre}
                    type={item.type}
                    selected={selectedAlbumId === item.id}
                    onPress={() => setSelectedAlbumId(item.id)}
                  />
                )}
              />
            )}
          </View>
        );
      case 2:
        return (
          <View style={styles.card}>
            <AppText weight="bold" style={styles.stepTitle}>
              ¿Cuándo querés programar el álbum?
            </AppText>
            <TouchableOpacity
              style={styles.dateBtn}
              onPress={() => setCompactPickerVisible(true)}
            >
              <Feather name="calendar" size={18} color={COLORS.secondary} />
              <AppText style={{ color: "#fff", marginLeft: 10, fontSize: 16 }}>
                {scheduleDate
                  ? `${scheduleDate.toLocaleDateString()} ${scheduleDate.toLocaleTimeString(
                      [],
                      { hour: "2-digit", minute: "2-digit" }
                    )}`
                  : "Elegir fecha y hora"}
              </AppText>
            </TouchableOpacity>
            <CompactDateTimePicker
              visible={compactPickerVisible}
              initial={scheduleDate ?? undefined}
              onClose={() => setCompactPickerVisible(false)}
              onConfirm={(d) => { setScheduleDate(d); setCompactPickerVisible(false); }}
            />
            {selectedAlbum && (
              <View style={{ marginTop: 32, marginBottom: 10, maxHeight: 180 }}>
                <AppText
                  weight="bold"
                  style={{ color: "#fff", fontSize: 16, marginBottom: 8 }}
                >
                  Canciones del álbum
                </AppText>
                <ScrollView style={{ maxHeight: 140 }}>
                  {(() => {
                    const songsArr = Array.isArray(selectedAlbum.songs) ? selectedAlbum.songs : [];
                    if (songsArr.length === 0) return <AppText style={{ color: "#aaa" }}>Esta colección no tiene canciones todavía.</AppText>;
                    return songsArr.map((song: any) => (
                      <View key={song.id} style={styles.songRow}>
                        <Feather
                          name="music"
                          size={18}
                          color={COLORS.secondary}
                        />
                        <AppText style={{ color: "#fff", marginLeft: 10 }}>
                          {song.title}
                        </AppText>
                      </View>
                    ));
                  })()}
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
    <View style={styles.container}>
      <HeaderAlt title="Programar colección" transparent />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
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
              <AppText weight="bold" style={{ color: "#fff" }}>
                Siguiente
              </AppText>
            </TouchableOpacity>
          )}
          {step === 2 && (
            <TouchableOpacity
              style={[styles.primaryBtn, { opacity: canContinue() && !scheduling ? 1 : 0.5 }]}
              onPress={handleSchedule}
              disabled={!canContinue() || scheduling}
            >
              {scheduling ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <AppText weight="bold" style={{ color: "#fff" }}>
                  Programar álbum
                </AppText>
              )}
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
      <ConfirmModal
        visible={successModal}
        icon={
          <Feather
            name="check-circle"
            size={54}
            color={COLORS.primary ?? "#1DB954"}
          />
        }
        title="¡Álbum programado!"
        message="Tu álbum fue programado con éxito."
        buttonText="OK"
        onClose={() => {
          setSuccessModal(false);
          router.push("/(tabs)/create");
        }}
      />
    </View>
  );
}

const CARD_HEIGHT = 320;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingTop: 8,
  },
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
  stepTitle: {
    fontSize: 20,
    color: "#fff",
    marginBottom: 16,
    marginTop: 8,
    fontWeight: "bold",
  },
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
