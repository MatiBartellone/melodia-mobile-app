import { Tabs } from "expo-router";
import CustomTabBar from "@/components/tabs/TabBar";
import { StatusBar } from "expo-status-bar";
import { View, StyleSheet } from "react-native";
import React from "react";
import { UserProvider, useUser } from "@/context/user-context";

export default function TabsLayout() {
  return (
    <UserProvider>
      <View style={styles.container}>
        <StatusBar style="light" translucent backgroundColor="transparent" />
        <Tabs
          screenOptions={{ headerShown: false }}
          tabBar={(props) => <CustomTabBar {...props} />}
        />
      </View>
    </UserProvider>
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
