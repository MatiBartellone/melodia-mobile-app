import React, { useState } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
} from "react-native";
import AppText from "@/components/AppText";
import * as ImagePicker from "expo-image-picker";
import { COLORS } from "@/constants/colors";
import { useRouter } from "expo-router";

export default function CreateCollection() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [cover, setCover] = useState<any>(null);
  const router = useRouter();

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permiso requerido",
        "Permite acceso a fotos para seleccionar portada"
      );
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      quality: 0.8,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!res.canceled) setCover(res.assets[0]);
  };

  const handleCreate = async () => {
    if (!title) {
      Alert.alert("Faltan datos", "Ingresa un título para la colección");
      return;
    }

    // Aquí integra la creación en tu backend y persistencia

    Alert.alert(
      "Colección creada",
      "Placeholder — integra la API para crear la colección"
    );
    router.push("/crear");
  };

  return (
    <View style={{ flex: 1 }}>
      <AppText weight="bold" style={{ fontSize: 18, color: "#fff" }}>
        Crear colección
      </AppText>

      <TouchableOpacity
        onPress={pickImage}
        style={styles.coverPicker}
        activeOpacity={0.8}
      >
        {cover ? (
          <Image source={{ uri: cover.uri }} style={styles.coverImage} />
        ) : (
          <AppText style={{ color: "rgba(255,255,255,0.6)" }}>
            Seleccionar portada
          </AppText>
        )}
      </TouchableOpacity>

      <TextInput
        placeholder="Título"
        placeholderTextColor="rgba(255,255,255,0.5)"
        style={styles.input}
        value={title}
        onChangeText={setTitle}
      />
      <TextInput
        placeholder="Descripción (opcional)"
        placeholderTextColor="rgba(255,255,255,0.5)"
        style={[styles.input, { height: 100 }]}
        value={description}
        onChangeText={setDescription}
        multiline
      />

      <TouchableOpacity
        style={styles.primaryBtn}
        onPress={handleCreate}
        activeOpacity={0.85}
      >
        <AppText weight="bold" style={{ color: "#fff" }}>
          Crear colección
        </AppText>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  coverPicker: {
    marginTop: 12,
    height: 160,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.03)",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  coverImage: { width: "100%", height: "100%" },
  input: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    padding: 12,
    borderRadius: 8,
    color: "#fff",
    marginTop: 12,
  },
  primaryBtn: {
    marginTop: 18,
    backgroundColor: COLORS.primary ?? "#1DB954",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
});
