import React from "react";
import { View, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS } from "../constants/colors";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  children: React.ReactNode;
};

export default function AuthScreenLayout({ children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient
      colors={[COLORS.primary, COLORS.secondary, COLORS.tertiary]}
      locations={[0, 0.5, 1]}
      start={{ x: 0, y: 1 }}
      end={{ x: 1, y: 0 }}
      style={styles.container}
    >
      <View
        style={[
          styles.content,
          // {
          //   paddingTop: insets.top,
          //   paddingBottom: insets.bottom,
          //   paddingLeft: insets.left,
          //   paddingRight: insets.right,
          // },
        ]}
      >
        {children}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: "center",
    width: "100%",
  },
});
