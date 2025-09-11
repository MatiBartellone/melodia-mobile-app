import React, { useState } from "react";
import {
  View,
  TextInput,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
} from "react-native";
import NextBtn from "./buttons/NextBtn";
import AppText from "./AppText";
import Input from "./Input"
import { Feather } from "@expo/vector-icons";

const { width } = Dimensions.get("window");

type Props = {
  label: string;
  placeholder?: string;
  helperText?: string | React.ReactNode;
  showHelperError?: boolean;
  buttonText?: string;
  onNext: (value: string) => void;
  keyboardType?: "email-address" | "default";
  value?: string;
  onChangeText?: (text: string) => void;
  hideNextBtn?: boolean;
  validationType?: "email" | "password" | "name" | "username";
  isUsernameAvailable?: boolean;
  usernameError?: string;
};

function isValidName(name: string) {
  return (
    /^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]+$/.test(name.trim()) && name.trim().length > 0
  );
}

function isValidUsername(username: string) {
  // Solo letras, números, guion bajo, 3-20 caracteres
  return /^[a-zA-Z0-9_]{3,20}$/.test(username);
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPassword(password: string) {
  // Al menos 8 caracteres, una mayúscula, una minúscula, un número y un caracter especial
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(
    password
  );
}

export default function InputContainer({
  label,
  placeholder,
  helperText,
  buttonText,
  showHelperError = false,
  onNext,
  keyboardType = "default",
  value: propValue = "",
  onChangeText,
  validationType = "password",
  isUsernameAvailable,
  usernameError,
  hideNextBtn = false,
}: Props) {
  const [value, setValue] = useState(propValue);
  const [showPassword, setShowPassword] = useState(false);
  const [showError, setShowError] = useState(false);

  let valid = false;
  if (validationType === "email") valid = isValidEmail(value);
  else if (validationType === "password") valid = isValidPassword(value);
  else if (validationType === "name") valid = isValidName(value);
  else if (validationType === "username")
    valid = isValidUsername(value) && isUsernameAvailable !== false;

  React.useEffect(() => {
    setValue(propValue);
  }, [propValue]);

  const handleNext = () => {
    if (!valid) {
      setShowError(true);
      return;
    }
    setShowError(false);
    onNext(value);
  };

  return (
    <View style={styles.container}>
      <AppText weight="bold" style={styles.label}>
        {label}
      </AppText>
      <View style={{ height: 10 }} />
      <Input
        value={value}
        onChangeText={(text) => {
          setValue(text);
          setShowError(false);
          if (onChangeText) onChangeText(text);
        }}
        placeholder={placeholder}
        keyboardType={keyboardType}
        validationType={validationType}
        isUsernameAvailable={isUsernameAvailable}
        usernameError={usernameError}
        showHelperError={showHelperError}
        helperText={helperText}
      />
      <View style={{ height: 20 }} />
      {!hideNextBtn && (
        <NextBtn onPress={handleNext} disabled={!valid}>
          {buttonText}
        </NextBtn>
      )}
      {!showHelperError && value.length > 0 && !valid && validationType === "email" && (
        <AppText style={styles.error}>Dirección de email inválida.</AppText>
      )}
      {!showHelperError && value.length > 0 && !valid && validationType === "password" && (
        <AppText style={styles.error}>
          La contraseña no cumple los requisitos.
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignSelf: "center",
    alignItems: "center",
  },
  label: {
    color: "#fff",
    fontSize: 28,
    textAlign: "left",
    width: "100%",
  },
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
  error: {
    color: "#FF5A5F",
    fontSize: 13,
    marginTop: 10,
    width: "100%",
    textAlign: "center",
  },
});
