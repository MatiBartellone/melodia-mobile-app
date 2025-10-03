import React, { useState } from "react";
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Platform,
  FlatList,
} from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import DateTimePicker from "@react-native-community/datetimepicker";
import ConfirmModal from "@/components/create/ConfirmModal";
import CollectionCard from "@/components/create/CollectionCard";

// Simulación de álbumes del usuario (en real, fetch desde API)
const mockAlbums = [
  {
    id: "1",
    title: "Mi nuevo EP",
    cover: null,
    state: "draft",
    artists: [{ id: "1", name: "Pink Floyd" }],
    songs: [
      { id: "1", title: "Tema 1" },
      { id: "2", title: "Tema 2" },
    ],
    genre: "Rock",
  },
  {
    id: "3",
    title: "Otro álbum",
    cover: null,
    state: "draft",
    artists: [{ id: "3", name: "Roger Waters" }],
    songs: [
      { id: "3", title: "Canción A" },
      { id: "4", title: "Canción B" },
      { id: "5", title: "Canción C" },
      { id: "6", title: "Canción D" },
      { id: "7", title: "Canción E" },
      { id: "8", title: "Canción F" },
    ],
    genre: "Indie",
  },
];

export default function Publish() {
  const router = useRouter();
  const [step, setStep] = useState(1);

  // Paso 1: Selección de álbum
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(mockAlbums[0]?.id ?? null);

  // Paso 2: Fecha de publicación
  const [publishNow, setPublishNow] = useState(true);
  const [publishDate, setPublishDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Modal éxito
  const [successModal, setSuccessModal] = useState(false);

  const albums = mockAlbums.filter(a => a.state === "draft" && a.songs.length > 0);
  const selectedAlbum = albums.find(a => a.id === selectedAlbumId);

  // Validaciones por paso
  const canContinue = () => {
    if (step === 1) return !!selectedAlbum;
    if (step === 2) return !!selectedAlbum && (publishNow || publishDate);
    return true;
  };

  // Simulación de publicación
  const handlePublish = async () => {
    setSuccessModal(true);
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
            {albums.length === 0 ? (
              <AppText style={{ color: "#aaa", marginTop: 8 }}>
                No hay álbumes para publicar.
              </AppText>
            ) : (
              <FlatList
                data={albums}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={item => item.id}
                contentContainerStyle={{ gap: 18, paddingVertical: 8, paddingHorizontal: 2 }}
                style={{ marginBottom: 8 }}
                renderItem={({ item }) => {
                  const isSelected = selectedAlbumId === item.id;
                  const maxSongsToShow = 4;
                  return (
                    <CollectionCard
                    cover={item.cover}
                    title={item.title}
                    artists={item.artists}
                    songs={item.songs}
                    genre={item.genre}
                    selected={isSelected}
                    onPress={() => setSelectedAlbumId(item.id)}
                    >                 
                    </CollectionCard>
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
            <View style={styles.optionsRow}>
              <TouchableOpacity
                style={[
                  styles.optionBtn,
                  publishNow && styles.optionBtnActive,
                ]}
                onPress={() => setPublishNow(true)}
              >
                <Feather name="zap" size={18} color={publishNow ? "#fff" : "#aaa"} />
                <AppText weight="bold" style={{ color: publishNow ? "#fff" : "#aaa", marginLeft: 10 }}>
                  Publicar ahora
                </AppText>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionBtn,
                  !publishNow && styles.optionBtnActive,
                ]}
                onPress={() => setPublishNow(false)}
              >
                <Feather name="calendar" size={18} color={!publishNow ? "#fff" : "#aaa"} />
                <AppText weight="bold" style={{ color: !publishNow ? "#fff" : "#aaa", marginLeft: 10 }}>
                  Elegir fecha pasada
                </AppText>
              </TouchableOpacity>
            </View>
            {!publishNow && (
              <TouchableOpacity
                style={styles.dateBtn}
                onPress={() => setShowDatePicker(true)}
              >
                <Feather name="calendar" size={18} color={COLORS.secondary} />
                <AppText style={{ color: "#fff", marginLeft: 10, fontSize: 16 }}>
                  {publishDate.toLocaleDateString()} {publishDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </AppText>
              </TouchableOpacity>
            )}
            {showDatePicker && (
              <DateTimePicker
                value={publishDate}
                mode="datetime"
                display={Platform.OS === "ios" ? "inline" : "default"}
                onChange={(_event, date) => {
                  setShowDatePicker(false);
                  if (date) {
                    setPublishDate(date);
                  }
                }}
                maximumDate={new Date()}
              />
            )}
            {selectedAlbum && (
              <View style={{ marginTop: 32, marginBottom: 10, maxHeight: 180 }}>
                <AppText weight="bold" style={{ color: "#fff", fontSize: 16, marginBottom: 8 }}>
                  Canciones del álbum
                </AppText>
                <ScrollView style={{ maxHeight: 140 }}>
                  {selectedAlbum.songs.map(song => (
                    <View key={song.id} style={styles.songRow}>
                      <Feather name="music" size={18} color={COLORS.secondary} />
                      <AppText style={{ color: "#fff", marginLeft: 10 }}>{song.title}</AppText>
                    </View>
                  ))}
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
              style={[styles.primaryBtn, { opacity: canContinue() ? 1 : 0.5 }]}
              onPress={handlePublish}
              disabled={!canContinue()}
            >
              <AppText weight="bold" style={{ color: "#fff" }}>Publicar álbum</AppText>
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