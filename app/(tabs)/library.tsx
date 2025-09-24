import React, { useState } from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import Header from "@/components/tabs/Header";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
import Toast from "@/components/Toast";

export default function SearchScreen() {
  const { user } = useUser();

  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "error" | "success";
  }>({ visible: false, message: "", type: "error" });

  return (
    <View style={styles.container}>
      <Header
        fullName={user.fullName}
        photo={user.photo}
        right={
          <AppText
            weight="bold"
            style={{ color: COLORS.textPrimary, fontSize: 24 }}
          >
            Biblioteca
          </AppText>
        }
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <AppText weight="bold" style={styles.title}>
            LibraryPage
          </AppText>
        </View>
      </ScrollView>

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0B0B",
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  initialSearchBar: {
    marginTop: 8,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 20,
  },
  title: {
    fontSize: 28,
    color: COLORS.textPrimary,
    marginBottom: 24,
    marginTop: 32,
  },
});
