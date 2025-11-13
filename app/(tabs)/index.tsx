import React, { useState } from "react";
import { View, StyleSheet, TouchableOpacity } from "react-native";
import Header from "@/components/tabs/Header";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
import Toast from "@/components/toasts/Toast";
import WelcomeModal from "@/components/modals/WelcomeModal";
import { usePlaylists } from "@/context/playlist-context";
import { HistoryIcon } from "@/utils/icons";
import HomePage from "@/features/home";
import { router } from "expo-router";

export default function HomeScreen() {
  const { refreshLikedSongs} = usePlaylists();
  const { user, isNewUser, setIsNewUser } = useUser();
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "error" | "success";
  }>({ visible: false, message: "", type: "error" });
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);

  React.useEffect(() => {
    const fetchUser = async () => {
      if (isNewUser) {
          setShowWelcomeModal(true);
        }
    };
    fetchUser();
    refreshLikedSongs();
  }, [isNewUser]);

  const handleCloseWelcomeModal = () => {
    setShowWelcomeModal(false);
    setIsNewUser(false);
  };

  return (
    <View style={styles.container}>
      <Header 
        username={user.username} 
        photo={user.profilePhoto}
        secondRightCorner={
          <TouchableOpacity 
            onPress={() => router.push("/(tabs)/history")}>
            <HistoryIcon size={24} />
          </TouchableOpacity>
        }
      />
      <HomePage />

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
});