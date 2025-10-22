import { useRouter } from "expo-router";
import { useGoogleAuth } from "@/features/auth/hooks/useGoogleAuth";
import { authService } from "@/services/authService";

export const useGoogleSignIn = () => {
  const router = useRouter();
  const { googleLoading, signInWithGoogle } = useGoogleAuth();

  const handleGoogleSignIn = async () => {
    const googleExchangeRes = await signInWithGoogle();
    if (!googleExchangeRes) {
      return;
    }

    const { userInfo, tokens } = googleExchangeRes;
    try {
      // Intenta iniciar sesión con Google
      await authService.googleLogin(userInfo.email, tokens.accessToken, tokens.refreshToken);
      router.replace("/(tabs)");
    } catch (error: any) {
      // Si falla, que se registre
      router.push({
        pathname: "/(onboarding)/step3",
        params: {
          fullname: userInfo.given_name,
          email: userInfo.email,
          googleData: JSON.stringify({
            profilePicture: userInfo.picture,
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
          }),
        },
      });
    }
  };

  return { googleLoading, handleGoogleSignIn };
};