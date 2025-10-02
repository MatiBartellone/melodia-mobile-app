import React, { useState } from "react";
import {
  View,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
} from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { useRouter } from "expo-router";

export default function Schedule() {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const router = useRouter();

  const handleSchedule = () => {
    if (!date || !time) {
      Alert.alert("Faltan datos", "Selecciona fecha y hora");
      return;
    }

    // Integra la programación en tu backend
    Alert.alert(
      "Programado",
      `La colección se publicará el ${date} a las ${time}`
    );
    router.push("/crear");
  };

  return (
    <View style={{ flex: 1 }}>
      <AppText weight="bold" style={{ fontSize: 18, color: "#fff" }}>
        Programar colección
      </AppText>

      <TextInput
        placeholder="Fecha (YYYY-MM-DD)"
        placeholderTextColor="rgba(255,255,255,0.5)"
        style={styles.input}
        value={date}
        onChangeText={setDate}
      />
      <TextInput
        placeholder="Hora (HH:MM)"
        placeholderTextColor="rgba(255,255,255,0.5)"
        style={styles.input}
        value={time}
        onChangeText={setTime}
      />

      <TouchableOpacity
        style={styles.primaryBtn}
        onPress={handleSchedule}
        activeOpacity={0.85}
      >
        <AppText weight="bold" style={{ color: "#fff" }}>
          Programar
        </AppText>
      </TouchableOpacity>

      <AppText style={{ color: "rgba(255,255,255,0.5)", marginTop: 12 }}>
        Consejo: muestra zona horaria del usuario y valida en el backend.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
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
