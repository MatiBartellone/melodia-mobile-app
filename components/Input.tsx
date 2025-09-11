import React, { useState } from "react";
import { View, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import AppText from "./AppText";
import { Feather } from "@expo/vector-icons";

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: "email-address" | "default";
  validationType?: "email" | "password" | "name" | "username";
  isUsernameAvailable?: boolean;
  usernameError?: string;
  helperText?: string | React.ReactNode;
  showHelperError?: boolean;
};

function isValidName(name: string) {
  return /^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]+$/.test(name.trim()) && name.trim().length > 0;
}

function isValidUsername(username: string) {
  return /^[a-zA-Z0-9_]{3,20}$/.test(username);
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPassword(password: string) {
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(password);
}

export default function Input({
  value,
  onChangeText,
  placeholder,
  keyboardType = "default",
  validationType = "password",
  isUsernameAvailable,
  usernameError,
  helperText,
  showHelperError = false,
}: Props) {
  const [showPassword, setShowPassword] = useState(false);

  let valid = false;
  if (validationType === "email") valid = isValidEmail(value);
  else if (validationType === "password") valid = isValidPassword(value);
  else if (validationType === "name") valid = isValidName(value);
  else if (validationType === "username") valid = isValidUsername(value) && isUsernameAvailable !== false;

  // Helper o error
  let helper = helperText;
  let helperColor = "#ccc";
  if (validationType === "username" && usernameError) {
    helper = usernameError;
    helperColor = "#FF5A5F";
  } else if (value.length > 0 && !valid && validationType === "username") {
    helper = "Nombre de usuario inválido o no disponible.";
    helperColor = "#FF5A5F";
  } else if (value.length > 0 && !valid && validationType === "name") {
    helper = "Solo se permiten letras y espacios.";
    helperColor = "#FF5A5F";
  } else if (showHelperError) {
    helperColor = "#FF5A5F";
  }

  return (
    <View style={{ width: "100%", alignItems: "center" }}>
      <View style={styles.inputWrapper}>
        <TextInput
          style={[
            styles.input,
            { opacity: value ? 1 : 0.5 },
            { fontFamily: "CircularStd-Book" },
          ]}
          placeholder={placeholder}
          placeholderTextColor="#ccc"
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          autoCapitalize={validationType === "email" ? "none" : "sentences"}
          secureTextEntry={validationType === "password" && !showPassword}
        />
        {/* Check */}
        {validationType != "password" && valid && (
          <Feather name="check" size={22} color="#fff" style={styles.checkIcon} />
        )}
        {/* Ojo solo para password */}
        {validationType === "password" && (
          <TouchableOpacity
            style={styles.eyeIcon}
            onPress={() => setShowPassword((prev) => !prev)}
            activeOpacity={0.7}
          >
            <Feather name={showPassword ? "eye" : "eye-off"} size={20} color="#fff" />
          </TouchableOpacity>
        )}
      </View>
      <View style={{ height: 10 }} />
      <AppText style={[styles.helper, { color: helperColor }]}>{helper}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  inputWrapper: {
    width: "100%",
    position: "relative",
    justifyContent: "center",
  },
  input: {
    width: "100%",
    height: 50,
    backgroundColor: "#717171",
    borderRadius: 4,
    paddingHorizontal: 16,
    color: "#fff",
    fontSize: 16,
    alignSelf: "center",
    paddingRight: 40,
  },
  checkIcon: {
    position: "absolute",
    right: 12,
    top: 14,
  },
  eyeIcon: {
    position: "absolute",
    right: 12,
    top: "22%",
    padding: 4,
  },
  helper: {
    fontSize: 11,
    width: "100%",
    textAlign: "left",
  },
});