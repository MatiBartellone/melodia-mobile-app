import React, { useState } from "react";
import { View, StyleSheet } from "react-native";
import Header from "@/components/tabs/Header";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
import Toast from "@/components/Toast";

export default function HomeScreen() {
  const { user, refreshUser } = useUser();
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "error" | "success";
  }>({ visible: false, message: "", type: "error" });

  React.useEffect(() => {
    const fetchUser = async () => {
      try {
        await refreshUser();
      } catch (e: any) {
        setToast({
          visible: true,
          message: e.message || "Error al obtener los datos del usuario",
          type: "error",
        });
        setTimeout(() => setToast({ ...toast, visible: false }), 2500);
      }
    };
    fetchUser();
  }, []);

  return (
    <View style={styles.container}>
      <Header username={user.username} photo={user.photo} />
      <View style={styles.content}>
        <AppText weight="bold" style={styles.title}>
          ¡Bienvenido a Melodía!
        </AppText>
      </View>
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
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 28,
    color: COLORS.textPrimary,
    marginBottom: 24,
    marginTop: 32,
  },
});
