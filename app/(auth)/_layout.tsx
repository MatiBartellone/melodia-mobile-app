import { Redirect, Stack } from "expo-router";
import { useAuth } from "../../context/auth-context";

export default function AuthRoutesLayout() {
  const { isSignedIn } = useAuth();

  // Si aún no se sabe si está autenticado, no renderices nada
  if (isSignedIn === undefined) return null;

  // Si está autenticado, redirige fuera de (auth)
  if (isSignedIn) return <Redirect href="/(tabs)" />;

  // Si no está autenticado, muestra las pantallas de auth
  return <Stack screenOptions={{ headerShown: false }} />;
}