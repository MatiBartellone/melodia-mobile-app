import React, { useState } from "react";
import { View, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";

interface BiographyFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
}

export default function BiographyField({
  label,
  value,
  onChange,
  placeholder = "Escribe tu biografía aquí...",
  maxLength = 500,
}: BiographyFieldProps) {
  const [isFocused, setIsFocused] = useState(false);
  const characterCount = value?.length || 0;

  const clearText = () => {
    onChange("");
  };

  return (
    <View style={styles.container}>
      <View style={styles.labelContainer}>
        <AppText weight="medium" style={styles.label}>
          {label}
        </AppText>
        <AppText style={styles.characterCount}>
          {characterCount}/{maxLength}
        </AppText>
      </View>
      
      <View style={[
        styles.inputContainer,
        isFocused && styles.inputContainerFocused
      ]}>
        <TextInput
          style={styles.textInput}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textSecondary}
          selectionColor={COLORS.secondary}
          multiline
          textAlignVertical="top"
          maxLength={maxLength}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          scrollEnabled={true}
          returnKeyType="default"
        />
        
        {value && value.length > 0 && (
          <TouchableOpacity 
            style={styles.clearButton}
            onPress={clearText}
          >
            <Feather name="x" size={16} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
      </View>
      
      {characterCount > maxLength * 0.9 && (
        <AppText style={[
          styles.warningText,
          characterCount === maxLength && styles.maxReachedText
        ]}>
          {characterCount === maxLength 
            ? "Límite de caracteres alcanzado" 
            : `Te quedan ${maxLength - characterCount} caracteres`
          }
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    marginBottom: 20,
  },
  labelContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  label: {
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  characterCount: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  inputContainer: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    padding: 16,
    minHeight: 120,
    maxHeight: 200,
    position: "relative",
  },
  inputContainerFocused: {
    borderColor: COLORS.secondary,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: COLORS.textPrimary,
    fontFamily: "CircularStd-Book",
    lineHeight: 22,
    paddingRight: 32, // Espacio para el botón clear
  },
  clearButton: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  warningText: {
    fontSize: 12,
    color: COLORS.tertiary,
    marginTop: 6,
    textAlign: "right",
  },
  maxReachedText: {
    color: "#ff6b6b",
  },
});