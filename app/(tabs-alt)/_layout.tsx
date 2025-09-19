import { Tabs } from "expo-router";
import CustomTabBar from "@/components/tabs/TabBar";
import { StatusBar } from "expo-status-bar";
import { View, StyleSheet, Dimensions } from "react-native";
import TopBarMenu from "@/components/tabs/TopBarMenu";
import React, { useState, createContext } from "react";
import { Feather } from "@expo/vector-icons";

export default function TabsLayout() {
  const username = "jhon_doe";
  const fullName = "Jhon Doe";

  return (
    <View style={styles.container}>
      <StatusBar style="light" translucent backgroundColor="transparent" />
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={(props) => <CustomTabBar {...props} />}
      />
    </View>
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
