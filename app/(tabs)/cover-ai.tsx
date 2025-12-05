import { useState, useRef } from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Image,
  Keyboard,
  TouchableWithoutFeedback,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS } from "@/constants/colors";
import AppText from "@/components/AppText";
import BreathingCircle from "@/components/ui/BreathingCircle";
import BottomSheetModal from "@/components/modals/BottomSheetModal";
import { Feather } from "@expo/vector-icons";
import { catalogService } from "@/services/catalogService";
import coverAIService from "@/services/coverAIService";
import { usePlayerManager } from "@/hooks/usePlayerManager";
import type { Song } from "@/types/song";

interface Voice {
  id: string;
  name: string;
  artist: string;
  imageUrl: string;
}

const ARTIST_VOICES: Voice[] = [
  {
    id: "gustavo_cerati",
    name: "Gustavo Cerati",
    artist: "Soda Stereo",
    imageUrl:
      "https://res.cloudinary.com/dwcmmuocf/image/upload/v1764706353/collections/692f4830cca6222a07392d75/cover-d289e2cb-080d-4fda-a0cb-98c0eb28bc40.jpg",
  },
  {
    id: "freddy_mercury",
    name: "Freddy Mercury",
    artist: "Queen",
    imageUrl:
      "https://res.cloudinary.com/dwcmmuocf/image/upload/v1764267568/collections/692896258888c47152e1ee27/cover-4cd1cba6-bf65-4940-8c6a-2d03d3cf43fb.jpg",
  },
  {
    id: "homero_simpson",
    name: "Homero Simpson",
    artist: "Los Simpsons",
    imageUrl:
      "https://res.cloudinary.com/dwcmmuocf/image/upload/v1764267669/collections/692896948888c47152e1ee28/cover-10cf7999-30db-40ba-b9bc-fb75d24ef9bc.jpg",
  },
  {
    id: "michael_jackson",
    name: "Michael Jackson",
    artist: "Michael Jackson",
    imageUrl:
      "https://res.cloudinary.com/dwcmmuocf/image/upload/v1764706394/collections/692f4859cca6222a07392d76/cover-703ba310-be4f-4cac-9f12-6cd447fb5127.jpg",
  },
];

export default function CoverAIScreen() {
  const insets = useSafeAreaInsets();
  const { playSongById } = usePlayerManager();
  const scrollViewRef = useRef<ScrollView>(null);
  const [selectedVoice, setSelectedVoice] = useState<Voice | null>(null);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Song[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showVoiceDropdown, setShowVoiceDropdown] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [resultData, setResultData] = useState<{
    isNew: boolean;
    songId: string;
    message: string;
  } | null>(null);

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const results = await catalogService.searchCatalog(
        query,
        "song",
        undefined,
        { state: "Publicado" }
      );
      const songs = results?.items || [];
      // Filtrar canciones de Melodia AI
      const filteredSongs = songs.filter(
        (song: Song) =>
          !song.artists_names?.includes("Melodia AI") &&
          song.artist !== "Melodia AI"
      );
      setSearchResults(filteredSongs);
    } catch (error) {
      console.error("Error searching songs:", error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSongSelect = (song: Song) => {
    setSelectedSong(song);
    setSearchResults([]);
    setSearchQuery("");
  };

  const handleGenerate = async () => {
    if (!selectedVoice || !selectedSong) return;

    setIsGenerating(true);
    try {
      const response = await coverAIService.generateCover(
        selectedVoice.id,
        selectedSong.id
      );

      // Si is_new es false y no hay cover_id, usar el ID mock
      const songIdToPlay =
        !response.is_new && !response.cover_id
          ? "69173dff7b3f3d0a24d36a75"
          : response.cover_id;

      setResultData({
        isNew: response.is_new,
        songId: songIdToPlay,
        message: response.message,
      });
      setShowResultModal(true);
    } catch (error) {
      console.error("Error generando cover:", error);
      setResultData({
        isNew: false,
        songId: "",
        message:
          "Hubo un problema al generar el cover. Por favor, inténtalo de nuevo.",
      });
      setShowResultModal(true);
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePlayCover = async () => {
    if (!resultData?.songId) return;

    setShowResultModal(false);
    try {
      // Reproducir la canción
      await playSongById(resultData.songId, "cover-ai");

      // Obtener la metadata de la canción para encontrar su collection_id
      const songMetadata = await catalogService.getSongById(resultData.songId);

      if (songMetadata?.collection_id) {
        // Navegar a la pantalla del álbum
        router.push({
          pathname: "/(tabs)/collection/[collection_id]",
          params: { collection_id: songMetadata.collection_id },
        });
      }
    } catch (error) {
      console.error("Error al reproducir o navegar:", error);
    }
  };

  const canGenerate = selectedVoice && selectedSong && !isGenerating;

  return (
    <LinearGradient
      colors={[COLORS.secondary, COLORS.primary, COLORS.background]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.gradient}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <AppText weight="bold" style={styles.headerTitle}>
          Cover AI
        </AppText>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.content}
        contentContainerStyle={[
          styles.contentContainer,
          { paddingBottom: insets.bottom + 120 }, // Espacio para el playerBar y el botón
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* Breathing Circle */}
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.circleSection}>
            <BreathingCircle size={220} color="#fff" />
          </View>
        </TouchableWithoutFeedback>

        {/* Song Selection */}
        <View style={styles.section}>
          <AppText weight="bold" style={styles.sectionTitle}>
            1. Busca una canción
          </AppText>

          {!selectedSong ? (
            <>
              {/* Search Input */}
              <View style={styles.searchContainer}>
                <Feather
                  name="search"
                  size={20}
                  color={COLORS.textSecondary}
                  style={styles.searchIcon}
                />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Buscar canción..."
                  placeholderTextColor={COLORS.textSecondary}
                  value={searchQuery}
                  onChangeText={handleSearch}
                />
                {isSearching && (
                  <ActivityIndicator size="small" color={COLORS.secondary} />
                )}
              </View>

              {/* Search Results */}
              {searchResults.length > 0 && (
                <View style={styles.searchResults}>
                  {searchResults.map((song) => (
                    <TouchableOpacity
                      key={song.id}
                      style={styles.searchResultItem}
                      onPress={() => handleSongSelect(song)}
                    >
                      {/* Imagen del cover */}
                      {song.cover_url ? (
                        <Image
                          source={{ uri: song.cover_url }}
                          style={styles.resultCoverImage}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.resultCoverPlaceholder}>
                          <Feather
                            name="music"
                            size={18}
                            color={COLORS.textSecondary}
                          />
                        </View>
                      )}

                      {/* Detalles de la canción */}
                      <View style={styles.resultDetails}>
                        <AppText weight="medium" style={styles.resultTitle}>
                          {song.title}
                        </AppText>
                        <AppText style={styles.resultArtist}>
                          {song.artist || "Artista desconocido"}
                        </AppText>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </>
          ) : (
            /* Selected Song */
            <TouchableOpacity style={styles.songSelector} activeOpacity={1}>
              <View style={styles.selectedSongRow}>
                {selectedSong.cover_url ? (
                  <Image
                    source={{ uri: selectedSong.cover_url }}
                    style={styles.songCoverImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.songCoverPlaceholder}>
                    <Feather
                      name="music"
                      size={18}
                      color={COLORS.textSecondary}
                    />
                  </View>
                )}
                <View style={styles.songInfo}>
                  <AppText weight="medium" style={styles.songNameText}>
                    {selectedSong.title}
                  </AppText>
                  <AppText style={styles.songArtistText}>
                    {selectedSong.artist || "Artista desconocido"}
                  </AppText>
                </View>
              </View>
              <TouchableOpacity onPress={() => setSelectedSong(null)}>
                <Feather name="x" size={20} color="#fff" />
              </TouchableOpacity>
            </TouchableOpacity>
          )}
        </View>

        {/* Voice Selection */}
        <View style={styles.section}>
          <AppText weight="bold" style={styles.sectionTitle}>
            2. Selecciona una voz
          </AppText>

          {/* Voice Dropdown */}
          <TouchableOpacity
            style={styles.voiceSelector}
            onPress={() => setShowVoiceDropdown(!showVoiceDropdown)}
            activeOpacity={0.8}
          >
            {selectedVoice ? (
              <View style={styles.selectedVoiceRow}>
                <View style={styles.voiceImageContainer}>
                  <Image
                    source={{ uri: selectedVoice.imageUrl }}
                    style={styles.voiceImage}
                    resizeMode="cover"
                  />
                </View>
                <AppText weight="medium" style={styles.voiceNameText}>
                  {selectedVoice.name}
                </AppText>
              </View>
            ) : (
              <View style={styles.placeholderRow}>
                <Feather name="mic" size={20} color={COLORS.textSecondary} />
                <AppText style={styles.placeholderText}>
                  Selecciona un artista/personaje
                </AppText>
              </View>
            )}
            <Feather
              name={showVoiceDropdown ? "chevron-up" : "chevron-down"}
              size={20}
              color="#fff"
            />
          </TouchableOpacity>

          {/* Dropdown List */}
          {showVoiceDropdown && (
            <View style={styles.voiceDropdown}>
              {ARTIST_VOICES.map((voice) => (
                <TouchableOpacity
                  key={voice.id}
                  style={[
                    styles.voiceOption,
                    selectedVoice?.id === voice.id &&
                      styles.voiceOptionSelected,
                  ]}
                  onPress={() => {
                    setSelectedVoice(voice);
                    setShowVoiceDropdown(false);
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.voiceImageContainer}>
                    <Image
                      source={{ uri: voice.imageUrl }}
                      style={styles.voiceImage}
                      resizeMode="cover"
                    />
                  </View>
                  <AppText weight="medium" style={styles.voiceNameText}>
                    {voice.name}
                  </AppText>
                  {selectedVoice?.id === voice.id && (
                    <Feather name="check" size={20} color={COLORS.secondary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Generate Button */}
        <TouchableOpacity
          style={[
            styles.generateButton,
            !canGenerate && styles.generateButtonDisabled,
          ]}
          onPress={handleGenerate}
          disabled={!canGenerate}
          activeOpacity={0.8}
        >
          {isGenerating ? (
            <>
              <ActivityIndicator size="small" color={COLORS.background} />
              <AppText weight="bold" style={styles.generateButtonText}>
                Generando...
              </AppText>
            </>
          ) : (
            <>
              <Feather name="play-circle" size={24} color={COLORS.background} />
              <AppText weight="bold" style={styles.generateButtonText}>
                Generar Cover
              </AppText>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Modal de Resultado */}
      <BottomSheetModal
        visible={showResultModal}
        onClose={() => setShowResultModal(false)}
      >
        <View style={styles.modalContent}>
          {/* Ícono */}
          <View style={styles.modalIconContainer}>
            <Feather
              name={resultData?.isNew ? "clock" : "check-circle"}
              size={48}
              color={COLORS.secondary}
            />
          </View>

          {/* Título */}
          <AppText weight="bold" style={styles.modalTitle}>
            {resultData?.isNew ? "¡Cover en proceso!" : "¡Cover encontrado!"}
          </AppText>

          {/* Mensaje */}
          <AppText style={styles.modalMessage}>
            {resultData?.isNew
              ? "Tu canción está siendo procesada y estará lista en unos minutos."
              : "Tu canción ya está disponible para escuchar."}
          </AppText>

          {/* Botones */}
          <View style={styles.modalButtons}>
            {!resultData?.isNew && (
              <>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonSecondary]}
                  onPress={() => setShowResultModal(false)}
                >
                  <AppText
                    weight="medium"
                    style={styles.modalButtonTextSecondary}
                  >
                    Cancelar
                  </AppText>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonPrimary]}
                  onPress={handlePlayCover}
                >
                  <Feather name="play" size={18} color={COLORS.background} />
                  <AppText weight="bold" style={styles.modalButtonTextPrimary}>
                    Escuchar
                  </AppText>
                </TouchableOpacity>
              </>
            )}
            {resultData?.isNew && (
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.modalButtonPrimary,
                  { flex: 1 },
                ]}
                onPress={() => setShowResultModal(false)}
              >
                <AppText weight="bold" style={styles.modalButtonTextPrimary}>
                  Entendido
                </AppText>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </BottomSheetModal>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 20,
    color: "#fff",
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 16,
    flexGrow: 1,
  },
  circleSection: {
    alignItems: "center",
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    color: "#fff",
    marginBottom: 16,
  },
  voiceSelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: "transparent",
    marginBottom: 20,
  },
  selectedVoiceRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  placeholderRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  placeholderText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginLeft: 12,
  },
  voiceImageContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
    backgroundColor: "#fff",
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.2)",
    overflow: "hidden",
  },
  voiceImage: {
    width: "100%",
    height: "100%",
  },
  voiceInfo: {
    flex: 1,
  },
  voiceNameText: {
    fontSize: 16,
    color: "#fff",
    flex: 1,
  },
  voiceDropdown: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 12,
    marginTop: 8,
    overflow: "hidden",
  },
  voiceOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
  },
  voiceOptionSelected: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: "#fff",
  },
  songSelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: "transparent",
  },
  selectedSongRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  songCoverImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: 12,
  },
  songCoverPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  songInfo: {
    flex: 1,
  },
  songNameText: {
    fontSize: 16,
    color: "#fff",
    marginBottom: 4,
  },
  songArtistText: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.7)",
  },
  searchResults: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 12,
    overflow: "hidden",
    marginTop: 12,
  },
  searchResultItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
  },
  resultCoverImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: 12,
  },
  resultCoverPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  resultDetails: {
    flex: 1,
  },
  resultTitle: {
    fontSize: 15,
    color: "#fff",
    marginBottom: 4,
  },
  resultArtist: {
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.6)",
  },
  generateButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    borderRadius: 30,
    paddingVertical: 16,
    paddingHorizontal: 32,
    marginTop: 24,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  generateButtonDisabled: {
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    shadowOpacity: 0.1,
  },
  generateButtonText: {
    fontSize: 18,
    color: COLORS.background,
    marginLeft: 12,
  },
  modalContent: {
    paddingVertical: 8,
  },
  modalIconContainer: {
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 22,
    color: "#fff",
    textAlign: "center",
    marginBottom: 12,
  },
  modalMessage: {
    fontSize: 15,
    color: "rgba(255, 255, 255, 0.8)",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 22,
  },
  modalButtons: {
    flexDirection: "row",
    gap: 12,
  },
  modalButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  modalButtonPrimary: {
    backgroundColor: "#fff",
  },
  modalButtonSecondary: {
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  modalButtonTextPrimary: {
    fontSize: 16,
    color: COLORS.background,
  },
  modalButtonTextSecondary: {
    fontSize: 16,
    color: "#fff",
  },
});
