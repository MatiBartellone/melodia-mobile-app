import React, { useEffect } from "react";
import { Image, View, Alert } from "react-native";
import { useRouter } from "expo-router";
import AuthBaseLayout from "../../components/AuthBaseLayout";
import AppText from "../../components/AppText";
import AccentBtn from "@/components/buttons/AccentBtn";
import GhostBtn from "@/components/buttons/GhostBtn";
import { commonAuthStyles } from "../../assets/styles/auth.styles";
import { AntDesign } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import Constants from "expo-constants";

export default function RegisterScreen() {
  const router = useRouter();

  WebBrowser.maybeCompleteAuthSession();

  const ANDROID_CLIENT_ID = (Constants?.expoConfig as any)?.extra?.GOOGLE_ANDROID_CLIENT_ID || "REPLACE_WITH_ANDROID_CLIENT_ID";

  const [request, response, promptAsync] = Google.useAuthRequest(({
    androidClientId: ANDROID_CLIENT_ID,
    scopes: ["profile", "email"],
  } as any) as any);

  useEffect(() => {
    if (response?.type === "success") {
      const { authentication } = response;
      const idToken = (authentication as any)?.idToken;
      const accessToken = (authentication as any)?.accessToken;

      Alert.alert("Google auth success", `idToken: ${idToken ? "(received)" : "(none)"}\naccessToken: ${accessToken ? "(received)" : "(none)"}`);

      // Example: POST idToken to your backend
      // fetch(`${Constants?.expoConfig?.extra?.AUTH_SERVICE_URL}/auth/google`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ idToken }),
      // }).then(...)
    } else if (response?.type === "error") {
      Alert.alert("Google auth error", JSON.stringify(response));
    }
  }, [response]);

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
            onPress={() => {
              if (!request) {
                Alert.alert("No auth request", "Google auth request not ready yet.");
                return;
              }
              
              console.log('ANDROID_CLIENT_ID (from Constants):', ANDROID_CLIENT_ID);
              console.log('Google auth request redirectUri:', request?.redirectUri);
              Alert.alert('Debug', `clientId: ${ANDROID_CLIENT_ID}\nredirectUri: ${request?.redirectUri}`);

              (promptAsync as any)({ useProxy: false });
            }}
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
