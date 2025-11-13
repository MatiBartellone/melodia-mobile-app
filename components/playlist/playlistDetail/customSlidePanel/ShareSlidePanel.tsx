import React, { useEffect, useState } from "react";
import AppText from "@/components/AppText";
import SlidePanel from "@/components/SlidePanel";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
import { usersService } from "@/services/usersService";
import { TouchableOpacity, View, StyleSheet } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

interface ShareSlidePanelProps {
  visible: boolean;
  setSlidePanelVisible: (visible: boolean) => void;
  onShareWithFriend: (friendId: string) => void;
  onShareExternally: () => void;
  onCopyLink: () => void;
}

export default function ShareSlidePanel({
  visible,
  setSlidePanelVisible,
  onShareWithFriend,
  onShareExternally,
  onCopyLink,
}: ShareSlidePanelProps) {
  const { user } = useUser();
  type Friend = { id: string; username: string };
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(false);

  useEffect(() => {
    const loadFriends = async () => {
      if (!user?.id) return;

      setLoadingFriends(true);
      try {
        const fetchedFriends = (await usersService.getFriends(user.id)) as Friend[];
        setFriends(fetchedFriends);
      } catch (error) {
        console.error("Error fetching friends:", error);
      } finally {
        setLoadingFriends(false);
      }
    };

    if (visible) {
      loadFriends();
    }
  }, [visible, user?.id]);

  return (
    <SlidePanel visible={visible} onClose={() => setSlidePanelVisible(false)} direction="bottom" panelHeight={680}>
      <AppText weight="bold" style={{ color: COLORS.textPrimary, padding: 16 }}>
        Compartir con amigos
      </AppText>

      {loadingFriends ? (
        <AppText style={{ color: COLORS.textPrimary, paddingHorizontal: 16 }}>Cargando amigos...</AppText>
      ) : !user?.id ? (
        <AppText style={{ color: COLORS.textPrimary, paddingHorizontal: 16 }}>Inicia sesión para ver tus amigos</AppText>
      ) : friends.length === 0 ? (
        <AppText style={{ color: COLORS.textPrimary, paddingHorizontal: 16 }}>No tienes amigos para compartir</AppText>
      ) : (
        <React.Fragment>
          {friends.map((f) => (
            <AppText key={f.id} style={{ color: COLORS.textPrimary, paddingHorizontal: 16, paddingVertical: 6 }}>
              {f.username}
            </AppText>
          ))}
        </React.Fragment>
      )}

      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.button} onPress={onCopyLink}>
          <MaterialIcons name="link" size={24} color={COLORS.textPrimary} />
          <AppText style={styles.buttonText}>Copiar enlace</AppText>
        </TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={onShareExternally}>
          <MaterialIcons name="share" size={24} color={COLORS.textPrimary} />
          <AppText style={styles.buttonText}>Compartir</AppText>
        </TouchableOpacity>
      </View>
    </SlidePanel>
  );
}

const styles = StyleSheet.create({
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.textSecondary,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    padding: 8,
  },
  buttonText: {
    marginLeft: 8,
    color: COLORS.textPrimary,
  },
});