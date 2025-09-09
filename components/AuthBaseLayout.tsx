import React from "react";
import { View, TouchableOpacity } from "react-native";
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
        <TouchableOpacity
          style={{
            position: "absolute",
            top: 20,
            left: 20,
            zIndex: 10,
          }}
          onPress={handleBackPress}
          activeOpacity={0.7}
        >
          <Feather name="arrow-left" size={30} color="#fff" />
        </TouchableOpacity>
      )}
      <View style={[commonAuthStyles.container, style]}>
        <View style={commonAuthStyles.centerContent}>{children}</View>
        <View style={commonAuthStyles.buttonContainer}>{buttons}</View>
        {footer && <View style={commonAuthStyles.footer}>{footer}</View>}
      </View>
    </AuthScreenLayout>
  );
}
