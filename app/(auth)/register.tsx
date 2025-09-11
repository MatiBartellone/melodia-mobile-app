import React from "react";
import { Image, View } from "react-native";
import { useRouter } from "expo-router";
import AuthBaseLayout from "../../components/AuthBaseLayout";
import AppText from "../../components/AppText";
import AccentBtn from "@/components/buttons/AccentBtn";
import GhostBtn from "@/components/buttons/GhostBtn";
import { commonAuthStyles } from "../../assets/styles/auth.styles";
import { AntDesign } from "@expo/vector-icons";

export default function RegisterScreen() {
  const router = useRouter();

  return (
    <AuthBaseLayout
      showBackButton={true}
      onBackPress={() => router.replace("/(auth)")}
      buttons={
        <>
          <AccentBtn onPress={() => router.replace("../(onboarding)")}>
            Continuar con email
          </AccentBtn>
          <GhostBtn
            onPress={() => router.replace("/(auth)/login")}
            leftIcon={<AntDesign name="google" size={20} color="#fff" />}
          >
            Continuar con Google
          </GhostBtn>
        </>
      }
      footer={
        <>
          <AppText style={{ color: "#fff", fontSize: 16 }}>
            ¿Ya tienes cuenta?
          </AppText>
          <View style={{ height: 5 }} />
          <AppText
            weight="bold"
            style={{ color: "#fff", fontSize: 16 }}
            onPress={() => router.push("/(auth)/login")}
          >
            Iniciar sesión
          </AppText>
        </>
      }
    >
      <Image
        source={require("../../assets/images/melodia-logo-white.png")}
        style={{ width: 45, height: 55 }}
        resizeMode="contain"
      />
      <AppText weight="black" style={commonAuthStyles.title}>
        Regístrate para empezar a escuchar contenido.
      </AppText>
    </AuthBaseLayout>
  );
}
