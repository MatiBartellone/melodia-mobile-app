import React, { useState } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
  Text,
} from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import * as DocumentPicker from "expo-document-picker";
import { useRouter } from "expo-router";

/**
 * UploadSong.tsx
 * Reemplaza el archivo problemático por este. Importa explícitamente StyleSheet.
 */

export default function UploadSong() {
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [file, setFile] = useState<any>(null);
  const router = useRouter();

  const pickFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: "audio/*",
      });
      if (res.type === "success") {
        setFile(res);
      }
    } catch (err) {
      Alert.alert("Error", "No se pudo seleccionar el archivo");
    }
  };

  const handleUpload = async () => {
    if (!title || !file) {
      Alert.alert("Faltan datos", "Completa título y selecciona un archivo");
      return;
    }

    // Placeholder: integra aquí tu lógica real de subida (S3, Firebase, API)
    Alert.alert("Subida", "Canción subida (placeholder). Integra tu backend.");
    router.back();
  };

  return (
    <View style={styles.container}>
      <AppText weight="bold" style={styles.heading}>
        Subir canción
      </AppText>

      <TextInput
        placeholder="Título"
        placeholderTextColor="rgba(255,255,255,0.5)"
        style={styles.input}
        value={title}
        onChangeText={setTitle}
      />

      <TextInput
        placeholder="Artista"
        placeholderTextColor="rgba(255,255,255,0.5)"
        style={styles.input}
        value={artist}
        onChangeText={setArtist}
      />

      <TouchableOpacity
        style={styles.selectBtn}
        onPress={pickFile}
        activeOpacity={0.85}
      >
        <AppText weight="bold">
          {file ? `Archivo: ${file.name ?? file.uri}` : "Seleccionar archivo"}
        </AppText>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.primaryBtn}
        onPress={handleUpload}
        activeOpacity={0.85}
      >
        <AppText weight="bold" style={{ color: "#fff" }}>
          Subir
        </AppText>
      </TouchableOpacity>

      <Text style={styles.note}>
        Tip: permite mp3, wav, flac. Valida tamaño/calidad en backend.
      </Text>

      {/* Mostrar info simple del archivo seleccionado (debug friendly) */}
      {file ? (
        <View style={styles.fileInfo}>
          <Text style={styles.fileText}>Nombre: {file.name ?? file.uri}</Text>
          <Text style={styles.fileText}>
            Tamaño: {file.size ? `${file.size} bytes` : "desconocido"}
          </Text>
          <Text style={styles.fileText}>Tipo: {file.mimeType ?? file.type}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 8,
  },
  heading: {
    fontSize: 18,
    color: "#fff",
  },
  input: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    padding: 12,
    borderRadius: 8,
    color: "#fff",
    marginTop: 12,
  },
  selectBtn: {
    marginTop: 12,
    backgroundColor: "rgba(255,255,255,0.03)",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  primaryBtn: {
    marginTop: 18,
    backgroundColor: COLORS.primary ?? "#1DB954",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  note: {
    color: "rgba(255,255,255,0.5)",
    marginTop: 12,
    fontSize: 12,
  },
  fileInfo: {
    marginTop: 12,
    padding: 10,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.02)",
  },
  fileText: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 12,
    marginTop: 4,
  },
});
