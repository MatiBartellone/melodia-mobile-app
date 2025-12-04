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
  Modal,
  Dimensions,
} from "react-native";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import DateTimePicker from "@react-native-community/datetimepicker";
import BirthDatePicker from "@/components/BirthDatePicker";
import ConfirmModal from "@/components/create/ConfirmModal";
import CollectionCard from "@/components/create/CollectionCard";
import { useUser } from "@/context/user-context";
import catalogService from "@/services/catalogService";
import { MotiView } from "moti";
import { LinearGradient } from "expo-linear-gradient";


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

  // Paso 2: Fecha de publicación — allow "publish now" or select a past release date
  const [publishNow, setPublishNow] = useState(true);
  const [publishDate, setPublishDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  // BirthDatePicker state: day, month, year strings
  const [bdDay, setBdDay] = useState<string>(String(new Date().getDate()).padStart(2, "0"));
  const [bdMonth, setBdMonth] = useState<string>(() => {
    const m = new Date().getMonth();
    const months = [
      "ene.",
      "feb.",
      "mar.",
      "abr.",
      "may.",
      "jun.",
      "jul.",
      "ago.",
      "sep.",
      "oct.",
      "nov.",
      "dic.",
    ];
    return months[m];
  });
  const [bdYear, setBdYear] = useState<string>(String(new Date().getFullYear()));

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
      // Allow when publishing now OR when a valid (past) date is selected
      const isValidPastDate = !!publishDate && publishDate.getTime() <= new Date().getTime();
      return hasSongs && (publishNow || isValidPastDate);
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
          <MotiView
            from={{ opacity: 0, translateX: -20 }}
            animate={{ opacity: 1, translateX: 0 }}
            transition={{ type: "timing", duration: 300 }}
            style={{ paddingHorizontal: 20 }}
          >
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
          </MotiView>
        );
      case 2:
        return (
          <MotiView
            from={{ opacity: 0, translateX: -20 }}
            animate={{ opacity: 1, translateX: 0 }}
            transition={{ type: "timing", duration: 300 }}
            style={{ paddingHorizontal: 20 }}
          >
            <AppText weight="bold" style={styles.stepTitle}>
              ¿Cuándo querés publicar el álbum?
            </AppText>
            <View style={{ marginBottom: 12 }}>
            <AppText style={{ color: "#aaa", marginBottom: 24 }}>
              Elegí si querés publicar ahora o asignar una fecha de lanzamiento pasada.
            </AppText>
              <View style={{ flexDirection: "column", gap: 12, marginTop: 12 }}>
                <TouchableOpacity
                  style={[styles.optionBtnFull, publishNow ? styles.optionBtnActive : null]}
                  onPress={() => { setPublishNow(true); }}
                >
                  <Feather name="zap" size={18} color={publishNow ? "#fff" : COLORS.secondary} />
                  <AppText weight="bold" style={{ color: publishNow ? "#fff" : "#fff", marginLeft: 10 }}>Publicar ahora</AppText>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.optionBtnFull, !publishNow ? styles.optionBtnActive : null]}
                  onPress={() => { setPublishNow(false); setShowDatePicker(true); }}
                >
                  <Feather name="calendar" size={18} color={!publishNow ? "#fff" : COLORS.secondary} />
                  <AppText weight="bold" style={{ color: !publishNow ? "#fff" : "#fff", marginLeft: 10 }}>Seleccionar fecha pasada</AppText>
                </TouchableOpacity>
              </View>

              {!publishNow && (
                <TouchableOpacity
                  style={styles.dateBtn}
                  onPress={() => {
                    // initialize BD picker from publishDate
                    const d = publishDate || new Date();
                    setBdDay(String(d.getDate()).padStart(2, "0"));
                    const monthsArr = [
                      "ene.","feb.","mar.","abr.","may.","jun.","jul.","ago.","sep.","oct.","nov.","dic."];
                    setBdMonth(monthsArr[d.getMonth()]);
                    setBdYear(String(d.getFullYear()));
                    setShowDatePicker(true);
                  }}
                >
                  <Feather name="calendar" size={18} color={COLORS.secondary} />
                  <AppText style={{ color: "#fff", marginLeft: 10 }}>{publishDate ? publishDate.toLocaleDateString() : "Elegir fecha"}</AppText>
                </TouchableOpacity>
              )}

              {showDatePicker && (
                <Modal visible={showDatePicker} animationType="fade" transparent>
                  <View style={modalStyles.bg}>
                    <View style={[modalStyles.card, { width: Math.min(340, Math.round(Dimensions.get('window').width * 0.9)) }]}>
                      <AppText weight="bold" style={{ fontSize: 16, color: "#fff" }}>Elegí día, mes y año</AppText>
                      <View style={{ width: '100%', marginTop: 12 }}>
                        <BirthDatePicker
                          day={bdDay}
                          setDay={setBdDay}
                          month={bdMonth}
                          setMonth={setBdMonth}
                          year={bdYear}
                          setYear={setBdYear}
                        />
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, width: '100%' }}>
                        <TouchableOpacity onPress={() => setShowDatePicker(false)} style={modalStyles.btnSecondary}>
                          <AppText style={{ color: '#ccc' }}>Cancelar</AppText>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => {
                          // build date from bdDay/bdMonth/bdYear
                          const monthsArr = [
                            'ene.','feb.','mar.','abr.','may.','jun.','jul.','ago.','sep.','oct.','nov.','dic.'
                          ];
                          const monthIdx = monthsArr.indexOf(bdMonth);
                          const chosen = new Date(parseInt(bdYear,10), monthIdx >=0 ? monthIdx : 0, parseInt(bdDay,10));
                          // ensure chosen is not in the future
                          const now = new Date();
                          if (chosen.getTime() > now.getTime()) {
                            // clamp to today
                            chosen.setFullYear(now.getFullYear(), now.getMonth(), now.getDate());
                          }
                          setPublishDate(chosen);
                          setPublishNow(false);
                          setShowDatePicker(false);
                        }} style={modalStyles.btnPrimary}>
                          <AppText weight="bold" style={{ color: '#fff' }}>Aceptar</AppText>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </Modal>
              )}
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
          </MotiView>
        );
      default:
        return null;
    }
  }

  return (
    <View style={styles.container}>
      <HeaderAlt title="Publicar colección" transparent />
      <ScrollView style={styles.scroll} contentContainerStyle={{ paddingBottom: 32 }}>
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
  optionBtnFull: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1A1A1A",
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 24,
    width: "100%",
    justifyContent: "flex-start",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  optionBtnActive: {
    backgroundColor: "rgba(29,185,84,0.08)",
    borderColor: COLORS.primary ?? "#1DB954",
    shadowColor: COLORS.primary ?? "#1DB954",
    shadowOpacity: 0.2,
    shadowRadius: 15,
  },
  dateBtn: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 24,
    backgroundColor: "#1A1A1A",
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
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
  dateCard: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    marginTop: 24,
  },
  dateCardActive: {
    borderColor: COLORS.primary ?? "#1DB954",
    backgroundColor: "rgba(29,185,84,0.05)",
  },
});

const modalStyles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", alignItems: "center" },
  card: { backgroundColor: "#121212", padding: 12, borderRadius: 12, width: 360, alignItems: "center", borderWidth: 1, borderColor: COLORS.primary },
  btnPrimary: { backgroundColor: COLORS?.primary, paddingVertical: 8, paddingHorizontal: 18, borderRadius: 8 },
  btnSecondary: { paddingVertical: 8, paddingHorizontal: 18, borderRadius: 8 },
});