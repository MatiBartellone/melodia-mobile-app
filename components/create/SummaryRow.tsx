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
      <View style={styles.left}>{icon}
        <AppText style={styles.label}>{label}</AppText>
      </View>
      <View style={styles.valueBox}>
        <AppText weight="bold" style={styles.valueText}>{value}</AppText>
      </View>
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
  left: { flexDirection: 'row', alignItems: 'center' },
  valueBox: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    marginLeft: 8,
    flex: 1,
  },
  valueText: {
    color: '#fff',
    fontSize: 15,
    flexWrap: 'wrap'
  }
});