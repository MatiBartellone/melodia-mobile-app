import React, { useState } from "react";
import { View, ScrollView, TextInput, TouchableOpacity, StyleSheet, Image, ActivityIndicator, Alert } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import catalogService from "@/services/catalogService";

export default function ReviewScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const type = params.type as string;
  const initialData = params.suggestion ? JSON.parse(params.suggestion as string) : {};

  const [title, setTitle] = useState(initialData.title || "");
  const [artists, setArtists] = useState(initialData.primary_artists?.join(", ") || "");
  const [genres, setGenres] = useState(initialData.genres?.join(", ") || "");
  const [description, setDescription] = useState(initialData.description || "");
  const [releaseDate, setReleaseDate] = useState(initialData.release_date || "");
  
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [isGeneratingCover, setIsGeneratingCover] = useState(false);

  const handleGenerateCover = async () => {
    if (!title && !description) {
      Alert.alert("Falta información", "Ingresa un título o descripción para generar la portada.");
      return;
    }
    
    setIsGeneratingCover(true);
    try {
      const prompt = `Cover art for a ${type} titled "${title}". Genre: ${genres}. Mood: ${initialData.moods?.join(", ") || "generic"}. Description: ${description}`;
      const url = await catalogService.generateCover(prompt);
      setCoverUrl(url);
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "No se pudo generar la portada.");
    } finally {
      setIsGeneratingCover(false);
    }
  };

  const handleConfirm = () => {
    // Prepare data for the next screen
    const data = {
      ...initialData,
      title,
      primary_artists: artists.split(",").map((s: string) => s.trim()).filter(Boolean),
      genres: genres.split(",").map((s: string) => s.trim()).filter(Boolean),
      description,
      release_date: releaseDate,
      cover_url: coverUrl, // Pass the generated cover URL (local blob URI)
    };

    if (type === "song") {
      router.push({
        pathname: "/(tabs)/create/upload-song",
        params: { initialData: JSON.stringify(data) },
      });
    } else {
      router.push({
        pathname: "/(tabs)/create/create-collection",
        params: { initialData: JSON.stringify(data) },
      });
    }
  };

  return (
    <View style={styles.container}>
      <HeaderAlt title="Revisar y Confirmar" transparent />
      <ScrollView contentContainerStyle={styles.content}>
        
        {/* Cover Generation Section */}
        <View style={styles.coverSection}>
            {coverUrl ? (
                <Image source={{ uri: coverUrl }} style={styles.coverImage} />
            ) : (
                <View style={styles.placeholderCover}>
                    <AppText style={{ color: "#666" }}>Sin Portada</AppText>
                </View>
            )}
            
            <TouchableOpacity 
                style={styles.generateBtn} 
                onPress={handleGenerateCover}
                disabled={isGeneratingCover}
            >
                {isGeneratingCover ? (
                    <ActivityIndicator color="#fff" size="small" />
                ) : (
                    <AppText weight="bold" style={styles.generateBtnText}>
                        {coverUrl ? "Regenerar Portada (IA)" : "Generar Portada (IA)"}
                    </AppText>
                )}
            </TouchableOpacity>
        </View>

        <AppText style={styles.label}>Título</AppText>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder="Título"
          placeholderTextColor="#aaa"
        />

        <AppText style={styles.label}>Artistas (separados por coma)</AppText>
        <TextInput
          style={styles.input}
          value={artists}
          onChangeText={setArtists}
          placeholder="Artistas"
          placeholderTextColor="#aaa"
        />
        {initialData.collaborators && initialData.collaborators.length > 0 && (
          <View style={{ marginTop: 8, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <AppText style={{ color: "#aaa", fontSize: 12, width: "100%" }}>Sugeridos por IA:</AppText>
            {initialData.collaborators.map((collab: string, idx: number) => (
              <TouchableOpacity 
                key={idx} 
                style={styles.suggestionChip}
                onPress={() => {
                  const current = artists ? artists.split(",").map((s: string) => s.trim()) : [];
                  if (!current.includes(collab)) {
                    setArtists([...current, collab].join(", "));
                  }
                }}
              >
                <AppText style={{ color: "#fff", fontSize: 12 }}>+ {collab}</AppText>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <AppText style={styles.label}>Géneros (separados por coma)</AppText>
        <TextInput
          style={styles.input}
          value={genres}
          onChangeText={setGenres}
          placeholder="Géneros"
          placeholderTextColor="#aaa"
        />
        
        <AppText style={styles.label}>Fecha de Lanzamiento (YYYY-MM-DD)</AppText>
        <TextInput
          style={styles.input}
          value={releaseDate}
          onChangeText={setReleaseDate}
          placeholder="Ej: 2025-12-25"
          placeholderTextColor="#aaa"
        />

        {type === "collection" && (
          <>
            <AppText style={styles.label}>Descripción</AppText>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder="Descripción"
              placeholderTextColor="#aaa"
              multiline
            />
          </>
        )}

        <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
          <AppText weight="bold" style={styles.confirmBtnText}>
            Confirmar y Continuar
          </AppText>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 20,
    paddingBottom: 150, // Added padding for player overlap
  },
  coverSection: {
      alignItems: 'center',
      marginBottom: 20,
  },
  coverImage: {
      width: 200,
      height: 200,
      borderRadius: 12,
      marginBottom: 16,
      backgroundColor: '#333',
  },
  placeholderCover: {
      width: 200,
      height: 200,
      borderRadius: 12,
      backgroundColor: 'rgba(255,255,255,0.05)',
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 16,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.1)',
  },
  generateBtn: {
      backgroundColor: 'rgba(138, 43, 226, 0.2)',
      paddingHorizontal: 20,
      paddingVertical: 10,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: '#8A2BE2',
  },
  generateBtnText: {
      color: '#8A2BE2',
      fontSize: 14,
  },
  label: {
    color: "#ccc",
    marginBottom: 8,
    marginTop: 16,
    fontSize: 14,
  },
  input: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    padding: 16,
    color: "#fff",
    fontSize: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: "top",
  },
  confirmBtn: {
    backgroundColor: "#8A2BE2",
    padding: 18,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 32,
    marginBottom: 40,
  },
  confirmBtnText: {
    color: "#fff",
    fontSize: 18,
  },
  suggestionChip: {
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
});
