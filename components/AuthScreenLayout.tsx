import React from "react";
import { View, StyleSheet, ImageBackground } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS } from "../constants/colors";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

type Props = {
  children: React.ReactNode;
};

export default function AuthScreenLayout({ children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <ImageBackground
      source={require("../assets/images/background-auth.jpg")}
      style={[
        styles.container,
        {
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
      imageStyle={{left: -50}}
      resizeMode="cover"
    >
      <View style={styles.content}>
        <StatusBar style="light" />
        {children}
      </View>
    </ImageBackground>
    // <LinearGradient
    //   colors={[COLORS.primary, COLORS.secondary, COLORS.tertiary]}
    //   locations={[0, 0.5, 1]}
    //   start={{ x: 0, y: 1 }}
    //   end={{ x: 1, y: 0 }}
    //   style={[
    //     styles.container,
    //     {
    //       paddingTop: insets.top,
    //       paddingBottom: insets.bottom,
    //       paddingLeft: insets.left,
    //       paddingRight: insets.right,
    //     },
    //   ]}
    // >
    //   <View style={[styles.content]}>
    //     <StatusBar style="light" />
    //     {children}</View>
    // </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },
  content: {
    flex: 1,
    alignItems: "center",
    width: "100%",
  },
});
