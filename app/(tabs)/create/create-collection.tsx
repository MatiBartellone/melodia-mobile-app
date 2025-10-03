import React, { useState, useEffect } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import AppText from "@/components/AppText";
import * as ImagePicker from "expo-image-picker";
import { COLORS } from "@/constants/colors";
import { useRouter } from "expo-router";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import { useUser } from "@/context/user-context";
import ConfirmModal from "@/components/create/ConfirmModal";
import catalogService from "@/services/catalogService";

// Simulador de búsqueda de artistas colaboradores
const searchArtists = async (query: string) => {
  if (!query) return [];
  return [
    { id: "1", name: "Pink Floyd" },
    { id: "2", name: "David Gilmour" },
    { id: "3", name: "Roger Waters" },
  ].filter((a) => a.name.toLowerCase().includes(query.toLowerCase()));
};

export default function CreateCollection() {
  const { user } = useUser();
  const [step, setStep] = useState(1);

  // Paso 1
  const [title, setTitle] = useState("");
  const [type, setType] = useState("album");
  const [cover, setCover] = useState<any>(null);

  // Paso 2
  const [collabSearch, setCollabSearch] = useState("");
  const [collabResults, setCollabResults] = useState<
    { id: string; name: string }[]
  >([]);
  const [artists, setArtists] = useState<{ id: string; name: string }[]>([]);

  // Paso 3
  const [genres, setGenres] = useState<string[]>([]);
  const [regions, setRegions] = useState<string[]>([]);
  const [availableGenres, setAvailableGenres] = useState<string[]>([]);
  const [availableRegions, setAvailableRegions] = useState<string[]>([]);

  // Paso 4
  const [state, setState] = useState<string>("Borrador");

  // Modal de éxito
  const [successModal, setSuccessModal] = useState(false);

  // Loading / submission
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  // Cargar géneros y regiones del backend
  const [optionsLoading, setOptionsLoading] = useState(true);
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [genresRes, regionsRes] = await Promise.all([
          catalogService.availableGenres(),
          catalogService.availableRegions(),
        ]);
        if (!active) return;
        const parseList = (v: any): string[] => {
          if (!v) return [];
          if (Array.isArray(v))
            return v.map((it: any) =>
              typeof it === "string"
                ? it
                : it.code ?? it.name ?? JSON.stringify(it)
            );
          return [];
        };
        setAvailableGenres(parseList(genresRes));
        setAvailableRegions(parseList(regionsRes));
      } catch (err) {
        console.error("No se pudieron cargar genres/regions", err);
        setAvailableGenres([]);
        setAvailableRegions([]);
      } finally {
        if (active) setOptionsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // El artista principal siempre es el usuario logueado
  useEffect(() => {
    setArtists([{ id: user.id, name: user.fullName }]);
  }, [user]);

  // Buscar colaboradores
  useEffect(() => {
    let active = true;
    if (collabSearch.length > 1) {
      searchArtists(collabSearch).then((res) => {
        if (active) setCollabResults(res.filter((a) => a.id !== user.id));
      });
    } else {
      setCollabResults([]);
    }
    return () => {
      active = false;
    };
  }, [collabSearch, user.id]);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      quality: 0.8,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!res.canceled) setCover(res.assets[0]);
  };

  // Validaciones simples por paso
  const canContinue = () => {
    if (step === 1) return !!title && !!type;
    if (step === 2) return artists.length > 0;
    if (step === 3) return genres.length > 0 && regions.length > 0;
    return true;
  };

  // Helpers para mostrar resumen limitado
  const renderLimitedList = (arr: string[]) => {
    if (arr.length <= 3) return arr.join(", ");
    return arr.slice(0, 2).join(", ") + `, ...`;
  };

  // Creación real
  const handleCreate = async () => {
    // Validación extra por si
    if (!title) return Alert.alert("Error", "El título es requerido");
    if (!type) return Alert.alert("Error", "El tipo es requerido");
    if (genres.length === 0 || regions.length === 0)
      return Alert.alert("Error", "Seleccioná al menos un género y una región");

    setLoading(true);
    try {
      const payload = {
        title,
        type,
        artists_ids: artists.map((a) => a.id),
        artists_names: artists.map((a) => a.name),
        regions,
        genres,
        state,
      };

      const res = await catalogService.createCollection(payload);
      // res debería tener { id }
      console.log("Collection created:", res);
      setSuccessModal(true);
    } catch (err: any) {
      console.error("Error creando colección", err);
      const msg = err?.message
        ? String(err.message)
        : "Error al crear la colección";
      Alert.alert("Error", msg);
    } finally {
      setLoading(false);
    }
  };

  // UI de cada paso
  function renderStep() {
    switch (step) {
      case 1:
        return (
          <View style={styles.card}>
            <AppText weight="bold" style={styles.stepTitle}>
              Datos básicos
            </AppText>
            <TouchableOpacity
              onPress={pickImage}
              style={styles.coverPicker}
              activeOpacity={0.8}
            >
              {cover ? (
                <Image source={{ uri: cover.uri }} style={styles.coverImage} />
              ) : (
                <View style={{ alignItems: "center" }}>
                  <Feather name="image" size={48} color="#888" />
                  <AppText
                    style={{ color: "rgba(255,255,255,0.6)", marginTop: 8 }}
                  >
                    Seleccionar portada
                  </AppText>
                </View>
              )}
            </TouchableOpacity>
            <TextInput
              placeholder="Título"
              placeholderTextColor="rgba(255,255,255,0.5)"
              style={styles.input}
              value={title}
              onChangeText={setTitle}
            />
            <View style={styles.typeRow}>
              {[
                { label: "Álbum", value: "album", icon: "album" },
                { label: "Single", value: "single", icon: "music-note" },
                {
                  label: "Compilado",
                  value: "compilation",
                  icon: "library-music",
                },
              ].map((t) => (
                <TouchableOpacity
                  key={t.value}
                  style={[
                    styles.typeBtn,
                    type === t.value && styles.typeBtnActive,
                    t.value === "compilation" && {
                      minWidth: 110,
                      maxWidth: 120,
                      paddingHorizontal: 10,
                    },
                  ]}
                  onPress={() => setType(t.value)}
                >
                  <MaterialIcons
                    name={t.icon as any}
                    size={20}
                    color={type === t.value ? "#fff" : "#aaa"}
                  />
                  <AppText
                    style={{
                      color: type === t.value ? "#fff" : "#aaa",
                      marginLeft: 6,
                      fontSize: 15,
                    }}
                  >
                    {t.label}
                  </AppText>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );
      case 2:
        return (
          <View style={styles.card}>
            <AppText weight="bold" style={styles.stepTitle}>
              Artistas
            </AppText>
            <AppText style={{ color: "#aaa", marginBottom: 8 }}>
              El primer artista sos vos. Agregá colaboradores si corresponde.
            </AppText>
            <View style={styles.artistTagMain}>
              <Feather name="user" size={18} color="#fff" />
              <AppText style={{ color: "#fff", marginLeft: 6 }}>
                {user.fullName}
              </AppText>
              <AppText
                style={{
                  color: "#fff",
                  marginLeft: 8,
                  fontSize: 12,
                  opacity: 0.7,
                }}
              >
                (Principal)
              </AppText>
            </View>
            <TextInput
              placeholder="Buscar colaborador"
              placeholderTextColor="rgba(255,255,255,0.5)"
              style={[styles.input, { marginTop: 18 }]}
              value={collabSearch}
              onChangeText={setCollabSearch}
            />
            {collabResults.length > 0 && (
              <View style={styles.collabResults}>
                {collabResults.map((a, i) => (
                  <TouchableOpacity
                    key={`collab-${a.id ?? i}`}
                    style={styles.collabResultItem}
                    onPress={() => {
                      if (!artists.some((ar) => ar.id === a.id)) {
                        setArtists([...artists, a]);
                        setCollabSearch("");
                        setCollabResults([]);
                      }
                    }}
                  >
                    <Feather
                      name="user-plus"
                      size={16}
                      color={COLORS.primary ?? "#1DB954"}
                    />
                    <AppText style={{ color: "#fff", marginLeft: 8 }}>
                      {a.name}
                    </AppText>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            <View
              style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 12 }}
            >
              {artists.slice(1).map((a, i) => (
                <View key={`artist-${a.id ?? i}`} style={styles.artistTag}>
                  <AppText style={{ color: "#fff" }}>{a.name}</AppText>
                  <TouchableOpacity
                    onPress={() =>
                      setArtists(artists.filter((ar) => ar.id !== a.id))
                    }
                  >
                    <AppText style={{ color: "#fff", marginLeft: 6 }}>
                      ×
                    </AppText>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </View>
        );
      case 3:
        return (
          <View style={styles.card}>
            <AppText weight="bold" style={styles.stepTitleLabel}>
              Géneros
            </AppText>
            <View style={styles.chipRow}>
              {availableGenres.map((g, i) => (
                <TouchableOpacity
                  key={`genre-${String(g) ?? i}`}
                  style={[styles.chip, genres.includes(g) && styles.chipActive]}
                  onPress={() =>
                    setGenres(
                      genres.includes(g)
                        ? genres.filter((x) => x !== g)
                        : [...genres, g]
                    )
                  }
                >
                  <AppText
                    style={{
                      color: genres.includes(g) ? "#fff" : "#aaa",
                      fontWeight: "bold",
                      fontSize: 16,
                    }}
                  >
                    {g}
                  </AppText>
                </TouchableOpacity>
              ))}
            </View>
            <AppText
              weight="bold"
              style={[styles.stepTitleLabel, { marginTop: 18 }]}
            >
              Regiones
            </AppText>
            <View style={styles.chipRow}>
              {availableRegions.map((r, i) => (
                <TouchableOpacity
                  key={`region-${String(r) ?? i}`}
                  style={[
                    styles.chip,
                    regions.includes(r) && styles.chipActive,
                  ]}
                  onPress={() =>
                    setRegions(
                      regions.includes(r)
                        ? regions.filter((x) => x !== r)
                        : [...regions, r]
                    )
                  }
                >
                  <AppText
                    style={{
                      color: regions.includes(r) ? "#fff" : "#aaa",
                      fontWeight: "bold",
                      fontSize: 16,
                    }}
                  >
                    {r}
                  </AppText>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );
      case 4:
        return (
          <View style={[styles.card, styles.confirmCard]}>
            <AppText
              weight="bold"
              style={[styles.stepTitle, { fontSize: 22, marginBottom: 24 }]}
            >
              <Feather
                name="check-circle"
                size={22}
                color={COLORS.primary ?? "#1DB954"}
              />{" "}
              Confirmá tu colección
            </AppText>
            <View style={styles.summaryRow}>
              <Feather
                name="disc"
                size={20}
                color={COLORS.primary ?? "#1DB954"}
              />
              <AppText style={styles.summaryLabel}>Título:</AppText>
              <AppText weight="bold" style={styles.summaryValue}>
                {title}
              </AppText>
            </View>
            <View style={styles.summaryRow}>
              <MaterialIcons
                name="album"
                size={20}
                color={COLORS.primary ?? "#1DB954"}
              />
              <AppText style={styles.summaryLabel}>Tipo:</AppText>
              <AppText weight="bold" style={styles.summaryValue}>
                {type}
              </AppText>
            </View>
            <View style={styles.summaryRow}>
              <Feather
                name="users"
                size={20}
                color={COLORS.primary ?? "#1DB954"}
              />
              <AppText style={styles.summaryLabel}>Artistas:</AppText>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {artists.map((a, i) => (
                  <AppText
                    key={`summary-artist-${a.id ?? i}`}
                    weight="bold"
                    style={[
                      styles.summaryValue,
                      {
                        backgroundColor: "rgba(29,185,84,0.12)",
                        borderRadius: 8,
                        paddingHorizontal: 8,
                        marginRight: 4,
                      },
                    ]}
                  >
                    {a.name}
                  </AppText>
                ))}
              </View>
            </View>
            <View style={styles.summaryRow}>
              <Feather
                name="music"
                size={20}
                color={COLORS.primary ?? "#1DB954"}
              />
              <AppText style={styles.summaryLabel}>Géneros:</AppText>
              <AppText weight="bold" style={styles.summaryValue}>
                {renderLimitedList(genres)}
              </AppText>
            </View>
            <View style={styles.summaryRow}>
              <Feather
                name="globe"
                size={20}
                color={COLORS.primary ?? "#1DB954"}
              />
              <AppText style={styles.summaryLabel}>Regiones:</AppText>
              <AppText weight="bold" style={styles.summaryValue}>
                {renderLimitedList(regions)}
              </AppText>
            </View>
            <View style={styles.summaryRow}>
              <Feather
                name="flag"
                size={20}
                color={COLORS.primary ?? "#1DB954"}
              />
              <AppText style={styles.summaryLabel}>Estado:</AppText>
              <AppText weight="bold" style={styles.summaryValue}>
                {state}
              </AppText>
            </View>
            {cover && (
              <View style={{ alignItems: "center", marginTop: 24 }}>
                <Image
                  source={{ uri: cover.uri }}
                  style={{
                    width: 120,
                    height: 120,
                    borderRadius: 16,
                    borderWidth: 2,
                    borderColor: COLORS.primary ?? "#1DB954",
                  }}
                />
                <AppText style={{ color: "#aaa", marginTop: 8 }}>
                  Portada seleccionada
                </AppText>
              </View>
            )}
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                {
                  marginTop: 32,
                  flexDirection: "row",
                  justifyContent: "center",
                  alignItems: "center",
                },
              ]}
              onPress={handleCreate}
              activeOpacity={0.85}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator />
              ) : (
                <AppText weight="bold" style={{ color: "#fff", fontSize: 18 }}>
                  Crear colección
                </AppText>
              )}
            </TouchableOpacity>
          </View>
        );
      default:
        return null;
    }
  }

  return (
    <>
      <ScrollView
        style={{ flex: 1 }}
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
          {step < 4 && (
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
        title="¡Colección creada!"
        message="Tu colección fue creada con éxito."
        buttonText="OK"
        onClose={() => {
          setSuccessModal(false);
          router.push("/(tabs)/create");
        }}
      />
    </>
  );
}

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
  confirmCard: {
    borderWidth: 2,
    borderColor: COLORS.primary ?? "#1DB954",
    backgroundColor: "rgba(29,185,84,0.08)",
  },
  stepTitle: { fontSize: 20, color: "#fff", marginBottom: 16, marginTop: 8 },
  stepTitleLabel: {
    fontSize: 17,
    color: COLORS.primary ?? "#1DB954",
    marginBottom: 8,
    marginTop: 8,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  coverPicker: {
    marginTop: 12,
    height: 160,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.03)",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  coverImage: { width: "100%", height: "100%" },
  input: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    padding: 12,
    borderRadius: 8,
    color: "#fff",
    marginTop: 12,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  typeRow: { flexDirection: "row", gap: 8, marginTop: 12 },
  typeBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.06)",
    marginRight: 8,
    minWidth: 100,
    maxWidth: 130,
    justifyContent: "center",
  },
  typeBtnActive: {
    backgroundColor: COLORS.primary ?? "#1DB954",
  },
  artistTagMain: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary ?? "#1DB954",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginTop: 8,
    marginBottom: 4,
    alignSelf: "flex-start",
  },
  artistTag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#222",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    marginTop: 8,
    borderWidth: 1,
    borderColor: COLORS.primary ?? "#1DB954",
  },
  collabResults: {
    backgroundColor: "#181818",
    borderRadius: 10,
    marginTop: 4,
    marginBottom: 4,
    padding: 6,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  collabResultItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.04)",
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: "rgba(255,255,255,0.06)",
    marginTop: 4,
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: COLORS.primary ?? "#1DB954",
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
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
    gap: 8,
  },
  summaryLabel: {
    color: "#aaa",
    marginLeft: 8,
    minWidth: 70,
    fontSize: 15,
  },
  summaryValue: {
    color: "#fff",
    fontSize: 16,
    marginLeft: 4,
  },
  modalBg: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalCard: {
    backgroundColor: "#181f1b",
    borderRadius: 22,
    padding: 32,
    alignItems: "center",
    width: 320,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    borderWidth: 2,
    borderColor: COLORS.primary ?? "#1DB954",
  },
  modalBtn: {
    marginTop: 18,
    backgroundColor: COLORS.primary ?? "#1DB954",
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 32,
    alignItems: "center",
  },
});
