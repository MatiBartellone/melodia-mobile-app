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
import * as AuthSession from "expo-auth-session";
import fetchWithAuth from "@/utils/fetchWithAuth";
import { authService } from "@/services/authService";

export default function RegisterScreen() {

  // TODO: refact flow
  const router = useRouter();
  WebBrowser.maybeCompleteAuthSession();
  const ANDROID_CLIENT_ID = (Constants?.expoConfig as any)?.extra?.GOOGLE_ANDROID_CLIENT_ID || "REPLACE_WITH_ANDROID_CLIENT_ID";
  const discovery = AuthSession.useAutoDiscovery("https://accounts.google.com");
  let redirectUri = AuthSession.makeRedirectUri({ scheme: "com.melodia.is2.app" });
  console.log('Google auth discovery:', discovery);
  console.log('Google auth redirectUri:', redirectUri);

  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: ANDROID_CLIENT_ID,
      scopes: ["openid", "profile", "email"],
      redirectUri,
    },
    discovery
  );
  

  useEffect(() => {
    console.log('Google auth response:', response);
    if (response?.type === "success") {
      const { authentication } = response;
      const idToken = (authentication as any)?.idToken;
      const accessToken = (authentication as any)?.accessToken;
      console.log("Google auth success, idToken:", idToken, "accessToken:", accessToken);
    } else if (response?.type === "error") {
      console.error("Google auth error:", response);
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
            onPress={async () => {
              if (!request) {
                Alert.alert("No auth request", "Google auth request not ready yet.");
                return;
              }

              try {
                const result = await promptAsync();
                  console.log('promptAsync result', result);

                if (result.type === "success") {
                  const urlParams = new URLSearchParams(result.url.split('?')[1]);
                  const code = urlParams.get('code');
                  console.log('\n\nGoogle auth, code:', code);
                  console.log('\nGoogle auth, codeVerifier:', request.codeVerifier);
                  const authData = await authService.googleLogin(code || '', request.codeVerifier || '');
                  console.log('\n\n\nGoogle auth success, authData:', authData);



                }
              } catch (error) {
                console.error('Error during Google auth:', error);
              }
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
