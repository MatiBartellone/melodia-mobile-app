import React from "react";
import { Image } from "react-native";
import { useRouter } from "expo-router";
import AuthBaseLayout from "../../components/AuthBaseLayout";
import AppText from "../../components/AppText";
import AccentBtn from "@/components/buttons/AccentBtn";
import GhostBtn from "@/components/buttons/GhostBtn";
import { commonAuthStyles } from "../../assets/styles/auth.styles";

export default function AuthIndex() {
  const router = useRouter();

  return (
    <AuthBaseLayout
      buttons={
        <>
          <AccentBtn onPress={() => router.push("/(auth)/register")}>
            Registrarse
          </AccentBtn>
          <GhostBtn onPress={() => router.push("/(auth)/login")}>
            Iniciar sesión
          </GhostBtn>
        </>
      }
    >
      <Image
        source={require("../../assets/images/melodia-logo-white.png")}
        style={{ width: 45, height: 55 }}
        resizeMode="contain"
      />
      <AppText weight="black" style={commonAuthStyles.title}>
        Millones de canciones. Gratis en Melodía.
      </AppText>
    </AuthBaseLayout>
  );
}