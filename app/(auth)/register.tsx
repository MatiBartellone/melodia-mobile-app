import React from "react";
import { Image, View } from "react-native";
import { useRouter } from "expo-router";
import { AntDesign } from "@expo/vector-icons";

import AuthBaseLayout from "@/components/AuthBaseLayout";
import AppText from "@/components/AppText";
import AccentBtn from "@/components/buttons/AccentBtn";
import GhostBtn from "@/components/buttons/GhostBtn";
import { useGoogleAuth } from "@/features/auth/hooks/useGoogleAuth";
import { commonAuthStyles } from "@/assets/styles/auth.styles";

export default function RegisterScreen() {
  const router = useRouter();
  const { googleLoading, signInWithGoogle } = useGoogleAuth();

  const handleGoogleSignIn = async () => {
    const result = await signInWithGoogle();
    if (result) {
      const { userInfo, tokens } = result;
      router.push({
        pathname: "/(onboarding)/step3",
        params: {
          fullname: userInfo.given_name,
          email: userInfo.email,
          googleData: JSON.stringify({
            profilePicture: userInfo.picture,
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
          })
        },
      });
    }
  };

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
            onPress={handleGoogleSignIn}
            leftIcon={<AntDesign name="google" size={20} color="#fff" />}
          >
              {googleLoading ? "Cargando..." : "Continuar con Google"}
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
