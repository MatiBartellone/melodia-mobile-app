import { router, Tabs, useFocusEffect } from "expo-router";
import CustomTabBar from "@/components/tabs/TabBar";
import { StatusBar } from "expo-status-bar";
import { View, StyleSheet } from "react-native";
import TopBarMenu from "@/components/modals/TopMenu";
import React, { useState, createContext } from "react";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/context/auth-context";
import { useUser } from "@/context/user-context";
import Toast from "@/components/Toast";
import PlayerBar from "@/components/player/PlayerBar";
import { useHasTrack } from '@/components/player/playerStoreHook';

export const TopBarMenuContext = createContext({
  open: () => {},
  close: () => {},
});

export default function TabsLayout() {
  const { logout } = useAuth();
  const { user, refreshUser } = useUser();
  const [topBarVisible, setTopBarVisible] = useState(false);
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "error" | "success";
  }>({
    visible: false,
    message: "",
    type: "error",
  });

  useFocusEffect(
    React.useCallback(() => {
      const fetchUser = async () => {
        // Solo hacer fetch si no hay datos del usuario cargados
        if (!user.email || !user.fullName) {
          try {
            await refreshUser();
          } catch (e: any) {
            setToast({
              visible: true,
              message: e.message || "Error al obtener los datos del usuario",
              type: "error",
            });
            setTimeout(
              () => setToast((prev) => ({ ...prev, visible: false })),
              2500
            );
          }
        }
      };

      fetchUser();
    }, [user.email, user.fullName, refreshUser]) // Dependencias clave
  );

  const handleLogout = async () => {
    await logout();
    router.replace("/(auth)");
  };

  const menuItems = [
    {
      icon: <Feather name="user" size={24} color="#fff" />,
      label: "Ver perfil",
      onPress: () => {
        router.push("/(tabs-alt)/user_profile");
        setTopBarVisible(false);
      },
    },
    {
      icon: <Feather name="lock" size={24} color="#fff" />,
      label: "Inicio de sesión",
      onPress: () => {
        router.push("/(tabs-alt)/login_info");
        setTopBarVisible(false);
      },
    },
    {
      icon: <Feather name="log-out" size={24} color="#fff" />,
      label: "Cerrar sesión",
      onPress: () => {
        handleLogout();
        setTopBarVisible(false);
      },
    },
  ];

  return (
    <TopBarMenuContext.Provider
      value={{
        open: () => setTopBarVisible(true),
        close: () => setTopBarVisible(false),
      }}
    >
      <View style={styles.container}>
        <StatusBar style="light" translucent />
        <Tabs
          screenOptions={{ headerShown: false }}
          tabBar={(props) => <CustomTabBar {...props} />}
        />
  {useHasTrack() ? <PlayerBar /> : null}
        {/* Overlay y TopBarMenu */}
        {topBarVisible && (
          <>
            <TopBarMenu
              visible={topBarVisible}
              onClose={() => setTopBarVisible(false)}
              username={user.username}
              fullName={user.fullName}
              items={menuItems}
              photo={user.photo}
            />
          </>
        )}
      </View>
      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
      />
    </TopBarMenuContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0B0B",
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: "#0A0A0A99",
    zIndex: 10,
  },
});
