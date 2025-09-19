import { router, Tabs } from "expo-router";
import CustomTabBar from "@/components/tabs/TabBar";
import { StatusBar } from "expo-status-bar";
import { View, StyleSheet, Dimensions } from "react-native";
import TopBarMenu from "@/components/tabs/TopBarMenu";
import React, { useState, createContext } from "react";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/context/auth-context";

export const TopBarMenuContext = createContext({
  open: () => {},
  close: () => {},
});

export default function TabsLayout() {
    const { logout } = useAuth();
  
  const [topBarVisible, setTopBarVisible] = useState(false);

  const username = "jhon_doe";
  const fullName = "Jhon Doe";

  const handleLogout = async () => {
    await logout();
    router.replace("/(auth)");
  };

  const menuItems = [
    {
      icon: <Feather name="user" size={24} color="#fff" />,
      label: "Ver perfil",
      onPress: () => {
        setTopBarVisible(false);
      },
    },
    {
      icon: <Feather name="settings" size={24} color="#fff" />,
      label: "Configuración",
      onPress: () => {
        router.push("/(tabs-alt)/user_config");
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
        <StatusBar style="light" translucent backgroundColor="transparent" />
        <Tabs
          screenOptions={{ headerShown: false }}
          tabBar={(props) => <CustomTabBar {...props} />}
        />
        {/* Overlay y TopBarMenu */}
        {topBarVisible && (
          <>
            <TopBarMenu
              visible={topBarVisible}
              onClose={() => setTopBarVisible(false)}
              username={username}
              fullName={fullName}
              items={menuItems}
            />
          </>
        )}
      </View>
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
