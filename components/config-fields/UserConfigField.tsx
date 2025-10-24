import React, { useState, useRef, useEffect } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Dimensions,
  Pressable,
  Keyboard,
  ViewStyle,
} from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";

const { width } = Dimensions.get("window");

type Props = {
  label: string;
  value: string;
  onChange?: (newValue: string) => void;
  editable?: boolean;
  onEditPress?: () => void;
  style?: ViewStyle; // Nueva prop para estilos
  placeholder?: string; // Nueva prop para placeholder
};

export default function UserConfigField({ 
  label, 
  value, 
  onChange, 
  editable = true, 
  onEditPress,
  style,
  placeholder 
}: Props) {
  const [isEditing, setIsEditing] = useState(false);
  const [fieldValue, setFieldValue] = useState(value);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    setFieldValue(value);
  }, [value]);

  // Cerrar edición si el input pierde el foco
  const handleBlur = () => {
    setIsEditing(false);
  };

  const handleEdit = () => {
    setIsEditing(true);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleChange = (text: string) => {
    setFieldValue(text);
    onChange?.(text);
  };

  // Cerrar edición si se toca fuera del input (en cualquier parte de la pantalla)
  useEffect(() => {
    if (!isEditing) return;
    const handlePress = () => {
      if (isEditing) {
        setIsEditing(false);
        Keyboard.dismiss();
      }
    };
    // Usamos Pressable en el padre, pero como fallback agregamos este listener
    const subscription = Keyboard.addListener("keyboardDidHide", handlePress);
    return () => {
      subscription.remove();
    };
  }, [isEditing]);

  // Si no hay label y es para los links sociales, usar un estilo simplificado
  const isInlineField = !label || label === "";

  if (isInlineField) {
    return (
      <View style={[styles.inlineContainer, style]}>
        <TextInput
          value={fieldValue}
          onChangeText={handleChange}
          style={[styles.inlineInput, { fontFamily: "CircularStd-Book" }]}
          editable={editable}
          placeholder={placeholder || "Ingresa un enlace"}
          placeholderTextColor={COLORS.textSecondary}
          selectionColor={COLORS.secondary}
          keyboardType="default"
          multiline={false}
        />
      </View>
    );
  }

  return (
    <Pressable onPress={() => { if (isEditing) setIsEditing(false); }} style={{ width: "100%" }}>
      <View style={[styles.container, style]}>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <AppText weight="bold" style={styles.label}>{label}</AppText>
            {isEditing ? (
              <View style={styles.editableBox}>
                <TextInput
                  ref={inputRef}
                  value={fieldValue}
                  onChangeText={handleChange}
                  style={[styles.input, { fontFamily: "CircularStd-Book" }]}
                  autoFocus
                  editable={editable}
                  placeholder={placeholder || label}
                  placeholderTextColor={COLORS.textSecondary}
                  selectionColor={COLORS.secondary}
                  onBlur={handleBlur}
                  keyboardType={label === "Teléfono" ? "phone-pad" : "default"}
                />
              </View>
            ) : (
              <AppText style={styles.value}>{fieldValue?.trim() ? fieldValue : "-"}</AppText>
            )}
          </View>
          {!isEditing && editable && (
            <TouchableOpacity style={styles.editBtn} onPress={onEditPress || handleEdit}>
              <AppText style={styles.editBtnText}>Editar</AppText>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: width * 0.9,
    alignSelf: "center",
    marginBottom: 24,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  label: {
    color: COLORS.textPrimary,
    fontSize: 16,
    marginBottom: 2,
  },
  value: {
    color: COLORS.textSecondary,
    fontSize: 15,
    marginTop: 2,
  },
  editBtn: {
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 5,
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignSelf: "flex-start",
    marginLeft: 10,
  },
  editBtnText: {
    color: COLORS.textSecondary,
    fontSize: 15,
  },
  editableBox: {
    borderWidth: 1,
    borderColor: "#6526C4",
    borderRadius: 5,
    marginTop: 5,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  input: {
    color: COLORS.textPrimary,
    fontSize: 15,
    paddingVertical: 4,
    paddingHorizontal: 0,
  },
  // Nuevos estilos para campos inline (para los links sociales)
  inlineContainer: {
    flex: 1,
  },
  inlineInput: {
    color: COLORS.textPrimary,
    fontSize: 15,
    paddingVertical: 8,
    paddingHorizontal: 4,
    backgroundColor: "transparent",
    borderWidth: 0,
  },
});