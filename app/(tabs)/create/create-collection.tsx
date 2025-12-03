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
import HeaderAlt from "@/components/tabs/HeaderAlt";
import AppText from "@/components/AppText";
import * as ImagePicker from "expo-image-picker";
import { COLORS } from "@/constants/colors";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from 'expo-linear-gradient';
import { MotiView } from 'moti';
import { useUser } from "@/context/user-context";
import ArtistSearch from "@/components/inputs/ArtistSearch";
import ScrollingText from "@/components/create/ScrollingText";
import ConfirmModal from "@/components/create/ConfirmModal";
import SummaryRow from "@/components/create/SummaryRow";
import SelectionSection from '@/components/create/SelectionSection';
import HierarchicalRegionSelector from '@/components/create/HierarchicalRegionSelector';
import catalogService from "@/services/catalogService";



import usersService from "@/services/usersService";

export default function CreateCollection() {
  const { user } = useUser();
  const [step, setStep] = useState(1);

  // Paso 1
  const [title, setTitle] = useState("");
  const [type, setType] = useState("album");
  const [cover, setCover] = useState<any>(null);
  const [description, setDescription] = useState("");

  // Paso 2
  const [artists, setArtists] = useState<{ id: string; username: string }[]>([]);

  // Paso 3
  const [genres, setGenres] = useState<string[]>([]);
  const [regions, setRegions] = useState<string[]>([]);
  const [availableGenres, setAvailableGenres] = useState<string[]>([]);
  const [availableRegions, setAvailableRegions] = useState<string[]>([]);

  // Paso 4
  const [state, setState] = useState<string>("Borrador");
  const [releaseDate, setReleaseDate] = useState("");

  // Modal de éxito
  const [successModal, setSuccessModal] = useState(false);

  // Loading / submission
  const [loading, setLoading] = useState(false);

  const router = useRouter();
  const params = useLocalSearchParams();

  useEffect(() => {
    if (params.initialData) {
      try {
        const data = JSON.parse(params.initialData as string);
        if (data.title) setTitle(data.title);
        if (data.type) setType(data.type.toLowerCase());
        if (data.description) setDescription(data.description);
        if (data.genres && Array.isArray(data.genres)) setGenres(data.genres);
        if (data.regions && Array.isArray(data.regions)) setRegions(data.regions);
        if (data.release_date) setReleaseDate(data.release_date);
        if (data.cover_url) setCover({ uri: data.cover_url });

        // Handle artists/collaborators resolution
        if (data.primary_artists && Array.isArray(data.primary_artists)) {
           const names = data.primary_artists as string[];
           const collaboratorsToFind = names.filter(n => n.toLowerCase() !== user.username?.toLowerCase());
           
           if (collaboratorsToFind.length > 0) {
             Promise.all(collaboratorsToFind.map(name => usersService.searchUsers(name, 1, 5)))
               .then(results => {
                 const foundArtists: { id: string; username: string }[] = [];
                 results.forEach((res: any, idx) => {
                   // usersService.searchUsers returns { users: [...] } or [...]
                   let items: any[] = [];
                   if (res && res.users && Array.isArray(res.users)) items = res.users;
                   else if (Array.isArray(res)) items = res;

                   if (items.length > 0) {
                     // Find best match (exact or first)
                     const match = items.find((item: any) => item.username?.toLowerCase() === collaboratorsToFind[idx].toLowerCase()) || items[0];
                     if (match) {
                       foundArtists.push({ id: match.id, username: match.username });
                     }
                   }
                 });
                 
                 if (foundArtists.length > 0) {
                   setArtists(prev => {
                     const newArtists = [...prev];
                     foundArtists.forEach(fa => {
                       if (!newArtists.some(existing => existing.id === fa.id)) {
                         newArtists.push(fa);
                       }
                     });
                     return newArtists;
                   });
                 }
               })
               .catch(err => console.warn("Error resolving artists", err));
           }
        }
      } catch (e) {
        console.error("Error parsing initialData", e);
      }
    }
  }, [params.initialData, user.username]);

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

  // Normalize selected genres against available genres once available
  useEffect(() => {
    if (availableGenres.length > 0 && genres.length > 0) {
      const normalized = genres.map(g => {
        const match = availableGenres.find(ag => ag.toLowerCase() === g.toLowerCase());
        return match || g;
      });
      if (JSON.stringify(normalized) !== JSON.stringify(genres)) {
        setGenres(normalized);
      }
    }
  }, [availableGenres, genres]);

  // El artista principal siempre es el usuario logueado
  useEffect(() => {
    if (user.id) {
      setArtists([{ id: user.id, username: user.username }]);
    } else {
      setArtists([]);
    }
  }, [user]);

  // collaborator search is handled by ArtistSearch component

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
    if (step === 3) return genres.length > 0; // Solo géneros
    if (step === 4) return regions.length > 0; // Solo regiones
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
        description,
        artists_ids: artists.map((a) => a.id),
        artists_names: artists.map((a) => a.username),
        regions,
        genres,
        state,
        release_date: releaseDate || undefined,
      };

      const res = await catalogService.createCollection(payload);
      // res debería tener { id }
      console.log("Collection created:", res);

      // If user picked a cover, upload it to the catalog service
      if (cover && res?.id) {
        try {
          const up = await catalogService.uploadCollectionCover(res.id, {
            uri: cover.uri,
            name: cover.fileName ?? cover.uri.split('/').pop() ?? `cover.jpg`,
            type: cover.type ?? 'image/jpeg',
          });
          console.log('Cover uploaded', up);
        } catch (err) {
          console.warn('Cover upload failed', err);
          // show a non-blocking alert but still show success for collection creation
          Alert.alert('Colección creada', 'La colección se creó, pero la carga de la portada falló. Podés intentarlo más tarde.');
        }
      }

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
          <MotiView
            from={{ opacity: 0, translateX: -20 }}
            animate={{ opacity: 1, translateX: 0 }}
            transition={{ type: "timing", duration: 300 }}
            style={{ paddingHorizontal: 20 }}
          >
            <AppText weight="bold" style={styles.stepTitle}>
              Datos de la Colección
            </AppText>
            <AppText style={{ color: "#aaa", marginBottom: 24 }}>
              Completá la información principal de tu lanzamiento.
            </AppText>

            <TouchableOpacity
              onPress={pickImage}
              style={[styles.coverUploadArea, cover && styles.coverUploadAreaActive]}
              activeOpacity={0.8}
            >
              {cover ? (
                <Image source={{ uri: cover.uri }} style={{ width: '100%', height: '100%', borderRadius: 22 }} />
              ) : (
                <View style={{ alignItems: "center" }}>
                  <Feather name="image" size={32} color="#aaa" />
                  <AppText style={{ color: "#aaa", fontSize: 12, marginTop: 8 }}>
                    Subir Portada
                  </AppText>
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.inputContainer}>
              <AppText style={styles.inputLabel}>Título</AppText>
              <TextInput
                placeholder="Ej. Dark Side of the Moon"
                placeholderTextColor="#555"
                style={styles.premiumInput}
                value={title}
                onChangeText={setTitle}
              />
            </View>

            <View style={styles.inputContainer}>
              <AppText style={styles.inputLabel}>Descripción (Opcional)</AppText>
              <TextInput
                placeholder="Breve descripción del álbum..."
                placeholderTextColor="#555"
                style={[styles.premiumInput, { height: 80, textAlignVertical: 'top' }]}
                value={description}
                onChangeText={setDescription}
                multiline
              />
            </View>

            <View>
              <AppText style={styles.inputLabel}>Tipo de Lanzamiento</AppText>
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 12, paddingBottom: 8 }}
              >
                {[
                  { label: "Álbum", value: "album", icon: "album" },
                  { label: "Single", value: "single", icon: "music-note" },
                  { label: "EP", value: "ep", icon: "play-circle" },
                  { label: "Compilado", value: "compilation", icon: "library-music" },
                ].map((t) => (
                  <TouchableOpacity
                    key={t.value}
                    style={[styles.typeCard, type === t.value && styles.typeCardActive]}
                    onPress={() => setType(t.value)}
                  >
                    <View style={[styles.typeIcon, type === t.value && styles.typeIconActive]}>
                      <MaterialIcons name={t.icon as any} size={24} color={type === t.value ? "#fff" : "#aaa"} />
                    </View>
                    <AppText weight="bold" style={{ color: type === t.value ? "#fff" : "#aaa", marginTop: 8 }}>
                      {t.label}
                    </AppText>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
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
              Artistas
            </AppText>
            <AppText style={{ color: "#aaa", marginBottom: 24 }}>
              Agregá a los artistas que participaron en este álbum.
            </AppText>

            <View style={styles.inputContainer}>
              <AppText style={styles.inputLabel}>Artista Principal</AppText>
              <View style={[styles.premiumInput, { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.08)' }]}>
                <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                  <Feather name="user" size={16} color="#fff" />
                </View>
                <AppText style={{ color: "#fff", fontWeight: 'bold', fontSize: 16 }}>
                  {user.username}
                </AppText>
                <View style={{ marginLeft: 'auto', backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}>
                  <AppText style={{ color: "#aaa", fontSize: 10 }}>TÚ</AppText>
                </View>
              </View>
            </View>

            <View style={styles.inputContainer}>
              <AppText style={styles.inputLabel}>Colaboradores</AppText>
              <ArtistSearch
                placeholder="Buscar artista..."
                onSelect={(a) => {
                  if (!a) return;
                  if (!artists.some((ar) => ar.id === a.id)) {
                    setArtists([...artists, { id: a.id, username: a.username }]);
                  }
                }}
              />
            </View>

            {artists.length > 1 && (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                {artists.slice(1).map((a) => (
                  <MotiView
                    key={a.id}
                    from={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: 'rgba(96,36,192,0.2)',
                      borderColor: '#6024C0',
                      borderWidth: 1,
                      paddingLeft: 4,
                      paddingRight: 12,
                      paddingVertical: 4,
                      borderRadius: 100
                    }}
                  >
                    <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#6024C0', alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
                      <AppText style={{ color: '#fff', fontSize: 10, fontWeight: 'bold' }}>{a.username.charAt(0).toUpperCase()}</AppText>
                    </View>
                    <AppText style={{ color: "#fff", marginRight: 8 }}>{a.username}</AppText>
                    <TouchableOpacity
                      onPress={() =>
                        setArtists(artists.filter((ar) => ar.id !== a.id))
                      }
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Feather name="x" size={14} color="#fff" />
                    </TouchableOpacity>
                  </MotiView>
                ))}
              </View>
            )}
          </MotiView>
        );
      case 3:
        return (
          <MotiView
            from={{ opacity: 0, translateX: -20 }}
            animate={{ opacity: 1, translateX: 0 }}
            transition={{ type: "timing", duration: 300 }}
            style={{ paddingHorizontal: 20 }}
          >
            <SelectionSection
              mainTitle="Géneros musicales"
              description="Seleccioná los géneros que mejor describan tu colección."
              groups={[
                { title: 'Géneros', options: availableGenres, selected: genres, onToggle: (g: string) => setGenres(genres.includes(g) ? genres.filter((x) => x !== g) : [...genres, g]) },
              ]}
            />
          </MotiView>
        );
      case 4:
        return (
          <MotiView
            from={{ opacity: 0, translateX: -20 }}
            animate={{ opacity: 1, translateX: 0 }}
            transition={{ type: "timing", duration: 300 }}
            style={{ paddingHorizontal: 20 }}
          >
            <HierarchicalRegionSelector
              selectedRegions={regions}
              onSelectionChange={setRegions}
              mainTitle="Regiones de disponibilidad"
              description="Seleccioná las regiones donde estará disponible tu colección."
            />
          </MotiView>
        );
      case 5:
        return (
          <MotiView
            from={{ opacity: 0, translateY: 20 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: "timing", duration: 500 }}
            style={{ paddingHorizontal: 20 }}
          >
            <AppText weight="bold" style={styles.stepTitle}>
              Resumen Final
            </AppText>
            <AppText style={{ color: "#aaa", marginBottom: 24 }}>
              Revisá los detalles antes de crear tu colección.
            </AppText>

            {/* Hero Card */}
            <LinearGradient
              colors={["#2a1b3d", "#150a20"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.reviewCard}
            >
              <View style={styles.reviewHeader}>
                <View style={styles.reviewIconContainer}>
                  {cover ? (
                    <Image
                      source={{ uri: cover.uri }}
                      style={{ width: 60, height: 60, borderRadius: 30 }}
                    />
                  ) : (
                    <MaterialIcons name="album" size={32} color={COLORS.primary ?? "#1DB954"} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <AppText weight="bold" style={styles.reviewTitle}>
                    {title}
                  </AppText>
                  <AppText style={styles.reviewSubtitle}>
                    {artists.map((a) => a.username).join(", ")}
                  </AppText>
                </View>
              </View>

              <View style={styles.divider} />

              {/* Metadata Grid */}
              <View style={styles.reviewGrid}>
                <View style={styles.reviewItem}>
                  <AppText style={styles.reviewLabel}>Tipo</AppText>
                  <View style={styles.reviewValueRow}>
                    <MaterialIcons name="album" size={14} color="#aaa" />
                    <AppText style={styles.reviewValue} numberOfLines={1}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </AppText>
                  </View>
                </View>

                <View style={styles.reviewItem}>
                  <AppText style={styles.reviewLabel}>Estado</AppText>
                  <View style={styles.reviewValueRow}>
                    <Feather name="flag" size={14} color="#aaa" />
                    <AppText style={styles.reviewValue} numberOfLines={1}>
                      {state}
                    </AppText>
                  </View>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={{ gap: 16 }}>
                <View>
                  <AppText style={styles.reviewLabel}>Géneros</AppText>
                  <View style={styles.tagsRow}>
                    {genres.map((g) => (
                      <View key={g} style={styles.reviewTag}>
                        <AppText style={styles.reviewTagText}>{g}</AppText>
                      </View>
                    ))}
                  </View>
                </View>

                <View>
                  <AppText style={styles.reviewLabel}>Regiones</AppText>
                  <View style={styles.tagsRow}>
                    {regions.slice(0, 5).map((r) => (
                      <View key={r} style={styles.reviewTag}>
                        <AppText style={styles.reviewTagText}>{r}</AppText>
                      </View>
                    ))}
                    {regions.length > 5 && (
                      <AppText style={{ color: "#aaa", fontSize: 12, alignSelf: "center" }}>
                        +{regions.length - 5} más
                      </AppText>
                    )}
                  </View>
                </View>
              </View>
            </LinearGradient>

            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 32, opacity: loading ? 0.6 : 1 }]}
              onPress={handleCreate}
              activeOpacity={0.85}
              disabled={loading}
            >
              <LinearGradient
                colors={[COLORS.primary ?? "#1DB954", "#1aa34a"]}
                style={StyleSheet.absoluteFill}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              />
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, justifyContent: 'center' }}>
                  <AppText weight="bold" style={{ color: "#fff", fontSize: 18 }}>
                    Crear colección
                  </AppText>
                  <Feather name="check-circle" size={20} color="#fff" />
                </View>
              )}
            </TouchableOpacity>
          </MotiView>
        );
      default:
        return null;
    }
  }

  return (
    <View style={styles.container}>
      <HeaderAlt title="Crear colección" transparent />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 120 }}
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
          {step < 5 && (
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
        buttonText="Continuar"
        coverUri={cover?.uri}
        onClose={() => {
          setSuccessModal(false);
          router.push("/(tabs)/create");
        }}
      />
    </View>
  );
}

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
  confirmCard: {
    borderWidth: 2,
    borderColor: "#6024C0",
    backgroundColor: "rgba(96,36,192,0.08)",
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
    height: 300,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.03)",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  coverImage: { width: "100%", height: "100%" },
  squarePreview: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.04)",
  },
  squareImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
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
  reviewCard: {
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
  },
  reviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  reviewIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  reviewTitle: {
    fontSize: 20,
    color: "#fff",
    marginBottom: 4,
  },
  reviewSubtitle: {
    fontSize: 14,
    color: "#aaa",
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.1)",
    marginVertical: 20,
  },
  reviewGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
  },
  reviewItem: {
    width: "47%",
    backgroundColor: "rgba(0,0,0,0.2)",
    padding: 12,
    borderRadius: 12,
  },
  reviewLabel: {
    fontSize: 12,
    color: "#888",
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  reviewValueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  reviewValue: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    flex: 1,
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  reviewTag: {
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  reviewTagText: {
    color: "#ddd",
    fontSize: 12,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    color: "#aaa",
    fontSize: 14,
    marginBottom: 8,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  premiumInput: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    padding: 16,
    color: "#fff",
    fontSize: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  typeCard: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    minWidth: 100,
  },
  typeCardActive: {
    backgroundColor: "rgba(96,36,192,0.15)",
    borderColor: "#6024C0",
  },
  typeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  typeIconActive: {
    backgroundColor: "#6024C0",
  },
  coverUploadArea: {
    width: 140,
    height: 140,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.03)",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.1)",
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: 'center',
    marginBottom: 24,
  },
  coverUploadAreaActive: {
    borderColor: COLORS.primary ?? "#1DB954",
    borderStyle: "solid",
    backgroundColor: "rgba(0,0,0,0.2)",
  },
});
