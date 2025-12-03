import React, { useState } from "react";
import { View, ScrollView, TextInput, TouchableOpacity, StyleSheet, Image, ActivityIndicator, Alert, Modal } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import catalogService from "@/services/catalogService";
import { Feather } from "@expo/vector-icons";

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

  // Refine Logic
  const [refining, setRefining] = useState(false);
  const [showRefineModal, setShowRefineModal] = useState(false);
  const [refineSuggestions, setRefineSuggestions] = useState<any[]>([]);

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

  const handleRefine = async () => {
    if (!title) return;
    setRefining(true);
    try {
      // Construct prompt from current state
      const prompt = `Title: ${title}, Artist: ${artists}, Genre: ${genres}, Description: ${description}`;
      const suggestions = await catalogService.suggestMetadata(prompt, type);
      setRefineSuggestions(suggestions);
      setShowRefineModal(true);
    } catch (error) {
      Alert.alert("Error", "No se pudieron refinar las sugerencias.");
    } finally {
      setRefining(false);
    }
  };

  const applySuggestion = (item: any) => {
    setTitle(item.title || title);
    setArtists(item.primary_artists?.join(", ") || artists);
    setGenres(item.genres?.join(", ") || genres);
    setDescription(item.description || description);
    setReleaseDate(item.release_date || releaseDate);
    setShowRefineModal(false);
  };

  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async () => {
    setSubmitting(true);
    // Allow UI to update
    await new Promise(resolve => setTimeout(resolve, 100));
    
    try {
        // Prepare data for the next screen
        const data = {
          ...initialData,
          title,
          primary_artists: artists.split(",").map((s: string) => s.trim()).filter(Boolean),
          genres: genres.split(",").map((s: string) => s.trim()).filter(Boolean),
          description,
          release_date: releaseDate,
          cover_url: coverUrl, // Pass the generated cover URL (local file URI)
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
    } catch (error) {
        console.error(error);
        Alert.alert("Error", "Ocurrió un error al procesar los datos.");
    } finally {
        setSubmitting(false);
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

        <View style={styles.formSection}>
            <TouchableOpacity 
                style={styles.refineBtn} 
                onPress={handleRefine} 
                disabled={refining}
            >
                {refining ? (
                    <ActivityIndicator size="small" color="#fff" />
                ) : (
                    <>
                        <Feather name="refresh-cw" size={16} color="#fff" />
                        <AppText weight="bold" style={styles.refineBtnText}>Refinar Datos con IA</AppText>
                    </>
                )}
            </TouchableOpacity>

            <View style={styles.inputGroup}>
                <AppText style={styles.label}>Título</AppText>
                <TextInput
                  style={styles.input}
                  value={title}
                  onChangeText={setTitle}
                  placeholder="Título"
                  placeholderTextColor="#aaa"
                />
            </View>

            <View style={styles.inputGroup}>
                <AppText style={styles.label}>Artistas (separados por coma)</AppText>
                <TextInput
                  style={styles.input}
                  value={artists}
                  onChangeText={setArtists}
                  placeholder="Artistas"
                  placeholderTextColor="#aaa"
                />
                {initialData.collaborators && initialData.collaborators.length > 0 && (
                  <View style={{ marginTop: 12, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    <AppText style={{ color: "#aaa", fontSize: 12, width: "100%", marginBottom: 4 }}>Sugeridos por IA:</AppText>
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
            </View>

            <View style={styles.inputGroup}>
                <AppText style={styles.label}>Géneros (separados por coma)</AppText>
                <TextInput
                  style={styles.input}
                  value={genres}
                  onChangeText={setGenres}
                  placeholder="Géneros"
                  placeholderTextColor="#aaa"
                />
            </View>
            
            <View style={styles.inputGroup}>
                <AppText style={styles.label}>Fecha de Lanzamiento (YYYY-MM-DD)</AppText>
                <TextInput
                  style={styles.input}
                  value={releaseDate}
                  onChangeText={setReleaseDate}
                  placeholder="Ej: 2025-12-25"
                  placeholderTextColor="#aaa"
                />
            </View>

            {type === "collection" && (
              <View style={styles.inputGroup}>
                <AppText style={styles.label}>Descripción</AppText>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Descripción"
                  placeholderTextColor="#aaa"
                  multiline
                />
              </View>
            )}
        </View>

        <TouchableOpacity 
            style={[styles.confirmBtn, submitting && styles.confirmBtnDisabled]} 
            onPress={handleConfirm}
            disabled={submitting}
        >
          {submitting ? (
              <ActivityIndicator color="#fff" />
          ) : (
              <AppText weight="bold" style={styles.confirmBtnText}>
                Confirmar y Continuar
              </AppText>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Refine Modal */}
      <Modal visible={showRefineModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                    <AppText weight="bold" style={styles.modalTitle}>Opciones Refinadas</AppText>
                    <TouchableOpacity onPress={() => setShowRefineModal(false)}>
                        <Feather name="x" size={24} color="#fff" />
                    </TouchableOpacity>
                </View>
                <ScrollView>
                    {refineSuggestions.map((item, idx) => (
                        <TouchableOpacity key={idx} style={styles.modalItem} onPress={() => applySuggestion(item)}>
                            <AppText weight="bold" style={{color: '#fff'}}>{item.title}</AppText>
                            <AppText style={{color: '#aaa', fontSize: 12}}>{item.primary_artists?.join(", ")}</AppText>
                            <AppText style={{color: '#888', fontSize: 12, marginTop: 4}}>{item.description}</AppText>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 24,
    paddingBottom: 150,
  },
  coverSection: {
      alignItems: 'center',
      marginBottom: 32,
      paddingBottom: 24,
      borderBottomWidth: 1,
      borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  coverImage: {
      width: 220,
      height: 220,
      borderRadius: 16,
      marginBottom: 20,
      backgroundColor: '#333',
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
  },
  placeholderCover: {
      width: 220,
      height: 220,
      borderRadius: 16,
      backgroundColor: 'rgba(255,255,255,0.05)',
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 20,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.1)',
  },
  generateBtn: {
      backgroundColor: 'rgba(138, 43, 226, 0.15)',
      paddingHorizontal: 24,
      paddingVertical: 12,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: '#8A2BE2',
  },
  generateBtnText: {
      color: '#8A2BE2',
      fontSize: 15,
  },
  formSection: {
      gap: 24,
  },
  refineBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#333',
      paddingVertical: 12,
      borderRadius: 12,
      gap: 8,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: '#555',
  },
  refineBtnText: {
      color: '#fff',
      fontSize: 14,
  },
  inputGroup: {
      gap: 10,
  },
  label: {
    color: "#ddd",
    fontSize: 15,
    fontWeight: "600",
    marginLeft: 4,
  },
  input: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 14,
    padding: 18,
    color: "#fff",
    fontSize: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  textArea: {
    minHeight: 120,
    textAlignVertical: "top",
  },
  confirmBtn: {
    backgroundColor: "#8A2BE2",
    padding: 20,
    borderRadius: 18,
    alignItems: "center",
    marginTop: 40,
    marginBottom: 40,
    shadowColor: "#8A2BE2",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  confirmBtnDisabled: {
      opacity: 0.7,
  },
  confirmBtnText: {
    color: "#fff",
    fontSize: 18,
  },
  suggestionChip: {
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.8)',
      justifyContent: 'flex-end',
  },
  modalContent: {
      backgroundColor: '#1E1E1E',
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 24,
      maxHeight: '80%',
  },
  modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 24,
  },
  modalTitle: {
      color: '#fff',
      fontSize: 20,
  },
  modalItem: {
      backgroundColor: 'rgba(255,255,255,0.08)',
      padding: 20,
      borderRadius: 16,
      marginBottom: 16,
  },
});
