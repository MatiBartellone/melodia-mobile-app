import React from "react";
import { View, StyleSheet, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import AppText from "../AppText";

type Props = {
  title: string;
  backTo?: string;
};

export default function HeaderAlt({ title, backTo }: Props) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleBack = () => {
    if (backTo) {
      router.push(backTo as any);
    } else {
      router.back();
    }
  };

  return (
    <View style={[styles.header, { paddingTop: insets.top }]}>
      <View style={styles.innerRow}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <AppText weight="medium" style={styles.title}>{title}</AppText>
        <View style={styles.rightSpace} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: "#131214",
    width: "100%",
  },
  innerRow: {
    flexDirection: "row",
    alignItems: "center",
    height: 56,
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  backBtn: {
    width: 40,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  title: {
    flex: 1,
    color: "#fff",
    fontSize: 16,
    textAlign: "center",
  },
  rightSpace: {
    width: 40, // igual que backBtn para centrar el título
  },
});