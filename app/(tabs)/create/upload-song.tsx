import React, { useState, useEffect } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  Switch,
  Animated,
  Easing,
  Alert,
  ActivityIndicator,
  FlatList,
} from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import * as DocumentPicker from "expo-document-picker";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useUser } from "@/context/user-context";
import ConfirmModal from "@/components/create/ConfirmModal";
import catalogService from "@/services/catalogService";
import CompactCollectionCard from "@/components/create/CompactCollectionCard";

import * as ImagePicker from "expo-image-picker";
import { Image } from "react-native";
// collections will be fetched from the API

// Simulador de búsqueda de artistas colaboradores
const searchArtists = async (query: string) => {
  if (!query) return [];
  return [
    { id: "1", name: "Pink Floyd" },
    { id: "2", name: "David Gilmour" },
    { id: "3", name: "Roger Waters" },
  ].filter((a) => a.name.toLowerCase().includes(query.toLowerCase()));
};

// defaults while loading
const defaultGenres: string[] = [];
const defaultRegions: string[] = [];

export default function UploadSong() {
  const { user } = useUser();
  const [step, setStep] = useState(1);
  const router = useRouter();

  const [videoFile, setVideoFile] = useState<any>(null);

  // Paso 1: Datos básicos
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<any>(null);

  // Paso 2: Artistas
  const [collabSearch, setCollabSearch] = useState("");
  const [collabResults, setCollabResults] = useState<
    { id: string; name: string }[]
  >([]);
  const [artists, setArtists] = useState<{ id: string; name: string }[]>([]);

  // Paso 3: Asociación
  const [assocType, setAssocType] = useState<"collection" | "single" | null>(
    null
  );
  const [selectedCollectionId, setSelectedCollectionId] = useState<
    string | null
  >(null);

  // Paso 4: Opciones adicionales
  const [anticipated, setAnticipated] = useState(false);
  const [hasVideo, setHasVideo] = useState(false);
  const [genres, setGenres] = useState<string[]>([]);
  const [regions, setRegions] = useState<string[]>([]);
  const [availableGenres, setAvailableGenres] = useState<string[]>(defaultGenres);
  const [availableRegions, setAvailableRegions] = useState<string[]>(defaultRegions);
  const [userCollections, setUserCollections] = useState<any[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(true);

  // Modal de éxito
  const [successModal, setSuccessModal] = useState(false);
  const fadeAnim = useState(new Animated.Value(0))[0];

  // Create single inline modal state
  const [createSingleModalVisible, setCreateSingleModalVisible] = useState(false);
  const [singleCover, setSingleCover] = useState<any>(null);
  const [singleTitle, setSingleTitle] = useState("");
  const [creatingCollection, setCreatingCollection] = useState(false);

  // Load user's collections and available options
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setOptionsLoading(true);
        // fetch genres and regions
        const genresPromise = catalogService.availableGenres();
        const regionsPromise = catalogService.availableRegions();
        const colsPromise = user.id ? catalogService.listCollectionsByArtist(user.id) : Promise.resolve({ items: [] });
        const [genresRes, regionsRes, colsRes] = await Promise.all([genresPromise, regionsPromise, colsPromise]);

        if (!active) return;

        const parseList = (v: any): string[] => {
          if (!v) return [];
          if (Array.isArray(v))
            return v.map((it: any) => (typeof it === "string" ? it : it.code ?? it.name ?? JSON.stringify(it)));
          return [];
        };

  setAvailableGenres(parseList(genresRes));
  setAvailableRegions(parseList(regionsRes));

        // colsRes expected { items: [...], total }
        const items = colsRes && colsRes.items ? colsRes.items : [];
        // For each single, fetch its songs to determine if it's available
        const withCounts = await Promise.all(items.map(async (col: any) => {
          try {
            if (col.type === "single") {
              const songsRes = await catalogService.listCollectionSongs(col.id);
              const songs = songsRes && songsRes.items ? songsRes.items : [];
              return { ...col, songs_count: songs.length };
            }
          } catch (e) {
            console.warn("Failed to fetch songs for collection", col.id, e);
          }
          return { ...col, songs_count: undefined };
        }));

        // keep only draft or scheduled and exclude singles that already have a song
        setUserCollections(withCounts.filter((it: any) => {
          const okState = it.state === "Borrador" || it.state === "Programado" || it.state === "draft" || it.state === "scheduled";
          if (!okState) return false;
          if (it.type === "single" && it.songs_count && it.songs_count > 0) return false;
          return true;
        }));
      } catch (err) {
        console.error("Error loading options/collections", err);
        setAvailableGenres([]);
        setAvailableRegions([]);
        setUserCollections([]);
      } finally {
        if (active) setOptionsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user.id]);

  // El artista principal siempre es el usuario logueado
  useEffect(() => {
    if (user.id) {
      setArtists([{ id: user.id, name: user.fullName }]);
    }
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

  const pickFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: "audio/*",
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (res.assets && res.assets.length > 0) {
        setFile(res.assets[0]);
      }
    } catch (err) {}
  };

  const pickVideo = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: "video/*",
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (res.assets && res.assets.length > 0) {
        setVideoFile(res.assets[0]);
      }
    } catch (err) {}
  };

  // Pick a cover specifically for the inline "create single" modal
  const pickCoverForSingle = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") return;
      const res = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        quality: 0.8,
        aspect: [1, 1],
      });
      if (!res.canceled) {
        // @ts-ignore
        setSingleCover(res.assets[0]);
      }
    } catch (err) {
      console.error("Error picking cover for single", err);
    }
  };

  // Create the collection (single) and continue the upload
  const handleCreateCollectionAndUpload = async () => {
    if (!singleTitle && !title) return Alert.alert("Error", "El título del single es requerido");
    setCreatingCollection(true);
    try {
      const payload: any = {
        title: singleTitle || title,
        type: "single",
        artists_ids: artists.map((a) => a.id),
        artists_names: artists.map((a) => a.name),
        state: "Borrador",
      };
      // include selected genres/regions from the song options if present
      if (genres && genres.length) payload.genres = genres;
      if (regions && regions.length) payload.regions = regions;

      const res = await catalogService.createCollection(payload);
      const newId = res?.id || (typeof res === "string" ? res : null);
      if (!newId) throw new Error("No se recibió id de la colección");
      setSelectedCollectionId(newId);
      setCreateSingleModalVisible(false);
      // if the user picked a cover for the single, upload it to the created collection
      if (singleCover && singleCover.uri) {
        try {
          await catalogService.uploadCollectionCover(newId, { uri: singleCover.uri, name: singleCover.fileName ?? singleCover.uri.split('/').pop() ?? 'cover.jpg', type: singleCover.type ?? 'image/jpeg' });
        } catch (uerr) {
          console.warn('Failed to upload cover for new single', uerr);
        }
      }
      // small delay then continue upload passing the new collection id directly
      setTimeout(() => {
        handleUpload(newId);
      }, 200);
    } catch (err: any) {
      console.error("Error creando colección (single)", err);
      Alert.alert("Error", err?.message || String(err));
    } finally {
      setCreatingCollection(false);
    }
  };

  // Validaciones por paso
  const canContinue = () => {
    if (step === 1) return !!title && !!file;
    if (step === 2) return artists.length > 0;
    if (step === 3) {
      if (assocType === "collection") return !!selectedCollectionId;
      if (assocType === "single") return true;
      return false;
    }
    if (step === 4) return true; // <-- Permite avanzar siempre en el paso de switches/video
    if (step === 5) return genres.length > 0 && regions.length > 0;
    return true;
  };

  // Helpers para mostrar resumen limitado
  const renderLimitedList = (arr: string[]) => {
    if (arr.length <= 3) return arr.join(", ");
    return arr.slice(0, 2).join(", ") + `, ...`;
  };

  // Format bytes to MB with 2 decimals
  const formatBytesToMB = (bytes?: number | null) => {
    if (!bytes && bytes !== 0) return "";
    const mb = Number(bytes) / 1024 / 1024;
    return `${mb.toFixed(2)} MB`;
  };

  // Animar modal
  useEffect(() => {
    if (successModal) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start();
    } else {
      fadeAnim.setValue(0);
    }
  }, [successModal]);

  // Simulación de subida
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (overrideCollectionId?: string) => {
    if (!file) return Alert.alert("Error", "Seleccioná un archivo de audio.");
    // If user selected 'single' association but hasn't an existing collection,
    // show the inline modal to create the single first (unless override provided).
    if (assocType === "single" && !selectedCollectionId && !overrideCollectionId) {
      setSingleTitle(title || file.name || "");
      setCreateSingleModalVisible(true);
      return;
    }
    setUploading(true);
    try {
      // Build metadata according to SongCreateRequest
      const metadata: any = {
        title,
        artists_ids: artists.map((a) => a.id),
        artists_names: artists.map((a) => a.name),
        // for both 'collection' and 'single', if we have a selectedCollectionId use it
        collection_id: overrideCollectionId ?? selectedCollectionId ?? null,
        anticipated: anticipated || undefined,
        has_video: hasVideo || undefined,
        regions: regions.length > 0 ? regions : undefined,
        genres: genres.length > 0 ? genres : undefined,
      };

      // The file object from DocumentPicker usually has uri, name, mimeType
      const filePayload = { uri: file.uri, name: file.name ?? `song_${Date.now()}.mp3`, type: file.mimeType ?? file.type ?? "audio/mpeg" } as any;

      const res = await catalogService.createSongWithFile(metadata, filePayload);
      if (res && res.id) {
        setSuccessModal(true);
      } else {
        Alert.alert("Error", "No se pudo subir la canción.");
      }
    } catch (err: any) {
      console.error("Upload error", err);
      const msg = err?.message || String(err);
      Alert.alert("Error subiendo canción", msg);
    } finally {
      setUploading(false);
    }
  };

  // Publish a collection now
  const handlePublishCollection = async (collectionId: string) => {
    if (!collectionId) return;
    try {
      setOptionsLoading(true);
      await catalogService.publishCollection(collectionId);
      // update local state
      setUserCollections((prev) => prev.map((c) => (c.id === collectionId ? { ...c, state: "published" } : c)));
      Alert.alert("Colección publicada", "La colección fue publicada correctamente.");
    } catch (err: any) {
      console.error("Error publishing collection", err);
      Alert.alert("Error al publicar", err?.message || String(err));
    } finally {
      setOptionsLoading(false);
    }
  };

  // Schedule a collection (server will decide date)
  const handleScheduleCollection = async (collectionId: string) => {
    if (!collectionId) return;
    try {
      setOptionsLoading(true);
      await catalogService.scheduleCollection(collectionId);
      setUserCollections((prev) => prev.map((c) => (c.id === collectionId ? { ...c, state: "scheduled" } : c)));
      Alert.alert("Colección programada", "La colección fue programada correctamente.");
    } catch (err: any) {
      console.error("Error scheduling collection", err);
      Alert.alert("Error al programar", err?.message || String(err));
    } finally {
      setOptionsLoading(false);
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
              onPress={pickFile}
              style={styles.coverPicker}
              activeOpacity={0.8}
            >
              {file ? (
                <View style={{ alignItems: "center" }}>
                  <Feather
                    name="music"
                    size={48}
                    color={COLORS.primary ?? "#1DB954"}
                  />
                  <AppText style={{ color: "#fff", marginTop: 8 }}>
                    {file.name ?? file.uri}
                  </AppText>
                  <AppText
                    style={{ color: "#aaa", fontSize: 12, marginTop: 2 }}
                  >
                    {file.size ? formatBytesToMB(file.size) : ""}
                  </AppText>
                </View>
              ) : (
                <View style={{ alignItems: "center" }}>
                  <Feather name="music" size={48} color="#888" />
                  <AppText
                    style={{ color: "rgba(255,255,255,0.6)", marginTop: 8 }}
                  >
                    Seleccionar archivo de audio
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
                {collabResults.map((a) => (
                  <TouchableOpacity
                    key={a.id}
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
              {artists.slice(1).map((a) => (
                <View key={a.id} style={styles.artistTag}>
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
            <AppText weight="bold" style={styles.stepTitleWhite}>
              ¿Dónde querés asociar la canción?
            </AppText>
            <View style={{ gap: 16, marginTop: 12 }}>
              <TouchableOpacity
                style={[
                  styles.optionBtn,
                  assocType === "collection" && styles.optionBtnActive,
                ]}
                onPress={() => setAssocType("collection")}
              >
                <Feather
                  name="folder"
                  size={22}
                  color={assocType === "collection" ? "#fff" : "#aaa"}
                />
                <AppText
                  weight="bold"
                  style={{ color: "#fff", marginLeft: 12, fontSize: 17 }}
                >
                  A una colección existente
                </AppText>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionBtn,
                  assocType === "single" && styles.optionBtnActive,
                ]}
                onPress={() => setAssocType("single")}
              >
                <Feather
                  name="music"
                  size={22}
                  color={assocType === "single" ? "#fff" : "#aaa"}
                />
                <AppText
                  weight="bold"
                  style={{ color: "#fff", marginLeft: 12, fontSize: 17 }}
                >
                  Crear como single
                </AppText>
              </TouchableOpacity>
            </View>
            {assocType === "collection" && (
              <>
                <AppText
                  style={{
                    color: "#fff",
                    marginTop: 22,
                    marginBottom: 8,
                    fontWeight: "bold",
                    fontSize: 16,
                  }}
                >
                  Seleccioná una colección:
                </AppText>
                <View style={{ gap: 12 }}>
                  {userCollections.length === 0 && (
                    <AppText style={{ color: "#aaa", marginTop: 8 }}>
                      No tenés colecciones en draft/scheduled.
                    </AppText>
                  )}
                  <FlatList
                    data={userCollections}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={{ paddingVertical: 6, paddingHorizontal: 2 }}
                    renderItem={({ item }) => (
                      <CompactCollectionCard
                        id={item.id}
                        cover={item.cover ?? null}
                        title={item.title}
                        state={item.state}
                        type={item.type}
                        selected={selectedCollectionId === item.id}
                        onPress={() => setSelectedCollectionId(item.id)}
                      />
                    )}
                  />
                </View>
              </>
            )}
            {assocType === "single" && (
              <View style={styles.infoCard}>
                <Feather
                  name="info"
                  size={20}
                  color={COLORS.primary ?? "#1DB954"}
                />
                <AppText
                  style={{ color: "#fff", marginLeft: 10, fontSize: 15 }}
                >
                  Se creará una colección single al final para esta
                  canción.
                </AppText>
              </View>
            )}
          </View>
        );
      // Pantalla 4: switches y carga de video
      case 4:
        return (
          <View style={styles.card}>
            <AppText weight="bold" style={styles.stepTitleWhite}>
              Opciones adicionales
            </AppText>
            <View style={styles.switchRow}>
              <AppText style={styles.switchLabelWhite}>Anticipada</AppText>
              <Switch
                value={anticipated}
                onValueChange={setAnticipated}
                thumbColor={anticipated ? COLORS.primary : "#eee"}
                trackColor={{ true: COLORS.primary, false: "#888" }}
              />
            </View>
            <View style={styles.switchRow}>
              <AppText style={styles.switchLabelWhite}>¿Tiene video?</AppText>
              <Switch
                value={hasVideo}
                onValueChange={setHasVideo}
                thumbColor={hasVideo ? COLORS.primary : "#eee"}
                trackColor={{ true: COLORS.primary, false: "#888" }}
              />
            </View>
            {hasVideo && (
              <TouchableOpacity
                onPress={pickVideo}
                style={styles.coverPicker}
                activeOpacity={0.8}
              >
                {videoFile ? (
                  <View style={{ alignItems: "center" }}>
                    <Feather
                      name="video"
                      size={48}
                      color={COLORS.primary ?? "#1DB954"}
                    />
                    <AppText style={{ color: "#fff", marginTop: 8 }}>
                      {videoFile.name ?? videoFile.uri}
                    </AppText>
                    <AppText
                      style={{ color: "#aaa", fontSize: 12, marginTop: 2 }}
                    >
                      {videoFile.size ? formatBytesToMB(videoFile.size) : ""}
                    </AppText>
                  </View>
                ) : (
                  <View style={{ alignItems: "center" }}>
                    <Feather name="video" size={48} color="#888" />
                    <AppText
                      style={{ color: "rgba(255,255,255,0.6)", marginTop: 8 }}
                    >
                      Seleccionar archivo de video (demo)
                    </AppText>
                  </View>
                )}
              </TouchableOpacity>
            )}
          </View>
        );

      // Pantalla 5: regiones y géneros (sin botón grande)
      case 5:
        return (
          <View style={styles.card}>
            <AppText weight="bold" style={styles.stepTitleWhite}>
              Regiones y géneros
            </AppText>
            <AppText style={{ color: "#fff", marginBottom: 8, marginTop: 4 }}>
              Seleccioná las regiones donde estará disponible y los géneros de
              la canción.
            </AppText>
            <AppText
              weight="bold"
              style={[styles.stepTitleWhite, { marginTop: 8 }]}
            >
              Géneros
            </AppText>
            <View style={styles.chipRow}>
              {availableGenres.map((g: string) => (
                <TouchableOpacity
                  key={g}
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
              style={[styles.stepTitleWhite, { marginTop: 18 }]}
            >
              Regiones
            </AppText>
            <View style={styles.chipRow}>
              {availableRegions.map((r: string) => (
                <TouchableOpacity
                  key={r}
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

      // Pantalla 6: resumen final (igual que antes, solo cambia el número de paso)
      case 6:
        return (
          <View style={[styles.card, styles.confirmCard]}>
            <AppText
              weight="bold"
              style={[
                styles.stepTitleWhite,
                { fontSize: 22, marginBottom: 24 },
              ]}
            >
              <Feather
                name="music"
                size={22}
                color={COLORS.primary ?? "#1DB954"}
              />{" "}
              Confirmá tu canción
            </AppText>
            <View style={styles.summaryRow}>
              <Feather
                name="disc"
                size={20}
                color={COLORS.primary ?? "#1DB954"}
              />
              <AppText style={styles.summaryLabelWhite}>Título:</AppText>
              <AppText weight="bold" style={styles.summaryValueWhite}>
                {title}
              </AppText>
            </View>
            <View style={styles.summaryRow}>
              <Feather
                name="users"
                size={20}
                color={COLORS.primary ?? "#1DB954"}
              />
              <AppText style={styles.summaryLabelWhite}>Artistas:</AppText>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {artists.map((a) => (
                  <AppText
                    key={a.id}
                    weight="bold"
                    style={[
                      styles.summaryValueWhite,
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
                name="file"
                size={20}
                color={COLORS.primary ?? "#1DB954"}
              />
              <AppText style={styles.summaryLabelWhite}>Archivo:</AppText>
              <AppText weight="bold" style={styles.summaryValueWhite}>
                {file?.name ?? file?.uri}
              </AppText>
            </View>
            <View style={styles.summaryRow}>
              <MaterialIcons
                name="album"
                size={20}
                color={COLORS.primary ?? "#1DB954"}
              />
              <AppText style={styles.summaryLabelWhite}>Colección:</AppText>
              <AppText weight="bold" style={styles.summaryValueWhite}>
                {assocType === "single"
                  ? "Single (nueva)"
                  : userCollections.find((c) => c.id === selectedCollectionId)
                      ?.title ?? ""}
              </AppText>
            </View>
            <View style={styles.summaryRow}>
              <Feather
                name="star"
                size={20}
                color={COLORS.primary ?? "#1DB954"}
              />
              <AppText style={styles.summaryLabelWhite}>Anticipada:</AppText>
              <AppText weight="bold" style={styles.summaryValueWhite}>
                {anticipated ? "Sí" : "No"}
              </AppText>
            </View>
            <View style={styles.summaryRow}>
              <Feather
                name="video"
                size={20}
                color={COLORS.primary ?? "#1DB954"}
              />
              <AppText style={styles.summaryLabelWhite}>Video:</AppText>
              <AppText weight="bold" style={styles.summaryValueWhite}>
                {hasVideo ? "Sí" : "No"}
              </AppText>
            </View>
            {hasVideo && videoFile && (
              <View style={styles.summaryRow}>
                <Feather
                  name="film"
                  size={20}
                  color={COLORS.primary ?? "#1DB954"}
                />
                <AppText style={styles.summaryLabelWhite}>
                  Archivo video:
                </AppText>
                <AppText weight="bold" style={styles.summaryValueWhite}>
                  {videoFile.name ?? videoFile.uri}
                </AppText>
              </View>
            )}
            <View style={styles.summaryRow}>
              <Feather
                name="music"
                size={20}
                color={COLORS.primary ?? "#1DB954"}
              />
              <AppText style={styles.summaryLabelWhite}>Géneros:</AppText>
              <AppText weight="bold" style={styles.summaryValueWhite}>
                {renderLimitedList(genres)}
              </AppText>
            </View>
            <View style={styles.summaryRow}>
              <Feather
                name="globe"
                size={20}
                color={COLORS.primary ?? "#1DB954"}
              />
              <AppText style={styles.summaryLabelWhite}>Regiones:</AppText>
              <AppText weight="bold" style={styles.summaryValueWhite}>
                {renderLimitedList(regions)}
              </AppText>
            </View>
            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 32, opacity: uploading ? 0.6 : 1 }]}
              onPress={() => handleUpload()}
              activeOpacity={0.85}
              disabled={uploading}
            >
              {uploading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <AppText weight="bold" style={{ color: "#fff", fontSize: 18 }}>
                  Subir canción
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
          {step < 6 && (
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
      {/* Create Single Modal */}
      <Modal visible={createSingleModalVisible} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <AppText weight="bold" style={{ fontSize: 18, color: "#fff" }}>
              Crear single
            </AppText>
            <AppText style={{ color: "#aaa", marginTop: 8, textAlign: "center" }}>
              Antes de subir la canción necesitamos crear una colección de tipo
              single. Elegí una portada y confirmá el título.
            </AppText>

            <View style={{ marginTop: 14, alignItems: "center" }}>
              <TouchableOpacity onPress={pickCoverForSingle} style={[styles.coverPicker, { width: 220, height: 220 }]}>
                {!singleCover && (
                  <AppText style={{ color: "#aaa" }}>Seleccionar portada</AppText>
                )}
                {singleCover && (
                  // visually enforce a square preview without changing the picked image
                  <View style={styles.squarePreview} pointerEvents="none">
                    {/* @ts-ignore */}
                    <Image source={{ uri: singleCover.uri || singleCover.uri }} style={styles.squareImage} />
                  </View>
                )}
              </TouchableOpacity>
            </View>

            <TextInput
              placeholder="Título del single"
              placeholderTextColor="rgba(255,255,255,0.5)"
              style={[styles.input, { width: 260, marginTop: 12 }]}
              value={singleTitle}
              onChangeText={setSingleTitle}
            />

            <View style={{ flexDirection: "row", gap: 12, marginTop: 16 }}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: "rgba(255,255,255,0.08)" }]} onPress={() => { setCreateSingleModalVisible(false); }}>
                <AppText style={{ color: "#fff" }}>Cancelar</AppText>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalBtn} onPress={handleCreateCollectionAndUpload} disabled={creatingCollection}>
                {creatingCollection ? <ActivityIndicator color="#fff" /> : <AppText weight="bold" style={{ color: "#fff" }}>Crear y subir</AppText>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <ConfirmModal
        visible={successModal}
        icon={<Feather name="check-circle" size={54} color={COLORS.primary ?? "#1DB954"} />}
        title="¡Canción subida!"
        message="Tu canción fue subida con éxito."
        buttonText="OK"
        onClose={() => {
          setSuccessModal(false);
          router.back();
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
  stepTitleWhite: {
    fontSize: 20,
    color: "#fff",
    marginBottom: 16,
    marginTop: 8,
    fontWeight: "bold",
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
  optionBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 12,
    paddingVertical: 18,
    paddingHorizontal: 18,
    marginHorizontal: 0,
    width: "100%",
    marginBottom: 0,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  optionBtnActive: {
    backgroundColor: COLORS.primary ?? "#1DB954",
  },
  collectionItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#232323",
    borderRadius: 12,
    padding: 14,
    marginBottom: 2,
    borderWidth: 2,
    borderColor: "transparent",
    gap: 14,
  },
  collectionItemActive: {
    borderColor: COLORS.primary ?? "#1DB954",
    backgroundColor: "rgba(29,185,84,0.10)",
  },
  collectionCoverSim: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: "#181818",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  infoCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(29,185,84,0.10)",
    borderRadius: 10,
    padding: 14,
    marginTop: 22,
    marginBottom: 8,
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
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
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
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 4,
    justifyContent: "space-between",
  },
  switchLabel: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  switchLabelWhite: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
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
  summaryLabelWhite: {
    color: "#fff",
    marginLeft: 8,
    minWidth: 70,
    fontSize: 15,
  },
  summaryValueWhite: {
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
  smallBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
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
  squarePreview: {
    width: 220,
    height: 220,
    borderRadius: 12,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.05)",
  },
  squareImage: {
    width: 220,
    height: 220,
    resizeMode: "cover",
  },
});
