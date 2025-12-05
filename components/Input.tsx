import React, { useState } from "react";
import { View, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import AppText from "./AppText";
import { Feather } from "@expo/vector-icons";
import { isValidEmail, isValidName, isValidPassword } from "../utils/validation";

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: "email-address" | "default";
  validationType?: "email" | "password" | "name" | "username" | "none";
  isUsernameAvailable?: boolean;
  usernameError?: string;
  helperText?: string | React.ReactNode;
  error?: string;
  isValidUsername?: (username: string) => boolean;
  textAlign?: "left" | "center" | "right";
};

export default function Input({
  value,
  onChangeText,
  placeholder,
  keyboardType = "default",
  validationType = "password",
  isUsernameAvailable,
  usernameError,
  helperText,
  error,
  isValidUsername = () => false,
  textAlign = "left",
}: Props) {
  const [showPassword, setShowPassword] = useState(false);

  let valid = false;
  if (validationType === "email") valid = isValidEmail(value);
  else if (validationType === "password") valid = isValidPassword(value);
  else if (validationType === "name") valid = isValidName(value);
  else if (validationType === "username") valid = isValidUsername(value) && isUsernameAvailable !== false;
  else if (validationType === "none") valid = true;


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
  } else if (error != null) {
    helper = error;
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
            { textAlign: textAlign },
          ]}
          placeholder={placeholder}
          placeholderTextColor="#ccc"
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          autoCapitalize={validationType === "email" ? "none" : "sentences"}
          secureTextEntry={validationType === "password" && !showPassword}
          textAlign={textAlign}
        />
        {/* Check */}
        {validationType != "password" && validationType != "none" && valid && (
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