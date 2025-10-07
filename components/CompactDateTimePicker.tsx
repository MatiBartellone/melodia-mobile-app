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
          <AppText weight="bold" style={{ fontSize: 16, color: "#fff" }}>Elegí fecha y hora</AppText>
          <View style={{ width: "100%", marginTop: 12 }}>
            <View style={{ flexDirection: "row", justifyContent: "center", gap: 8, paddingVertical: 18 }}>
                <WheelPicker data={days} onSelect={setDay} initialIndex={parseInt(day, 10) - 1} itemHeight={40} visibleItems={3} width={72} fontSize={16} />
                <WheelPicker data={months} onSelect={setMonth} initialIndex={months.indexOf(month)} itemHeight={40} visibleItems={3} width={110} fontSize={16} />
                <WheelPicker data={years} onSelect={setYear} initialIndex={0} itemHeight={40} visibleItems={3} width={110} fontSize={16} />
              </View>
              <View style={{ flexDirection: "row", justifyContent: "center", gap: 8, marginTop: 6 }}>
                <WheelPicker data={hours} onSelect={setHour} initialIndex={parseInt(hour, 10)} itemHeight={36} visibleItems={3} width={88} fontSize={14} />
                <WheelPicker data={minutes} onSelect={setMinute} initialIndex={parseInt(minute, 10)} itemHeight={36} visibleItems={3} width={88} fontSize={14} />
              </View>
          </View>

          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 16, width: "100%" }}>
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
  card: { backgroundColor: "#121212", padding: 12, borderRadius: 12, width: 360, alignItems: "center", borderWidth: 1, borderColor: COLORS.primary },
  btnPrimary: { backgroundColor: COLORS?.primary, paddingVertical: 8, paddingHorizontal: 18, borderRadius: 8 },
  btnSecondary: { paddingVertical: 8, paddingHorizontal: 18, borderRadius: 8 },
});
