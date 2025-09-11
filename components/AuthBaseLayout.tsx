import React from "react";
import { View, TouchableOpacity, Dimensions, StyleSheet } from "react-native";
import AuthScreenLayout from "./AuthScreenLayout";
import { commonAuthStyles } from "../assets/styles/auth.styles";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";

type Props = {
  children: React.ReactNode;
  buttons: React.ReactNode;
  footer?: React.ReactNode;
  style?: any;
  showBackButton?: boolean;
  onBackPress?: () => void;
};

export default function AuthBaseLayout({
  children,
  buttons,
  footer,
  style,
  showBackButton,
  onBackPress,
}: Props) {
  const router = useRouter();

  const handleBackPress = onBackPress ? onBackPress : () => router.back();

  return (
    <AuthScreenLayout>
      {showBackButton && (
        <View style={styles.container}>
          <TouchableOpacity style={styles.iconWrapper} onPress={handleBackPress}>
            <Feather name="arrow-left" size={30} color="#fff" />
          </TouchableOpacity>
        </View>
      )}
      <View style={[commonAuthStyles.container, style]}>
        <View style={commonAuthStyles.centerContent}>{children}</View>
        <View style={commonAuthStyles.buttonContainer}>{buttons}</View>
        {footer && <View style={commonAuthStyles.footer}>{footer}</View>}
      </View>
    </AuthScreenLayout>
  );
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  container: {
    width: width * 0.9,
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  iconWrapper: {
    position: "absolute",
    left: 0,
  },
});
