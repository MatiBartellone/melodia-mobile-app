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
import HeaderAlt from "@/components/tabs/HeaderAlt";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import * as DocumentPicker from "expo-document-picker";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import SelectionSection from '@/components/create/SelectionSection';
import HierarchicalRegionSelector from '@/components/create/HierarchicalRegionSelector';
import { useRouter, useLocalSearchParams } from "expo-router";
import { useUser } from "@/context/user-context";
import ArtistSearch from "@/components/inputs/ArtistSearch";
import ConfirmModal from "@/components/create/ConfirmModal";
import ScrollingText from "@/components/create/ScrollingText";
import catalogService from "@/services/catalogService";
import CompactCollectionCard from "@/components/create/CompactCollectionCard";

import * as ImagePicker from "expo-image-picker";
import { Image } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MotiView } from "moti";
// collections will be fetched from the API



// defaults while loading
const defaultGenres: string[] = [];
const defaultRegions: string[] = [];

import usersService from "@/services/usersService";

// ...

export default function UploadSong() {
  const { user } = useUser();
  const [step, setStep] = useState(1);
  const router = useRouter();
  const params = useLocalSearchParams();

  useEffect(() => {
    if (params.initialData) {
      try {
        const data = JSON.parse(params.initialData as string);
        if (data.title) setTitle(data.title);
        if (data.genres && Array.isArray(data.genres)) setGenres(data.genres);
        if (data.regions && Array.isArray(data.regions)) setRegions(data.regions);
        if (data.anticipated !== undefined) setAnticipated(data.anticipated);
        if (data.release_date) setReleaseDate(data.release_date);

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

  const [videoFile, setVideoFile] = useState<any>(null);

  // Paso 1: Datos básicos
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<any>(null);
  const [releaseDate, setReleaseDate] = useState("");

  // Paso 2: Artistas
  const [artists, setArtists] = useState<{ id: string; username: string }[]>([]);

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

  // Create collection inline modal state
  const [createCollectionModalVisible, setCreateCollectionModalVisible] = useState(false);
  const [newCollectionCover, setNewCollectionCover] = useState<any>(null);
  const [newCollectionTitle, setNewCollectionTitle] = useState("");
  const [newCollectionType, setNewCollectionType] = useState("single");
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
    }
  }, [user]);

  // Preseleccionar géneros y regiones cuando se selecciona una colección existente
  useEffect(() => {
    if (selectedCollectionId && assocType === "collection") {
      const selectedCollection = userCollections.find(c => c.id === selectedCollectionId);
      if (selectedCollection) {
        // Preseleccionar géneros si la colección los tiene
        if (selectedCollection.genres && Array.isArray(selectedCollection.genres)) {
          setGenres(selectedCollection.genres);
        }
        // Preseleccionar regiones si la colección las tiene
        if (selectedCollection.regions && Array.isArray(selectedCollection.regions)) {
          setRegions(selectedCollection.regions);
        }
      }
    }
  }, [selectedCollectionId, assocType, userCollections]);

  // collaborator search handled by ArtistSearch component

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

  // Pick a cover specifically for the inline "create collection" modal
  const pickCoverForNewCollection = async () => {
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
        setNewCollectionCover(res.assets[0]);
      }
    } catch (err) {
      console.error("Error picking cover for new collection", err);
    }
  };

  // Create the collection and continue the upload
  const handleCreateCollectionAndUpload = async () => {
    if (!newCollectionTitle && !title) return Alert.alert("Error", "El título de la colección es requerido");
    setCreatingCollection(true);
    try {
      const payload: any = {
        title: newCollectionTitle || title,
        type: newCollectionType,
        artists_ids: artists.map((a) => a.id),
        artists_names: artists.map((a) => a.username),
        state: "Borrador",
      };
      // include selected genres/regions from the song options if present
      if (genres && genres.length) payload.genres = genres;
      if (regions && regions.length) payload.regions = regions;
      if (releaseDate) payload.release_date = releaseDate;

      const res = await catalogService.createCollection(payload);
      const newId = res?.id || (typeof res === "string" ? res : null);
      if (!newId) throw new Error("No se recibió id de la colección");
      setSelectedCollectionId(newId);
      setCreateCollectionModalVisible(false);
      // if the user picked a cover for the collection, upload it to the created collection
      if (newCollectionCover && newCollectionCover.uri) {
        try {
          await catalogService.uploadCollectionCover(newId, { uri: newCollectionCover.uri, name: newCollectionCover.fileName ?? newCollectionCover.uri.split('/').pop() ?? 'cover.jpg', type: newCollectionCover.type ?? 'image/jpeg' });
        } catch (uerr) {
          console.warn('Failed to upload cover for new collection', uerr);
        }
      }
      // small delay then continue upload passing the new collection id directly
      setTimeout(() => {
        handleUpload(newId);
      }, 200);
    } catch (err: any) {
      console.error("Error creando colección", err);
      Alert.alert("Error", err?.message || String(err));
    } finally {
      setCreatingCollection(false);
    }
  };

  // Validaciones por paso
  const canContinue = () => {
    if (step === 1) return !!title;
    if (step === 2) return artists.length > 0;
    if (step === 3) {
      const hasFile = !!file;
      if (assocType === "collection") return hasFile && !!selectedCollectionId;
      if (assocType === "single") return hasFile;
      return false;
    }
    if (step === 4) return true; // <-- Permite avanzar siempre en el paso de switches/video
    if (step === 5) return genres.length > 0; // Solo géneros
    if (step === 6) return regions.length > 0; // Solo regiones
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
    // show the inline modal to create the collection first (unless override provided).
    if (assocType === "single" && !selectedCollectionId && !overrideCollectionId) {
      setNewCollectionTitle(title || file.name || "");
      setNewCollectionType("single"); // Default to single but allow changing
      setCreateCollectionModalVisible(true);
      return;
    }
    setUploading(true);
    try {
      // Build metadata according to SongCreateRequest
      const metadata: any = {
        title,
        artists_ids: artists.map((a) => a.id),
        artists_names: artists.map((a) => a.username),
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
        // Upload video if selected
        if (hasVideo && videoFile) {
            try {
                const videoPayload = { 
                    uri: videoFile.uri, 
                    name: videoFile.name ?? `video_${Date.now()}.mp4`, 
                    type: videoFile.mimeType ?? videoFile.type ?? "video/mp4" 
                };
                await catalogService.uploadVideo(res.id, videoPayload);
            } catch (videoErr) {
                console.error("Video upload error", videoErr);
                Alert.alert("Advertencia", "La canción se subió pero hubo un error al subir el video.");
            }
        }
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
          <MotiView
            from={{ opacity: 0, translateX: -20 }}
            animate={{ opacity: 1, translateX: 0 }}
            transition={{ type: "timing", duration: 300 }}
            style={{ paddingHorizontal: 20 }}
          >
            <AppText weight="bold" style={styles.stepTitle}>
              Información Básica
            </AppText>
            <AppText style={{ color: "#aaa", marginBottom: 24 }}>
              Comenzá con el título y el tipo de lanzamiento.
            </AppText>

            <View style={styles.inputContainer}>
              <AppText style={styles.inputLabel}>Título</AppText>
              <TextInput
                placeholder="Ej. Bohemian Rhapsody"
                placeholderTextColor="#555"
                style={styles.premiumInput}
                value={title}
                onChangeText={setTitle}
              />
            </View>

            <View style={{ marginTop: 24 }}>
              <AppText style={styles.inputLabel}>Tipo de lanzamiento</AppText>
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
                <TouchableOpacity
                  style={[styles.typeCard, assocType === 'single' && styles.typeCardActive]}
                  onPress={() => setAssocType('single')}
                >
                  <View style={[styles.typeIcon, assocType === 'single' && styles.typeIconActive]}>
                    <Feather name="music" size={24} color={assocType === 'single' ? '#fff' : '#aaa'} />
                  </View>
                  <AppText weight="bold" style={{ color: assocType === 'single' ? '#fff' : '#aaa', marginTop: 8 }}>Single (Crear Nuevo)</AppText>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.typeCard, assocType === 'collection' && styles.typeCardActive]}
                  onPress={() => setAssocType('collection')}
                >
                  <View style={[styles.typeIcon, assocType === 'collection' && styles.typeIconActive]}>
                    <MaterialIcons name="album" size={24} color={assocType === 'collection' ? '#fff' : '#aaa'} />
                  </View>
                  <AppText weight="bold" style={{ color: assocType === 'collection' ? '#fff' : '#aaa', marginTop: 8 }}>Asignar a Colección</AppText>
                </TouchableOpacity>
              </View>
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
              Agregá a los artistas que participaron en esta canción.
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
            <AppText weight="bold" style={styles.stepTitle}>
              Archivo de Audio
            </AppText>
            <AppText style={{ color: "#aaa", marginBottom: 24 }}>
              Subí el archivo de audio de tu canción.
            </AppText>

            <TouchableOpacity
              onPress={pickFile}
              style={[styles.uploadArea, file && styles.uploadAreaActive]}
              activeOpacity={0.8}
            >
              {file ? (
                <View style={{ alignItems: "center" }}>
                  <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 16, shadowColor: COLORS.primary, shadowOpacity: 0.3, shadowRadius: 10 }}>
                    <Feather name="music" size={32} color="#fff" />
                  </View>
                  <AppText weight="bold" style={{ color: "#fff", fontSize: 18 }}>
                    {file.name ?? "Archivo seleccionado"}
                  </AppText>
                  <AppText style={{ color: "rgba(255,255,255,0.6)", marginTop: 4 }}>
                    {file.size ? formatBytesToMB(file.size) : "Listo para subir"}
                  </AppText>
                </View>
              ) : (
                <View style={{ alignItems: "center" }}>
                  <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: "rgba(255,255,255,0.1)", alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                    <Feather name="upload-cloud" size={32} color="#aaa" />
                  </View>
                  <AppText style={{ color: "#aaa", fontSize: 16 }}>
                    Tocá para seleccionar archivo
                  </AppText>
                  <AppText style={{ color: "#666", marginTop: 4, fontSize: 12 }}>
                    Soporta MP3, WAV, FLAC
                  </AppText>
                </View>
              )}
            </TouchableOpacity>

            {assocType === "collection" && (
              <MotiView
                from={{ opacity: 0, translateY: 10 }}
                animate={{ opacity: 1, translateY: 0 }}
                style={{ marginTop: 24 }}
              >
                <AppText weight="bold" style={{ color: "#fff", fontSize: 18, marginBottom: 8 }}>
                  Asociar a colección
                </AppText>
                <AppText style={{ color: "#aaa", marginBottom: 16 }}>
                  Elegí la colección a la que pertenece esta canción.
                </AppText>
                
                {userCollections.length === 0 ? (
                  <View style={{ padding: 20, backgroundColor: "rgba(255,255,255,0.05)", borderRadius: 12, alignItems: 'center' }}>
                    <Feather name="folder" size={32} color="#aaa" />
                    <AppText style={{ color: "#aaa", marginTop: 12, textAlign: 'center' }}>
                      No tenés colecciones en borrador.
                    </AppText>
                  </View>
                ) : (
                  <FlatList
                    data={userCollections}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={{ gap: 12, paddingRight: 20 }}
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
                )}
              </MotiView>
            )}

            {assocType === "single" && (
              <MotiView
                from={{ opacity: 0, translateY: 10 }}
                animate={{ opacity: 1, translateY: 0 }}
                style={styles.fileInfoCard}
              >
                <Feather name="info" size={20} color={COLORS.primary ?? "#1DB954"} />
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <AppText style={{ color: "#fff", fontWeight: 'bold' }}>Nuevo Single</AppText>
                  <AppText style={{ color: "#aaa", fontSize: 12, marginTop: 2 }}>
                    Se creará una colección tipo "Single" automáticamente.
                  </AppText>
                </View>
              </MotiView>
            )}
          </MotiView>
        );
      // Pantalla 4: switches y carga de video
      case 4:
        return (
          <MotiView
            from={{ opacity: 0, translateX: -20 }}
            animate={{ opacity: 1, translateX: 0 }}
            transition={{ type: "timing", duration: 300 }}
            style={{ paddingHorizontal: 20 }}
          >
            <AppText weight="bold" style={styles.stepTitle}>
              Opciones Adicionales
            </AppText>
            <AppText style={{ color: "#aaa", marginBottom: 24 }}>
              Configurá opciones extra para tu lanzamiento.
            </AppText>

            <View style={{ gap: 16 }}>
              <View style={[styles.fileInfoCard, { marginTop: 0, justifyContent: 'space-between' }]}>
                <View>
                  <AppText style={{ color: "#fff", fontWeight: 'bold', fontSize: 16 }}>Lanzamiento Anticipado</AppText>
                  <AppText style={{ color: "#aaa", fontSize: 12, marginTop: 4 }}>
                    Permitir pre-save y visualización previa.
                  </AppText>
                </View>
                <Switch
                  value={anticipated}
                  onValueChange={setAnticipated}
                  thumbColor={anticipated ? COLORS.primary : "#eee"}
                  trackColor={{ true: "rgba(29,185,84,0.3)", false: "#444" }}
                />
              </View>

              <View style={[styles.fileInfoCard, { marginTop: 0, justifyContent: 'space-between' }]}>
                <View>
                  <AppText style={{ color: "#fff", fontWeight: 'bold', fontSize: 16 }}>Video Musical</AppText>
                  <AppText style={{ color: "#aaa", fontSize: 12, marginTop: 4 }}>
                    ¿Esta canción tiene un video musical?
                  </AppText>
                </View>
                <Switch
                  value={hasVideo}
                  onValueChange={setHasVideo}
                  thumbColor={hasVideo ? COLORS.primary : "#eee"}
                  trackColor={{ true: "rgba(29,185,84,0.3)", false: "#444" }}
                />
              </View>
            </View>

            {hasVideo && (
              <MotiView
                from={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                transition={{ type: "timing", duration: 300 }}
                style={{ marginTop: 24 }}
              >
                <AppText style={styles.inputLabel}>Archivo de Video</AppText>
                <TouchableOpacity
                  onPress={pickVideo}
                  style={[styles.uploadArea, videoFile && styles.uploadAreaActive]}
                  activeOpacity={0.8}
                >
                  {videoFile ? (
                    <View style={{ alignItems: "center" }}>
                      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 16, shadowColor: COLORS.primary, shadowOpacity: 0.3, shadowRadius: 10 }}>
                        <Feather name="video" size={32} color="#fff" />
                      </View>
                      <AppText weight="bold" style={{ color: "#fff", fontSize: 18 }}>
                        {videoFile.name ?? "Video seleccionado"}
                      </AppText>
                      <AppText style={{ color: "rgba(255,255,255,0.6)", marginTop: 4 }}>
                        {videoFile.size ? formatBytesToMB(videoFile.size) : "Listo para subir"}
                      </AppText>
                    </View>
                  ) : (
                    <View style={{ alignItems: "center" }}>
                      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: "rgba(255,255,255,0.1)", alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                        <Feather name="film" size={32} color="#aaa" />
                      </View>
                      <AppText style={{ color: "#aaa", fontSize: 16 }}>
                        Tocá para seleccionar video
                      </AppText>
                      <AppText style={{ color: "#666", marginTop: 4, fontSize: 12 }}>
                        Soporta MP4, MOV
                      </AppText>
                    </View>
                  )}
                </TouchableOpacity>
              </MotiView>
            )}
          </MotiView>
        );

      // Pantalla 5: géneros solamente
      case 5:
        return (
          <MotiView
            from={{ opacity: 0, translateX: -20 }}
            animate={{ opacity: 1, translateX: 0 }}
            transition={{ type: "timing", duration: 300 }}
            style={{ paddingHorizontal: 20 }}
          >
            <SelectionSection
              mainTitle="Géneros musicales"
              description="Seleccioná los géneros que mejor describan tu canción."
              groups={[
                { title: 'Géneros', options: availableGenres, selected: genres, onToggle: (g) => setGenres(genres.includes(g) ? genres.filter((x) => x !== g) : [...genres, g]) },
              ]}
            />
          </MotiView>
        );

      // Pantalla 6: regiones solamente
      case 6:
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
              description="Seleccioná las regiones donde estará disponible tu canción."
            />
          </MotiView>
        );

      // Pantalla 7: resumen final
      case 7:
        return (
          <MotiView
            from={{ opacity: 0, translateY: 20 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: "timing", duration: 500 }}
            style={{ paddingHorizontal: 20 }}
          >
            <AppText weight="bold" style={styles.stepTitleWhite}>
              Resumen Final
            </AppText>
            <AppText style={{ color: "#aaa", marginBottom: 24 }}>
              Revisá los detalles antes de subir tu canción.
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
                  <Feather name="music" size={32} color={COLORS.primary ?? "#1DB954"} />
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
                  <AppText style={styles.reviewLabel}>Archivo</AppText>
                  <View style={styles.reviewValueRow}>
                    <Feather name="file" size={14} color="#aaa" />
                    <AppText style={styles.reviewValue} numberOfLines={1}>
                      {file?.name ?? "Audio"}
                    </AppText>
                  </View>
                </View>

                <View style={styles.reviewItem}>
                  <AppText style={styles.reviewLabel}>Colección</AppText>
                  <View style={styles.reviewValueRow}>
                    <MaterialIcons name="album" size={14} color="#aaa" />
                    <AppText style={styles.reviewValue} numberOfLines={1}>
                      {assocType === "single"
                        ? "Single (Nueva)"
                        : userCollections.find((c) => c.id === selectedCollectionId)?.title ??
                          "Existente"}
                    </AppText>
                  </View>
                </View>

                <View style={styles.reviewItem}>
                  <AppText style={styles.reviewLabel}>Video</AppText>
                  <View style={styles.reviewValueRow}>
                    <Feather name="video" size={14} color="#aaa" />
                    <AppText style={styles.reviewValue}>
                      {hasVideo ? "Sí" : "No"}
                    </AppText>
                  </View>
                </View>

                <View style={styles.reviewItem}>
                  <AppText style={styles.reviewLabel}>Anticipada</AppText>
                  <View style={styles.reviewValueRow}>
                    <Feather name="star" size={14} color="#aaa" />
                    <AppText style={styles.reviewValue}>
                      {anticipated ? "Sí" : "No"}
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
              style={[styles.primaryBtn, { marginTop: 32, opacity: uploading ? 0.6 : 1 }]}
              onPress={() => handleUpload()}
              activeOpacity={0.85}
              disabled={uploading}
            >
              <LinearGradient
                colors={[COLORS.primary ?? "#1DB954", "#1aa34a"]}
                style={StyleSheet.absoluteFill}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              />
              {uploading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <AppText weight="bold" style={{ color: "#fff", fontSize: 18 }}>
                    Confirmar y Subir
                  </AppText>
                  <Feather name="upload-cloud" size={20} color="#fff" />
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
      <HeaderAlt title="Subir canción" transparent />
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
          {step < 7 && (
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
      {/* Create Collection Modal */}
      <Modal visible={createCollectionModalVisible} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <AppText weight="bold" style={{ fontSize: 18, color: "#fff" }}>
              Crear nueva colección
            </AppText>
            <AppText style={{ color: "#aaa", marginTop: 8, textAlign: "center" }}>
              Elegí el tipo de colección, portada y confirmá el título.
            </AppText>

            {/* Selector de tipo */}
            <View style={{ marginTop: 16 }}>
              <AppText style={{ color: "#fff", fontWeight: "bold", fontSize: 14, marginBottom: 8 }}>Tipo:</AppText>
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                style={{ maxHeight: 40 }}
                contentContainerStyle={{ gap: 8, paddingHorizontal: 4, alignItems: 'center' }}
              >
                {[
                  { label: "Single", value: "single", icon: "music" },
                  { label: "EP", value: "ep", icon: "play-circle" },
                  { label: "Álbum", value: "album", icon: "disc" },
                  { label: "Compilado", value: "compilation", icon: "layers" }
                ].map((type) => (
                  <TouchableOpacity
                    key={type.value}
                    style={[
                      {
                        paddingVertical: 6,
                        paddingHorizontal: 10,
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: newCollectionType === type.value ? "#6024C0" : "rgba(255,255,255,0.2)",
                        backgroundColor: newCollectionType === type.value ? "rgba(96,36,192,0.15)" : "transparent",
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 4,
                        minWidth: 80,
                        height: 32,
                      }
                    ]}
                    onPress={() => setNewCollectionType(type.value)}
                  >
                    <Feather 
                      name={type.icon as any} 
                      size={12} 
                      color={newCollectionType === type.value ? "#6024C0" : "#aaa"} 
                    />
                    <AppText style={{ 
                      color: newCollectionType === type.value ? "#fff" : "#aaa",
                      fontSize: 11
                    }}>
                      {type.label}
                    </AppText>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={{ marginTop: 12, alignItems: "center" }}>
              <TouchableOpacity onPress={pickCoverForNewCollection} style={[styles.coverPicker, { width: 100, height: 100 }]}>
                {!newCollectionCover && (
                  <View style={{ alignItems: "center" }}>
                    <Feather name="image" size={24} color="#888" />
                    <AppText style={{ color: "#aaa", fontSize: 10, marginTop: 2, textAlign: "center" }}>
                      Portada
                    </AppText>
                  </View>
                )}
                {newCollectionCover && (
                  <View style={styles.squarePreview} pointerEvents="none">
                    {/* @ts-ignore */}
                    <Image source={{ uri: newCollectionCover.uri || newCollectionCover.uri }} style={styles.squareImage} />
                  </View>
                )}
              </TouchableOpacity>
            </View>

            <TextInput
              placeholder="Título de la colección"
              placeholderTextColor="rgba(255,255,255,0.5)"
              style={[styles.input, { width: "100%", marginTop: 12 }]}
              value={newCollectionTitle}
              onChangeText={setNewCollectionTitle}
            />

            <View style={{ flexDirection: "row", gap: 12, marginTop: 12 }}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: "rgba(255,255,255,0.08)" }]} onPress={() => { setCreateCollectionModalVisible(false); }}>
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
        icon={
          <Feather
            name="check-circle"
            size={54}
            color={COLORS.primary ?? "#1DB954"}
          />
        }
        title="¡Canción subida!"
        message="Tu canción fue subida con éxito."
        buttonText="Continuar"
        coverUri={
          assocType === "single"
            ? newCollectionCover?.uri
            : userCollections.find((c) => c.id === selectedCollectionId)?.cover
        }
        onClose={() => {
          setSuccessModal(false);
          router.back();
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
    alignItems: "flex-start",
    marginBottom: 16,
    backgroundColor: '#1a0b2e',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 3,
    borderLeftColor: "#6024C0",
    borderWidth: 1,
    borderColor: "rgba(96, 36, 192, 0.2)",
  },
  summaryLabel: {
    color: "#999",
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
    fontWeight: '500',
  },
  summaryValue: {
    color: "#fff",
    fontSize: 15,
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#6024C0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  contentContainer: {
    flex: 1,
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
    backgroundColor: "#1a0b2e",
    borderRadius: 22,
    padding: 24,
    alignItems: "center",
    width: "90%",
    maxWidth: 350,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    borderWidth: 2,
    borderColor: "#6024C0",
  },
  modalBtn: {
    marginTop: 12,
    backgroundColor: "#6024C0",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 20,
    alignItems: "center",
    shadowColor: "#6024C0",
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  squarePreview: {
    width: 100,
    height: 100,
    borderRadius: 12,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.05)",
  },
  squareImage: {
    width: 100,
    height: 100,
    resizeMode: "cover",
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
  uploadArea: {
    height: 200,
    backgroundColor: "rgba(255,255,255,0.03)",
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.1)",
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  uploadAreaActive: {
    borderColor: COLORS.primary ?? "#1DB954",
    backgroundColor: "rgba(29,185,84,0.05)",
  },
  fileInfoCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
  },
});
