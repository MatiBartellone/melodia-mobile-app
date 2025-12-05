import Toast from "@/components/toasts/Toast";
import { useEffect, useState, useRef } from "react";
import { View, StyleSheet, ActivityIndicator, Modal, Pressable, TouchableOpacity, ImageBackground, ScrollView, Animated, Dimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppText from "@/components/AppText";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useUser } from "@/context/user-context";
import ArtistUserProfile from "@/components/profile/ArtistUserProfile";
import ListenerUserProfile from "@/components/profile/ListenerUserProfile";
import { COLORS } from "@/constants/colors";
import { User } from "@/types/user";
import usersService from "@/services/usersService";
import { orchestratorService } from "@/services/orchestratorService";
import { recommendationsService } from "@/services/recommendationsService";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";

const METRICS_SERVICE_URL = process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/metrics";
const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const PROFILE_SIZE = 120;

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
          // If following an artist, trigger recommendations refresh
          try {
            if ((userToShow?.role || "") === "artist") {
              recommendationsService.refreshFromActivity({
                user_id: currentUser?.id,
                event_type: "follow",
                item_id: userToShow?.id || user_id,
                metadata: { artist_name: userToShow?.username },
              }).catch((e) => console.warn("refreshFromActivity failed:", e));
            }
          } catch (e) {
            console.warn("refreshFromActivity error:", e);
          }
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
      <View style={styles.container}>
        <Animated.View style={styles.stickyHeader}>
          <LinearGradient
            colors={[COLORS.background, COLORS.tertiary]}
            style={[styles.stickyHeaderGradient, { paddingTop: insets.top }]}
          >
            <TouchableOpacity onPress={handleBack} style={styles.stickyBackBtn}>
              <Feather name="arrow-left" size={24} color="#fff" />
            </TouchableOpacity>

            <AppText weight="bold" style={styles.stickyHeaderTitle}>
              Perfil
            </AppText>

            <View style={styles.stickyRightSpace} />
          </LinearGradient>
        </Animated.View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.skeletonHeaderSection}>
            <View style={styles.skeletonProfileRow}>
              <View style={styles.skeletonCircle} />
              <View style={styles.skeletonUserInfo}>
                <View style={styles.skeletonTitleBar} />
                <View style={styles.skeletonSubtitleBar} />
              </View>
            </View>
            <View style={styles.skeletonButtonRow}>
              <View style={styles.skeletonButton} />
              <View style={styles.skeletonIconButton} />
            </View>
          </View>
          <View style={styles.skeletonContentSection}>
            <View style={styles.skeletonBioBar} />
            <View style={styles.skeletonBioBar} />
          </View>
          <View style={styles.skeletonList}>
            <View style={styles.skeletonSectionTitle} />
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
          </View>
        </ScrollView>
      </View>
    );
  }

  if (!userToShow) {
    return (
      <View style={styles.container}>
        <Animated.View style={styles.stickyHeader}>
          <LinearGradient
            colors={[COLORS.tertiary, COLORS.background]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={[styles.stickyHeaderGradient, { paddingTop: insets.top }]}
          >
            <TouchableOpacity onPress={handleBack} style={styles.stickyBackBtn}>
              <Feather name="arrow-left" size={24} color="#fff" />
            </TouchableOpacity>

            <AppText weight="bold" style={styles.stickyHeaderTitle}>
              Perfil
            </AppText>

            <View style={styles.stickyRightSpace} />
          </LinearGradient>
        </Animated.View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.skeletonHeaderSection}>
            <View style={styles.skeletonProfileRow}>
              <View style={styles.skeletonCircle} />
              <View style={styles.skeletonUserInfo}>
                <View style={styles.skeletonTitleBar} />
                <View style={styles.skeletonSubtitleBar} />
              </View>
            </View>
            <View style={styles.skeletonButtonRow}>
              <View style={styles.skeletonButton} />
              <View style={styles.skeletonIconButton} />
            </View>
          </View>
          <View style={styles.skeletonContentSection}>
            <View style={styles.skeletonBioBar} />
            <View style={styles.skeletonBioBar} />
          </View>
          <View style={styles.skeletonList}>
            <View style={styles.skeletonSectionTitle} />
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
          </View>
        </ScrollView>

        <Modal visible transparent animationType="fade" onRequestClose={handleBack}>
          <Pressable style={styles.modalOverlay} onPress={handleBack}>
            <Pressable style={styles.modalCard} onPress={() => {}}>
              <View style={styles.modalImageContainer}>
                <ImageBackground
                  source={require("@/assets/images/dark-background.png")}
                  style={styles.modalBg}
                  resizeMode="cover"
                  imageStyle={{ borderRadius: 12 }}
                >
                  <View style={styles.modalContent}>
                    <AppText weight="bold" style={styles.modalTitle}>Parece que hubo un error</AppText>
                    <AppText style={styles.modalText}>Lo sentimos... El perfil no está disponible.</AppText>
                    <TouchableOpacity style={styles.modalButton} onPress={handleBack}>
                      <AppText style={styles.modalButtonText}>Volver</AppText>
                    </TouchableOpacity>
                  </View>
                </ImageBackground>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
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
  stickyHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    height: 90,
  },
  stickyHeaderGradient: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  stickyBackBtn: {
    width: 40,
    height: 40,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  stickyHeaderTitle: {
    flex: 1,
    fontSize: 18,
    color: "#fff",
    textAlign: "center",
  },
  stickyRightSpace: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: 90,
  },
  skeletonHeaderSection: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 20,
  },
  skeletonProfileRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  skeletonCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#1E1E1E",
    marginRight: 16,
  },
  skeletonUserInfo: {
    flex: 1,
    justifyContent: "center",
  },
  skeletonTitleBar: {
    width: "70%",
    height: 24,
    backgroundColor: "#2A2A2A",
    borderRadius: 4,
    marginBottom: 8,
  },
  skeletonSubtitleBar: {
    width: "50%",
    height: 14,
    backgroundColor: "#2A2A2A",
    borderRadius: 4,
  },
  skeletonButtonRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  skeletonButton: {
    flex: 1,
    height: 36,
    backgroundColor: "#2A2A2A",
    borderRadius: 18,
    marginRight: 8,
  },
  skeletonIconButton: {
    width: 32,
    height: 32,
    backgroundColor: "#2A2A2A",
    borderRadius: 16,
  },
  skeletonContentSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: COLORS.background,
  },
  skeletonBioBar: {
    width: "90%",
    height: 14,
    backgroundColor: "#1A1A1A",
    borderRadius: 4,
    marginBottom: 8,
  },
  skeletonList: { 
    width: "100%", 
    paddingHorizontal: 16, 
    marginTop: 12,
    backgroundColor: COLORS.background,
  },
  skeletonSectionTitle: {
    width: "40%",
    height: 20,
    backgroundColor: "#1A1A1A",
    borderRadius: 4,
    marginBottom: 16,
  },
  skeletonItem: { 
    width: "100%", 
    height: 56, 
    backgroundColor: "#1A1A1A", 
    borderRadius: 8, 
    marginBottom: 12,
  },
  modalOverlay: { 
    flex: 1, 
    backgroundColor: "rgba(0,0,0,0.6)", 
    justifyContent: "center", 
    alignItems: "center", 
    paddingHorizontal: 20 
  },
  modalCard: { 
    width: "100%", 
    maxWidth: 320, 
    height: 240, 
    backgroundColor: "transparent", 
    padding: 0, 
    borderRadius: 12, 
    alignItems: "center", 
    justifyContent: "center", 
    overflow: 'hidden' 
  },
  modalImageContainer: { 
    width: "100%", 
    height: "100%", 
    justifyContent: "center", 
    alignItems: "center" 
  },
  modalBg: { 
    width: "100%", 
    height: "100%", 
    justifyContent: "center", 
    alignItems: "center"
  },
  modalContent: {
    width: "100%",
    paddingHorizontal: 24,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center"
  },
  modalTitle: { 
    color: COLORS.textPrimary, 
    fontSize: 18, 
    marginBottom: 10, 
    textAlign: "center", 
    paddingHorizontal: 8 
  },
  modalText: { 
    color: "#ccc", 
    textAlign: "center", 
    marginBottom: 16, 
    fontSize: 14, 
    lineHeight: 20, 
    paddingHorizontal: 12, 
    flexWrap: "wrap" 
  },
  modalButton: { 
    backgroundColor: "rgba(34, 34, 34, 0.9)", 
    paddingVertical: 12, 
    paddingHorizontal: 26, 
    borderRadius: 8 
  },
  modalButtonText: { 
    color: COLORS.textPrimary, 
    fontWeight: "600" 
  },
});
