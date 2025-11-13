import { useRouter } from "expo-router";
import { useGoogleAuth } from "@/features/auth/hooks/useGoogleAuth";
import { authService } from "@/services/authService";
import { useLoading } from "@/contexts/LoadingContext";
import { useAuth } from "@/context/auth-context";

export const useGoogleSignIn = () => {
  const router = useRouter();
  const { signInWithGoogle } = useGoogleAuth();
  const { signIn } = useAuth();
  const { showLoading, hideLoading } = useLoading();

  const handleGoogleSignIn = async () => {
    showLoading();
    const googleExchangeRes = await signInWithGoogle();
    if (!googleExchangeRes) {
      hideLoading();
      return;
    }

    const { userInfo, tokens } = googleExchangeRes;
    try {
      // Intenta iniciar sesión con Google
      await authService.googleLogin(userInfo.email, tokens.accessToken, tokens.refreshToken);
      hideLoading();
      signIn();
      router.replace("/(tabs)");
    } catch (error: any) {
      // Si falla, que se registre
      hideLoading();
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

  return { handleGoogleSignIn };
};