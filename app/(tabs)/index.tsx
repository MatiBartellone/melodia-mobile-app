import React, { useState } from "react";
import { View, StyleSheet, TouchableOpacity } from "react-native";
import Header from "@/components/tabs/Header";
import FriendsActivityFeed from "@/components/home/FriendsActivityFeed";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
import Toast from "@/components/toasts/Toast";
import WelcomeModal from "@/components/modals/WelcomeModal";
import { usePlaylists } from "@/context/playlist-context";
import { HistoryIcon, BellIcon } from "@/utils/icons";
import HomePage from "@/features/home";
import { router, useFocusEffect } from "expo-router";
import AppText from "@/components/AppText";
import { ScrollView } from "react-native-gesture-handler";
import { orchestratorService } from "@/services/orchestratorService";
import { notificationsService } from "@/services/notificationsService";

const METRICS_SERVICE_URL = process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/metrics" || "http://localhost:8007";

export default function HomeScreen() {
  const { refreshLikedSongs} = usePlaylists();
  const { user, isNewUser, setIsNewUser } = useUser();
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "error" | "success";
  }>({ visible: false, message: "", type: "error" });
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  React.useEffect(() => {
    const fetchUser = async () => {
      if (isNewUser) {
          setShowWelcomeModal(true);
        }
    };
    fetchUser();
    refreshLikedSongs();
  }, [isNewUser]);

  useFocusEffect(
    React.useCallback(() => {
      const loadUnreadCount = async () => {
        const count = await notificationsService.getUnreadCount();
        setUnreadCount(count);
      };
      loadUnreadCount();
    }, [])
  );

  const handleCloseWelcomeModal = () => {
    setShowWelcomeModal(false);
    setIsNewUser(false);
  };

  React.useEffect(() => {
    const registerNewUser = async () => {
      if (isNewUser && user?.id) {
        try {
          const taskPayload = {
            endpoint: `${METRICS_SERVICE_URL}/register-user`,
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            payload: {
              user_id: user.id,
              region: user.country,
            },
            max_attempts: 3,
            timeout: 30,
          };
          await orchestratorService.enqueueTask(taskPayload);
        } catch (error) {
          console.error("Error enqueuing task for register-user:", error);
        }
      }
    };

    registerNewUser();
  }, [isNewUser, user?.id]);

  return (
    <View style={styles.container}>
      <Header 
        username={user.username} 
        photo={user.profilePhoto}
        firstRightCorner={
          <TouchableOpacity 
            onPress={() => router.push("/(tabs)/notifications")}
            style={styles.iconButton}
          >
            <BellIcon size={24} unreadCount={unreadCount} />
          </TouchableOpacity>
        }
        secondRightCorner={
          <TouchableOpacity 
            onPress={() => router.push("/(tabs)/history")}
            style={styles.iconButton}
          >
            <HistoryIcon size={24} />
          </TouchableOpacity>
        }
      />
      <HomePage />
      
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <AppText weight="bold" style={styles.title}>
            HomePage
          </AppText>
          
          {/* Feed de actividad de amigos */}
          <View style={styles.section}>
            <AppText weight="bold" style={styles.sectionTitle}>
              Actividad de amigos
            </AppText>
            <FriendsActivityFeed userId={user.id || ""} />
          </View>
        </View>
      </ScrollView>

      <WelcomeModal
        visible={showWelcomeModal}
        onClose={handleCloseWelcomeModal}
        userRole={user.role === "artist" || user.role === "listener" ? user.role : "listener"}
        username={user.username || ""}
      />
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

  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  title: {
    fontSize: 28,
    color: COLORS.textPrimary,
    marginBottom: 24,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  placeholder: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  iconButton: {
    padding: 8,
  },
});