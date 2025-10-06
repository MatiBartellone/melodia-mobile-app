import Toast from "@/components/Toast";
import { useState } from "react";
import { View, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useUser } from "@/context/user-context";
import ArtistUserProfile from "@/components/profile/ArtistUserProfile";
import ListenerUserProfile from "@/components/profile/ListenerUserProfile";

export default function UserProfileScreen() {
  const { user } = useUser();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const isArtist = user.role === 'artist';

  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "success" | "error";
  }>({
    visible: false,
    message: "",
    type: "success",
  });

  // Handlers comunes
  const handleBack = () => router.push("/(tabs)");
  const handleEdit = () => router.push("/(tabs-alt)/user_config");

  return (
    <View style={styles.container}>
      {/* Renderizar vista según el tipo de usuario */}
      {isArtist ? (
        <ArtistUserProfile
          insets={insets}
          onBack={handleBack}
          onEdit={handleEdit}
        />
      ) : (
        <ListenerUserProfile
          insets={insets}
          onBack={handleBack}
          onEdit={handleEdit}
        />
      )}

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0B0B",
  },
});