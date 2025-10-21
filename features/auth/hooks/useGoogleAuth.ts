import { useCallback, useRef, useState } from 'react';
import * as AuthSession from 'expo-auth-session';
import { Alert } from 'react-native';
import { exchangeCodeForToken, fetchUserInfo } from '../services/googleAuthService';

type GoogleUserInfo = {
  email: string;
  given_name: string;
  family_name?: string;
  picture?: string;
  locale?: string;
};

type AuthTokens = {
  accessToken: string;
  refreshToken?: string;
};

type GoogleAuthResponse = {
  userInfo: GoogleUserInfo;
  tokens: AuthTokens;
} | null;

const processAuthCode = async (code: string, codeVerifier: string | undefined, clientId: string) => {
  if (!codeVerifier) {
    throw new Error("Missing PKCE code verifier");
  }

  const tokens = await exchangeCodeForToken(code, codeVerifier, clientId);
  const userInfo = await fetchUserInfo(tokens.access_token);
  
  return {
    userInfo,
    tokens: {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
    }
  };
};

export const useGoogleAuth = () => {
  const ANDROID_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || "";
  const [googleLoading, setIsLoading] = useState(false);
  const handledCodeRef = useRef<string | null>(null);

  const [request, _, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: ANDROID_CLIENT_ID,
      scopes: ["openid", "profile", "email"],
      redirectUri: AuthSession.makeRedirectUri({ scheme: "com.melodia.is2.app" }),
    },
    { authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth' }
  );

  const handleGoogleResponse = useCallback(async (response: AuthSession.AuthSessionResult): Promise<GoogleAuthResponse> => {
    if (response.type !== "success") {
      if (response.type === "error") {
        console.error("Google auth error:", response.error);
        Alert.alert("Authentication Error", "Failed to sign in with Google. Please try again.");
      }
      return null;
    }

    const { code } = response.params;
    if (!code) {
      console.error("No authorization code in response");
      return null;
    }

    if (handledCodeRef.current === code) {
      return null;
    }
    handledCodeRef.current = code;

    setIsLoading(true);
    try {
      return await processAuthCode(code, request?.codeVerifier, ANDROID_CLIENT_ID);
    } catch (error) {
      console.error("Error in Google auth:", error);
      Alert.alert("Error", "Failed to authenticate with Google. Please try again.");
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [request?.codeVerifier]);

  const signInWithGoogle = useCallback(async () => {
    try {
      const result = await promptAsync();
      return handleGoogleResponse(result);
    } catch (error) {
      console.error("Error in Google auth prompt:", error);
      Alert.alert("Error", "Failed to start Google authentication. Please try again.");
      return null;
    }
  }, [handleGoogleResponse, promptAsync]);

  return {
    googleLoading,
    signInWithGoogle,
  };
};
