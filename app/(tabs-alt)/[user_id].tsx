import Toast from "@/components/Toast";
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
import fetchWithAuth from "@/utils/fetchWithAuth";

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
  const isOwnProfile = user_id === currentUser.id || !user_id || user_id === "me";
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
        const userData = await fetchUserById(user_id as string);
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

  const handleBack = () => router.push("/(tabs)/search?overlay=1");
  const handleEdit = () => router.push("/(tabs-alt)/settings/profile?from=profile");
  const handleFollow = async () => {
    setProfileUser(prev => (prev ? { ...prev, followersCount: prev.followersCount + (prev.isFollowing ? -1 : 1), isFollowing: !prev.isFollowing } : null));
    try {
      const res = await usersService.followUser((userToShow?.id || user_id) as string);
      if (res === null) {
        setProfileUser(prev => (prev ? { ...prev, isFollowing: !prev.isFollowing } : null));
        setToast({ visible: true, message: 'Error al actualizar el estado de seguimiento', type: 'error' });
      }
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

  const isArtist = userToShow.role === 'artist';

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

async function fetchUserById(userId: string) {
  const API_USERS_URL = process.env.EXPO_PUBLIC_USERS_SERVICE_URL || 'http://localhost:8002';

  try {
    // Primero intenta obtenerlo como artista
    const artistResponse = await fetchWithAuth(`${API_USERS_URL}/users/artist/${userId}`);
    if (artistResponse.ok) {
      const artistData = await artistResponse.json();
      return { ...artistData, id: userId, role: 'artist', photo: artistData.photoProfile };
    }
    
    // Si no es artista, obténlo como listener
    const listenerResponse = await fetchWithAuth(`${API_USERS_URL}/users/${userId}/profile`);
    if (listenerResponse.ok) {
      const listenerData = await listenerResponse.json();
      return { ...listenerData, id: userId, role: 'listener' };
    }
    
    throw new Error('Usuario no encontrado');
  } catch (error) {
    throw error;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});