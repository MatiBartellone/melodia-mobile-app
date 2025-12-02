import React, { useState } from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS } from "@/constants/colors";
import AppText from "@/components/AppText";
import BreathingCircle from "@/components/ui/BreathingCircle";
import { Feather } from "@expo/vector-icons";
import { catalogService } from "@/services/catalogService";
import type { Song } from "@/types/song";

interface Voice {
  id: string;
  name: string;
  artist: string;
  imageUrl: string;
}

const ARTIST_VOICES: Voice[] = [
  {
    id: "1",
    name: "Freddie Mercury",
    artist: "Queen",
    imageUrl: "https://www.google.com/url?sa=i&url=https%3A%2F%2Frevistaiconica.com%2Fbohemian-rhapsody-la-historia-de-freddie-mercury%2F&psig=AOvVaw2OFp4O38Kccm1sUGRi4VjP&ust=1764733632849000&source=images&cd=vfe&opi=89978449&ved=0CBUQjRxqFwoTCODFmOSCnpEDFQAAAAAdAAAAABAE",
  },
  {
    id: "2",
    name: "Peppa Pig",
    artist: "Peppa Pig",
    imageUrl: "https://upload.wikimedia.org/wikipedia/en/thumb/6/6f/Peppa_Pig_logo.svg/1200px-Peppa_Pig_logo.svg.png",
  },
  {
    id: "3",
    name: "SpongeBob",
    artist: "SpongeBob SquarePants",
    imageUrl: "https://upload.wikimedia.org/wikipedia/en/thumb/3/3b/SpongeBob_SquarePants_character.svg/1200px-SpongeBob_SquarePants_character.svg.png",
  },
  {
    id: "4",
    name: "Frank Sinatra",
    artist: "Frank Sinatra",
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/af/Frank_Sinatra_%2757.jpg/800px-Frank_Sinatra_%2757.jpg",
  },
];

export default function CoverAIScreen() {
  const insets = useSafeAreaInsets();
  const [selectedVoice, setSelectedVoice] = useState<Voice | null>(null);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Song[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showVoiceDropdown, setShowVoiceDropdown] = useState(false);

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const results = await catalogService.searchCatalog(query, "song", undefined, { state: "Publicado" });
      const songs = results?.items || [];
      setSearchResults(songs);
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

  const handleGenerate = () => {
    if (!selectedVoice || !selectedSong) return;
    
    setIsGenerating(true);
    // TODO: Implementar llamada al servicio de cover
    setTimeout(() => {
      setIsGenerating(false);
      // Mostrar resultado o navegar a otra pantalla
    }, 3000);
  };

  const canGenerate = selectedVoice && selectedSong && !isGenerating;

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      <LinearGradient
        colors={[COLORS.secondary, COLORS.primary, COLORS.background]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.gradient}
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Feather name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>
          <AppText weight="bold" style={styles.headerTitle}>
            Cover AI
          </AppText>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={[
            styles.contentContainer,
            { paddingBottom: insets.bottom + 180 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Breathing Circle */}
          <View style={styles.circleSection}>
            <BreathingCircle size={180} color="#fff" />
            <AppText weight="bold" style={styles.circleLabel}>
              {isGenerating ? "Generando cover..." : "Tu cover estará aquí"}
            </AppText>
          </View>

          {/* Voice Selection */}
          <View style={styles.section}>
            <AppText weight="bold" style={styles.sectionTitle}>
              1. Selecciona una voz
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
                      selectedVoice?.id === voice.id && styles.voiceOptionSelected,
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

          {/* Song Selection */}
          <View style={styles.section}>
            <AppText weight="bold" style={styles.sectionTitle}>
              2. Busca una canción
            </AppText>
            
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

            {/* Selected Song */}
            {selectedSong && (
              <View style={styles.selectedSong}>
                <View style={styles.songInfo}>
                  <Feather name="music" size={20} color={COLORS.secondary} />
                  <View style={styles.songDetails}>
                    <AppText weight="medium" style={styles.songTitle}>
                      {selectedSong.title}
                    </AppText>
                    <AppText style={styles.songArtist}>
                      {selectedSong.artists_names?.join(", ")}
                    </AppText>
                  </View>
                </View>
                <TouchableOpacity onPress={() => setSelectedSong(null)}>
                  <Feather name="x" size={20} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>
            )}

            {/* Search Results */}
            {searchResults.length > 0 && (
              <View style={styles.searchResults}>
                {searchResults.map((song) => (
                  <TouchableOpacity
                    key={song.id}
                    style={styles.searchResultItem}
                    onPress={() => handleSongSelect(song)}
                  >
                    <Feather
                      name="music"
                      size={18}
                      color={COLORS.textSecondary}
                      style={{ marginRight: 12 }}
                    />
                    <View style={{ flex: 1 }}>
                      <AppText weight="medium" style={styles.resultTitle}>
                        {song.title}
                      </AppText>
                      <AppText style={styles.resultArtist}>
                        {song.artists_names?.join(", ")}
                      </AppText>
                    </View>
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
      </LinearGradient>
    </KeyboardAvoidingView>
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
    paddingBottom: 16,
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
  },
  circleSection: {
    alignItems: "center",
    paddingVertical: 40,
  },
  circleLabel: {
    fontSize: 16,
    color: "#fff",
    marginTop: 24,
    opacity: 0.9,
  },
  section: {
    marginBottom: 0,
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
    marginBottom: 16,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: "#fff",
  },
  selectedSong: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  songInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  songDetails: {
    marginLeft: 12,
    flex: 1,
  },
  songTitle: {
    fontSize: 16,
    color: "#fff",
    marginBottom: 4,
  },
  songArtist: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.7)",
  },
  searchResults: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 12,
    overflow: "hidden",
  },
  searchResultItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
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
});
