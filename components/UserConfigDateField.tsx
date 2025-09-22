import React, { useState } from "react";
import { View, StyleSheet, TouchableOpacity } from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import DateTimePickerModal from "react-native-modal-datetime-picker";

type Props = {
  label: string;
  value: string; // formato: "YYYY-MM-DD" o similar
  onChange: (newValue: string) => void;
};

function formatDate(date: Date) {
  // Devuelve DD/MM/YYYY
  return `${date.getDate().toString().padStart(2, "0")}/${(date.getMonth() + 1)
    .toString()
    .padStart(2, "0")}/${date.getFullYear()}`;
}

export default function UserConfigDateField({ label, value, onChange }: Props) {
  const [isPickerVisible, setPickerVisible] = useState(false);

  // Parsear la fecha del string
  const dateValue = value ? new Date(value) : new Date();

  return (
    <View style={styles.container}>
      <View style={styles.divider} />
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <AppText weight="bold" style={styles.label}>
            {label}
          </AppText>
          {/* Solo el texto, sin box */}
          <AppText style={styles.value}>{formatDate(dateValue)}</AppText>
        </View>
        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => setPickerVisible(true)}
        >
          <AppText style={styles.editBtnText}>Editar</AppText>
        </TouchableOpacity>
      </View>
      <DateTimePickerModal
        isVisible={isPickerVisible}
        mode="date"
        date={dateValue}
        onConfirm={(date) => {
          setPickerVisible(false);
          // Guardar en formato YYYY-MM-DD
          const iso = date.toISOString().split("T")[0];
          onChange(iso);
        }}
        onCancel={() => setPickerVisible(false)}
        confirmTextIOS="Confirmar"
        cancelTextIOS="Cancelar"
        themeVariant="dark"
        pickerStyleIOS={{ backgroundColor: "#181818" }}
        textColor={COLORS.textPrimary}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignSelf: "center",
    marginBottom: 24,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.textSecondary,
    width: "100%",
    marginBottom: 10,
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
    color: COLORS.textSecondary, // igual que UserConfigField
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
});