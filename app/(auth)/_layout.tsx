import { Redirect, Stack } from "expo-router";
import { useAuth } from "../../context/auth-context";

export default function AuthRoutesLayout() {
  const { isSignedIn } = useAuth();

  return isSignedIn ? <Redirect href="/" /> : <Stack screenOptions={{ headerShown: false }} />;
}