import { Tabs } from "expo-router";
import CustomTabBar from "@/components/tabs/TabBar";
import { StatusBar } from "expo-status-bar";
import { View, StyleSheet } from "react-native";
import PlayerBar from '@/components/player/ui/PlayerBar';
import { useHasTrack } from '@/hooks/useHasTrack';
import React from "react";
import { COLORS } from "@/constants/colors";

export default function TabsLayout() {
  return (
    <View style={styles.container}>
      <StatusBar style="light" translucent />
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={(props) => <CustomTabBar {...props} />}
      />
      {useHasTrack() ? <PlayerBar /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: "fff",
    zIndex: 10,
  },
});
