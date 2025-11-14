import Toast from "@/components/toasts/Toast";
import { useEffect, useState } from "react";
import { View, StyleSheet, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useUser } from "@/context/user-context";
import ArtistUserProfile from "@/components/profile/ArtistUserProfile";
import ListenerUserProfile from "@/components/profile/ListenerUserProfile";
import { COLORS } from "@/constants/colors";
import { User } from "@/types/user";
import usersService from "@/services/usersService";
import { orchestratorService } from "@/services/orchestratorService";

const METRICS_SERVICE_URL = process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/metrics";

export default function UserProfileScreen() {
  const { user: currentUser } = useUser();
  const { user_id } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "success" | "error";
  }>({
    visible: false,
    message: "",
    type: "success",
  });

  // Determinar si es nuestro propio perfil o el de otro usuario
  const isOwnProfile =
    user_id === currentUser.id || !user_id || user_id === "me";
  const userToShow = isOwnProfile ? currentUser : profileUser;

  useEffect(() => {
    const fetchUserProfile = async () => {
      if (isOwnProfile) {
        setProfileUser(currentUser);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const userData = await usersService.fetchUserById(user_id as string);
        setProfileUser(userData);
      } catch (error) {
        setToast({ visible: true, message: "Error al cargar el perfil del usuario", type: "error" });
        console.error("Error fetching user profile:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserProfile();
  }, [user_id, currentUser]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.push("/(tabs)");
    }
  };
  const handleEdit = () => router.push("/(tabs-alt)/settings/profile?from=profile");
  const handleFollow = async () => {
    setProfileUser(prev => (prev ? { ...prev, followersCount: prev.followersCount + (prev.isFollowing ? -1 : 1), isFollowing: !prev.isFollowing } : null));
    try {
      const res = await usersService.followUser((userToShow?.id || user_id) as string);
      if (res === null) {
        setProfileUser(prev => (prev ? { ...prev, isFollowing: !prev.isFollowing } : null));
        setToast({ visible: true, message: 'Error al actualizar el estado de seguimiento', type: 'error' });
      } else {
        if (!userToShow?.isFollowing) {
          const taskPayload = {
            endpoint:
              `${METRICS_SERVICE_URL}/follow-user`,
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            payload: {
              user_id: currentUser?.id,
              target_user_id: userToShow?.id || user_id,
              region: currentUser?.country,
              target_region: userToShow?.country || "AR",
            },
            max_attempts: 3,
            timeout: 30,
          };
          await orchestratorService.enqueueTask(taskPayload);
        }
      }
      const userData = await usersService.fetchUserById(user_id as string);
      setProfileUser(userData);
    } catch (e) {
      setProfileUser(prev => (prev ? { ...prev, isFollowing: !prev.isFollowing } : null));
      setToast({ visible: true, message: 'Error al actualizar el estado de seguimiento', type: 'error' });
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#1DB954" />
      </View>
    );
  }

  if (!userToShow) {
    return (
      <View style={[styles.container, styles.centered]}>
        {/* Mensaje de error o usuario no encontrado */}
      </View>
    );
  }

  const isArtist = userToShow.role === "artist";

  return (
    <View style={styles.container}>
      {isArtist ? (
        <ArtistUserProfile
          insets={insets}
          onBack={handleBack}
          onAction={isOwnProfile ? handleEdit : handleFollow}
          user={userToShow}
          isOwnProfile={isOwnProfile}
        />
      ) : (
        <ListenerUserProfile
          insets={insets}
          onBack={handleBack}
          onAction={isOwnProfile ? handleEdit : handleFollow}
          user={userToShow}
          isOwnProfile={isOwnProfile}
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
    backgroundColor: COLORS.background,
  },
  centered: {
    justifyContent: "center",
    alignItems: "center",
  },
});
