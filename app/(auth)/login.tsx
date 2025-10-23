import React from "react";
import { Image, View } from "react-native";
import { useRouter } from "expo-router";
import AuthBaseLayout from "../../components/AuthBaseLayout";
import AppText from "../../components/AppText";
import AccentBtn from "@/components/buttons/AccentBtn";
import GhostBtn from "@/components/buttons/GhostBtn";
import { commonAuthStyles } from "../../assets/styles/auth.styles";
import { AntDesign } from "@expo/vector-icons";
import { useGoogleSignIn } from "@/features/auth/hooks/useGoogleSignIn";

export default function LoginScreen() {
  const { handleGoogleSignIn } = useGoogleSignIn();
  const router = useRouter();

  return (
    <AuthBaseLayout
      showBackButton={true}
      onBackPress={() => router.replace("/(auth)")}
      buttons={
        <>
          <AccentBtn onPress={() => router.push("/(auth)/login_email")}>
            Continuar con email
          </AccentBtn>
          <GhostBtn
            onPress={handleGoogleSignIn}
            leftIcon={<AntDesign name="google" size={20} color="#fff" />}
          >
            Continuar con Google
          </GhostBtn>
        </>
      }
      footer={
        <>
          <AppText style={{ color: "#fff", fontSize: 16 }}>
            ¿No tienes una cuenta?
          </AppText>
          <View style={{ height: 5 }} />
          <AppText
            weight="bold"
            style={{ color: "#fff", fontSize: 16 }}
            onPress={() => router.push("/(auth)/register")}
          >
            Registrarse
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
        Iniciar sesión en Melodía.
      </AppText>
    </AuthBaseLayout>
  );
}
