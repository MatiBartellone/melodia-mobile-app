import React, { useState } from "react";
import { useRouter } from "expo-router";
import { View, TouchableOpacity, StyleSheet, Dimensions } from "react-native";
import { Feather } from "@expo/vector-icons";
import InputContainer from "@/components/InputContainer";
import { useAuth, authService } from "../../context/auth-context";
import AuthScreenLayout from "@/components/AuthScreenLayout";
import AppText from "@/components/AppText";
import { commonAuthStyles } from "@/assets/styles/auth.styles";

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function LoginIndex() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    try {
      setIsLoading(true);
      setEmailError("");
      setPasswordError("");

      if (!isValidEmail(email)) {
        setEmailError("Por favor ingresa un email válido.");
        return;
      }
      if (!password) {
        setPasswordError("Por favor ingresa tu contraseña.");
        return;
      }

      // Llamada a la API
      const response = await authService.login({ email, password });
      
      // Guardar tokens (AsyncStorage o el contexto de auth)
      // await AsyncStorage.setItem('access_token', response.access_token);
      // await AsyncStorage.setItem('refresh_token', response.refresh_token);

      // Si el login es exitoso:
      signIn();
      router.replace("/(app)");
    } catch (error: any) {
      console.error("Error en login:", error);
      
      console.log(error.message)
      // Manejo errores
      if (error.message.includes('401')) {
        setPasswordError("Email o contraseña incorrectos");
      } else if (error.message.includes('404')) {
        setEmailError("El email no está asociado a ninguna cuenta.");
      } else {
        setPasswordError("Error de conexión. Intenta nuevamente.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthScreenLayout>
      <View style={[styles.container, { width: "90%" }]}>
        <TouchableOpacity style={styles.iconWrapper} onPress={router.back}>
          <Feather name="arrow-left" size={30} color="#fff" />
        </TouchableOpacity>
        <AppText weight="medium" style={styles.title}>
          Iniciar sesión
        </AppText>
      </View>
      <View
        style={[
          commonAuthStyles.container,
          { width: "90%", justifyContent: "flex-start", paddingVertical: 20 },
        ]}
      >
        <View style={styles.content}>
          <InputContainer
            showHelperError={true}
            label="Email"
            placeholder="ejemplo@correo.com"
            hideNextBtn
            keyboardType="email-address"
            validationType="email"
            helperText={emailError}
            onChangeText={(value) => {
              setEmail(value);
              // Limpiar errores cuando el usuario empiece a escribir
              if (emailError) setEmailError("");
              if (passwordError) setPasswordError("");
            }}
            onNext={(value) => {
              setEmail(value);
            }}
          />
          <InputContainer
            showHelperError={true}
            label="Contraseña"
            placeholder="********"
            buttonText={"Iniciar sesión"}
            helperText={passwordError}
            onChangeText={(value) => {
              setPassword(value);
              // Limpiar errores cuando el usuario empiece a escribir
              if (passwordError) setPasswordError("");
              if (emailError) setEmailError("");
            }}
            onNext={(value) => {
              setPassword(value);
              handleLogin();
            }}
          />
        </View>
      </View>
    </AuthScreenLayout>
  );
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  container: {
    width: width * 0.9,
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  iconWrapper: {
    position: "absolute",
    left: 0,
  },
  title: {
    color: "#fff",
    fontSize: 18,
  },
  content: {
    width: width * 0.9,
  },
});
