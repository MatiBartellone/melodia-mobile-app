import React, { useState } from "react";
import { View, StyleSheet } from "react-native";
import NextBtn from "./buttons/NextBtn";
import AppText from "./AppText";
import Input from "./Input";
import { isValidEmail, isValidName, isValidPassword } from "../utils/validation";

type Props = {
  label: string;
  placeholder?: string;
  helperText?: string | React.ReactNode;
  buttonText?: string;
  onNext: (value: string) => void;
  keyboardType?: "email-address" | "default";
  value?: string;
  onChangeText?: (text: string) => void;
  hideNextBtn?: boolean;
  validationType?: "email" | "password" | "name" | "username";
  isUsernameAvailable?: boolean;
  usernameError?: string;
  error?: string;
  disableValidationMessages?: boolean;
  isValidUsername?: (username: string) => boolean;
};

export default function InputContainer({
  label,
  placeholder,
  helperText,
  buttonText,
  onNext,
  keyboardType = "default",
  value: propValue = "",
  onChangeText,
  validationType = "password",
  usernameError,
  hideNextBtn = false,
  error,
  disableValidationMessages = false,
  isValidUsername,
}: Props) {
  const [value, setValue] = useState(propValue);
  const [showError, setShowError] = useState(false);

  let valid = false;
  let usernameErrorMsg: string | undefined = undefined;
  if (validationType === "email") valid = isValidEmail(value);
  else if (validationType === "password") valid = isValidPassword(value);
  else if (validationType === "name") valid = isValidName(value);
  else if (validationType === "username" && isValidUsername)
    valid = isValidUsername(value);

  if (validationType === "username" && isValidUsername)
    valid = isValidUsername(value);

  const [isSubmitting, setIsSubmitting] = useState(false);
  React.useEffect(() => {
    setValue(propValue);
  }, [propValue]);

  const handleNext = async () => {
    if (isSubmitting) return;
    if (!valid) {
      setShowError(true);
      return;
    }
    setShowError(false);
    setIsSubmitting(true);
    await onNext(value);
    setIsSubmitting(false);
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
        usernameError={usernameError || usernameErrorMsg}
        helperText={helperText}
        error={error}
        isValidUsername={isValidUsername}
      />
      <View style={{ height: 20 }} />
      {!hideNextBtn && (
        <NextBtn onPress={handleNext} disabled={!valid || isSubmitting}>
          {buttonText}
        </NextBtn>
      )}
      {!disableValidationMessages &&
        value.length > 0 &&
        !valid &&
        validationType === "email" && (
          <AppText style={styles.error}>Dirección de email inválida.</AppText>
        )}
      {!disableValidationMessages &&
        value.length > 0 &&
        !valid &&
        validationType === "password" && (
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
