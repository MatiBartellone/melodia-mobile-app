import React, { useState } from "react";
import { Modal, View, TouchableOpacity, StyleSheet, Dimensions } from "react-native";
import AppText from "./AppText";
import WheelPicker from "./WheelPicker";
import { COLORS } from "@/constants/colors";

type Props = {
  visible: boolean;
  initial?: Date;
  onClose: () => void;
  onConfirm: (d: Date) => void;
};

const months = [
  "ene.",
  "feb.",
  "mar.",
  "abr.",
  "may.",
  "jun.",
  "jul.",
  "ago.",
  "sep.",
  "oct.",
  "nov.",
  "dic.",
];

const pad = (n: number) => n.toString().padStart(2, "0");

export default function CompactDateTimePicker({ visible, initial, onClose, onConfirm }: Props) {
  const { width: screenWidth } = Dimensions.get("window");
  const modalWidth = Math.min(340, Math.max(300, Math.round(screenWidth * 0.88)));

  const now = initial || new Date();
  const [day, setDay] = useState(pad(now.getDate()));
  const [month, setMonth] = useState(months[now.getMonth()]);
  const [year, setYear] = useState(now.getFullYear().toString());
  const [hour, setHour] = useState(pad(now.getHours()));
  const [minute, setMinute] = useState(pad(now.getMinutes()));

  const days = Array.from({ length: 31 }, (_, i) => pad(i + 1));
  // years: allow a reasonable forward range but keep UI similar to BirthDatePicker
  const years = Array.from({ length: 30 }, (_, i) => (now.getFullYear() + i).toString());
  const hours = Array.from({ length: 24 }, (_, i) => pad(i));
  const minutes = Array.from({ length: 60 }, (_, i) => pad(i));

  const handleConfirm = () => {
    const monthIdx = months.indexOf(month);
    const d = new Date(parseInt(year, 10), monthIdx, parseInt(day, 10), parseInt(hour, 10), parseInt(minute, 10));
    onConfirm(d);
  };

  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View style={styles.bg}>
        <View style={[styles.card, { width: modalWidth }] }>
          <AppText weight="bold" style={{ fontSize: 18, color: "#fff", marginBottom: 8 }}>Elegí fecha y hora</AppText>
          
          {/* Fecha */}
          <View style={styles.sectionContainer}>
            <AppText style={styles.sectionLabel}>Fecha</AppText>
            <View style={styles.dateRow}>
              <WheelPicker data={days} onSelect={setDay} initialIndex={parseInt(day, 10) - 1} itemHeight={36} visibleItems={3} width={68} fontSize={16} />
              <WheelPicker data={months} onSelect={setMonth} initialIndex={months.indexOf(month)} itemHeight={36} visibleItems={3} width={88} fontSize={16} />
              <WheelPicker data={years} onSelect={setYear} initialIndex={0} itemHeight={36} visibleItems={3} width={68} fontSize={16} />
            </View>
          </View>

          {/* Hora */}
          <View style={styles.sectionContainer}>
            <AppText style={styles.sectionLabel}>Hora</AppText>
            <View style={styles.timeRow}>
              <WheelPicker data={hours} onSelect={setHour} initialIndex={parseInt(hour, 10)} itemHeight={36} visibleItems={3} width={70} fontSize={16} />
              <AppText style={styles.timeSeparator}>:</AppText>
              <WheelPicker data={minutes} onSelect={setMinute} initialIndex={parseInt(minute, 10)} itemHeight={36} visibleItems={3} width={70} fontSize={16} />
            </View>
          </View>

          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 24, width: "100%" }}>
            <TouchableOpacity onPress={onClose} style={styles.btnSecondary}>
              <AppText style={{ color: "#ccc" }}>Cancelar</AppText>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleConfirm} style={styles.btnPrimary}>
              <AppText weight="bold" style={{ color: "#fff" }}>Aceptar</AppText>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", alignItems: "center" },
  card: { backgroundColor: "#121212", padding: 20, borderRadius: 12, width: 360, alignItems: "center", borderWidth: 1, borderColor: COLORS.primary },
  sectionContainer: { 
    width: "100%", 
    marginBottom: 16,
    alignItems: "center" 
  },
  sectionLabel: { 
    fontSize: 14, 
    color: "#ccc", 
    marginBottom: 8,
    textAlign: "center"
  },
  dateRow: { 
    flexDirection: "row", 
    justifyContent: "center", 
    alignItems: "center",
    gap: 6 
  },
  timeRow: { 
    flexDirection: "row", 
    justifyContent: "center", 
    alignItems: "center",
    gap: 8 
  },
  timeSeparator: {
    fontSize: 20,
    color: "#fff",
    fontWeight: "bold",
    paddingHorizontal: 4,
    marginTop: -8
  },
  btnPrimary: { backgroundColor: COLORS?.primary, paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8 },
  btnSecondary: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8 },
});
