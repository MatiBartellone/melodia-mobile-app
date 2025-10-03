import React from "react";
import { View, StyleSheet } from "react-native";
import AppText from "../AppText";

export default function SummaryRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <View style={styles.row}>
      {icon}
      <AppText style={styles.label}>{label}</AppText>
      <AppText weight="bold" style={styles.value}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    gap: 8,
  },
  label: {
    color: "#aaa",
    marginLeft: 8,
    marginRight: 4,
    fontSize: 15,
    minWidth: 70,
  },
  value: {
    color: "#fff",
    fontSize: 15,
    marginLeft: 2,
    flex: 1,
    flexWrap: "wrap",
  },
});