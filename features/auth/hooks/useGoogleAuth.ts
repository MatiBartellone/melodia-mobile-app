import * as React from 'react';
import * as AuthSession from 'expo-auth-session';
import { Alert } from 'react-native';

type GoogleUserInfo = {
  email: string;
  given_name: string;
  family_name?: string;
  picture?: string;
  locale?: string;
};

export const useGoogleAuth = () => {
  const ANDROID_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || "";
  const [isLoading, setIsLoading] = React.useState(false);
  const handledCodeRef = React.useRef<string | null>(null);

  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: ANDROID_CLIENT_ID,
      scopes: ["openid", "profile", "email"],
      redirectUri: AuthSession.makeRedirectUri({ scheme: "com.melodia.is2.app" }),
    },
    { authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth' }
  );

  const exchangeCodeForToken = async (code: string, codeVerifier: string) => {
    const tokenEndpoint = 'https://oauth2.googleapis.com/token';
    
    const response = await fetch(tokenEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        code,
        client_id: ANDROID_CLIENT_ID,
        redirect_uri: AuthSession.makeRedirectUri({ scheme: "com.melodia.is2.app" }),
        grant_type: 'authorization_code',
        code_verifier: codeVerifier,
      }).toString(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to exchange code for tokens');
    }

    return response.json();
  };

  const fetchUserInfo = async (accessToken: string): Promise<GoogleUserInfo> => {
    try {
      const response = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
        headers: { 
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
      });
      
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error_description || `Error getting user info: ${response.statusText}`);
      }
      
      const userInfo = await response.json();
      
      if (!userInfo.email || !userInfo.given_name) {
        throw new Error('Google response is missing required user information');
      }
      
      return userInfo as GoogleUserInfo;
    } catch (error) {
      console.error('Error in fetchUserInfo:', error);
      throw new Error('Could not get user information. Please try again.');
    }
  };

  const handleGoogleResponse = React.useCallback(async (response: AuthSession.AuthSessionResult) => {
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

    try {
      setIsLoading(true);
      const codeVerifier = request?.codeVerifier;
      if (!codeVerifier) {
        throw new Error("Missing PKCE code verifier");
      }

      const tokens = await exchangeCodeForToken(code, codeVerifier);
      console.debug("Successfully exchanged Google code for tokens:", tokens);
      const userInfo = await fetchUserInfo(tokens.access_token);
      console.debug("Successfully fetched user info: ", userInfo);

      return {
        userInfo,
        tokens: {
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
        }
      };
    } catch (error) {
      console.error("Google authentication error:", error);
      Alert.alert("Error", "Could not complete sign in. Please try again.");
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [request]);

  const signInWithGoogle = React.useCallback(async () => {
    if (!request) {
      Alert.alert("Not Ready", "Google authentication is not ready yet. Please try again.");
      return null;
    }

    try {
      console.debug("Sending request to Google...");
      const result = await promptAsync();
      console.debug("Google response:", result);
      return await handleGoogleResponse(result);
    } catch (error) {
      console.error("Google sign-in error:", error);
      Alert.alert("Error", "Failed to start Google sign-in. Please try again.");
      return null;
    }
  }, [handleGoogleResponse, promptAsync, request]);

  return {
    googleLoading: isLoading,
    signInWithGoogle,
  };
};
