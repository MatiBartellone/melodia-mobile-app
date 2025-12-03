import React, { useState } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import catalogService from "@/services/catalogService";

export default function FastCompleteInput() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [type, setType] = useState<"song" | "collection">("song");
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    try {
      const suggestions = await catalogService.suggestMetadata(prompt, type);
      // Navigate to selection screen with suggestions
      router.push({
        pathname: "/(tabs)/create/fast-complete/selection",
        params: {
          suggestions: JSON.stringify(suggestions),
          type,
          prompt,
        },
      });
    } catch (error: any) {
      console.error("Error generating metadata:", error);
      Alert.alert(
        "Algo salió mal",
        "No pudimos generar sugerencias. Vamos a intentarlo manualmente.",
        [
          {
            text: "Continuar",
            onPress: () => {
              const initialData = { title: prompt };
              if (type === "song") {
                router.push({
                  pathname: "/(tabs)/create/upload-song",
                  params: { initialData: JSON.stringify(initialData) },
                });
              } else {
                router.push({
                  pathname: "/(tabs)/create/create-collection",
                  params: { initialData: JSON.stringify(initialData) },
                });
              }
            },
          },
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <HeaderAlt title="Fast Complete" transparent />
      
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.content}
        >
          <View style={styles.typeSelector}>
            <TouchableOpacity
              style={[styles.typeBtn, type === "song" && styles.typeBtnActive]}
              onPress={() => setType("song")}
            >
              <Feather name="music" size={18} color={type === "song" ? "#fff" : "#aaa"} />
              <AppText style={[styles.typeText, type === "song" && styles.typeTextActive]}>
                Canción
              </AppText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.typeBtn, type === "collection" && styles.typeBtnActive]}
              onPress={() => setType("collection")}
            >
              <Feather name="disc" size={18} color={type === "collection" ? "#fff" : "#aaa"} />
              <AppText style={[styles.typeText, type === "collection" && styles.typeTextActive]}>
                Colección
              </AppText>
            </TouchableOpacity>
          </View>

          <View style={styles.inputContainer}>
            <AppText style={styles.label}>
              ¿Qué vas a subir hoy?
            </AppText>
            <TextInput
              style={styles.input}
              placeholder={type === "song" ? "Ej: Queen - Bohemian Rhapsody" : "Ej: Pink Floyd - Dark Side of the Moon"}
              placeholderTextColor="rgba(255,255,255,0.3)"
              value={prompt}
              onChangeText={setPrompt}
              multiline
              autoFocus
            />
            <AppText style={styles.hint}>
              Ingresá "Artista - Título" o una referencia rápida.
            </AppText>
          </View>

          <TouchableOpacity
            style={[styles.generateBtn, (!prompt.trim() || loading) && styles.generateBtnDisabled]}
            onPress={handleGenerate}
            disabled={!prompt.trim() || loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <AppText weight="bold" style={styles.generateBtnText}>
                  Generar con IA
                </AppText>
                <AppText style={styles.generateBtnEmoji}>✨</AppText>
              </>
            )}
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: "center",
  },
  typeSelector: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    padding: 4,
    marginBottom: 32,
  },
  typeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
  },
  typeBtnActive: {
    backgroundColor: "rgba(138, 43, 226, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(138, 43, 226, 0.5)",
  },
  typeText: {
    color: "#aaa",
    fontSize: 16,
  },
  typeTextActive: {
    color: "#fff",
    fontWeight: "bold",
  },
  inputContainer: {
    marginBottom: 32,
  },
  label: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 16,
    textAlign: "center",
  },
  input: {
    color: "#fff",
    fontSize: 20,
    textAlign: "center",
    padding: 16,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    minHeight: 100,
    textAlignVertical: "center",
  },
  hint: {
    color: "rgba(255,255,255,0.4)",
    textAlign: "center",
    marginTop: 12,
    fontSize: 14,
  },
  generateBtn: {
    backgroundColor: "#8A2BE2",
    paddingVertical: 18,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: "#8A2BE2",
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  generateBtnDisabled: {
    opacity: 0.5,
  },
  generateBtnText: {
    color: "#fff",
    fontSize: 18,
  },
  generateBtnEmoji: {
    fontSize: 20,
  },
});
