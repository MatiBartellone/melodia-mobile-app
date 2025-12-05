import { Slot } from "expo-router";
import CustomTabBar from "@/components/tabs/TabBar";
import { StatusBar } from "expo-status-bar";
import { View, StyleSheet } from "react-native";
import PlayerBar from '@/components/player/ui/PlayerBar';
import { useHasTrack } from '@/hooks/useHasTrack';
import React from "react";
import { COLORS } from "@/constants/colors";

export default function TabsAltLayout() {
  return (
    <View style={styles.container}>
      <StatusBar style="light" translucent />
      <View style={styles.content}>
        <Slot />
      </View>
      {useHasTrack() ? <PlayerBar /> : null}
      <CustomTabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
  },
});
