import React from "react";
import { View, StyleSheet } from "react-native";
import WheelPicker from "./WheelPicker";

const days = Array.from({ length: 31 }, (_, i) =>
  (i + 1).toString().padStart(2, "0")
);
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
const years = Array.from({ length: 100 }, (_, i) =>
  (2025 - i).toString()
).reverse();

type BirthDatePickerProps = {
  day: string;
  setDay: (d: string) => void;
  month: string;
  setMonth: (m: string) => void;
  year: string;
  setYear: (y: string) => void;
};

export default function BirthDatePicker({
  day,
  setDay,
  month,
  setMonth,
  year,
  setYear,
}: BirthDatePickerProps) {
  return (
    <View style={styles.container}>
      <WheelPicker
        data={days}
        onSelect={setDay}
        initialIndex={days.indexOf(day)}
      />
      <WheelPicker
        data={months}
        onSelect={setMonth}
        initialIndex={months.indexOf(month)}
      />
      <WheelPicker
        data={years}
        onSelect={setYear}
        initialIndex={years.indexOf(year)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "center",
    paddingVertical: 50,
  },
});
