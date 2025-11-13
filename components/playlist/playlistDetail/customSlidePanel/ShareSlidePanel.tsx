import React from "react";
import AppText from "@/components/AppText";
import SlidePanel from "@/components/SlidePanel";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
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
  const { user, friends, loadingFriends } = useUser();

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
    borderTopColor: COLORS.textSecondary, // Changed to a valid color property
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