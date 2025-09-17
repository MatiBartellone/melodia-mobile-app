import { useRouter } from "expo-router";
import VerifyCodeInput from "../../components/VerifyCodeInput";
import OnboardingLayout from "../../components/OnboardingScreenLayout";
import AppText from "@/components/AppText";
import { View } from "react-native";
import NextBtn from "@/components/buttons/NextBtn";
import { useState } from "react";
import { COLORS } from "@/constants/colors";

export default function OnboardingVerifyCode() {
  const router = useRouter();
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (process.env.EXPO_PUBLIC_VERIFY_EMAIL === "true") {
      // Acá se llamaría al endpoint de verificación para onboarding
      // await api.verifyCode(code);
    }

    router.push("/(onboarding)/step2");
  };

  return (
    <OnboardingLayout step={2}>
      <AppText
        weight="bold"
        style={{
          fontSize: 28,
          color: "#fff",
          lineHeight: 30,
          textAlign: "left",
        }}
      >
        Ingresa el código enviado al email anterior
      </AppText>
      <VerifyCodeInput code={code} setCode={setCode} />
      <NextBtn onPress={handleSubmit} disabled={code.join("").length !== 6}>
        Verificar
      </NextBtn>
      {error ? (
        <AppText style={{ color: COLORS.error, marginTop: 10, fontSize: 14 }}>
          {error}
        </AppText>
      ) : null}
    </OnboardingLayout>
  );
}
