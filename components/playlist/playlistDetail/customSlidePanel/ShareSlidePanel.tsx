import React, { useEffect, useState } from "react";
import AppText from "@/components/AppText";
import SlidePanel from "@/components/SlidePanel";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
import { usersService } from "@/services/usersService";
import { TouchableOpacity, View, StyleSheet, ScrollView, Image } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { MusicalNoteIcon } from "@/utils/icons";

interface ShareSlidePanelProps {
  visible: boolean;
  setSlidePanelVisible: (visible: boolean) => void;
  onShareWithFriend: (friendId: string) => void;
  onShareExternally: () => void;
  onCopyLink: () => void;
  itemPhotoUrl: string | null;
}
type Friend = { id: string; username: string; profilePhoto: string | null };

export default function ShareSlidePanel({
  visible,
  setSlidePanelVisible,
  onShareWithFriend,
  onShareExternally,
  onCopyLink,
  itemPhotoUrl,
}: ShareSlidePanelProps) {
  const { user } = useUser();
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
      <AppText weight="bold" style={{ color: COLORS.textPrimary, padding: 16, fontSize: 20, textAlign: "center" }}>
        Compartir con amigos
      </AppText>

      <View style={styles.itemPhotoContainer}>
        {itemPhotoUrl ? (
          <Image source={{ uri: itemPhotoUrl }} style={styles.itemPhoto} />
        ) : (
          <View style={styles.itemPhotoPlaceholder}>
            <MusicalNoteIcon color={COLORS.textSecondary} size={48} />
          </View>
        )}
      </View>

      {loadingFriends ? (
        <AppText style={{ color: COLORS.textPrimary, paddingHorizontal: 16 }}>Cargando amigos...</AppText>
      ) : !user?.id ? (
        <AppText style={{ color: COLORS.textPrimary, paddingHorizontal: 16 }}>Inicia sesión para ver tus amigos</AppText>
      ) : friends.length === 0 ? (
        <AppText style={{ color: COLORS.textPrimary, paddingHorizontal: 16 }}>No tienes amigos para compartir</AppText>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.friendsCarousel} contentContainerStyle={styles.friendsCarouselContent}>
          {friends.map((f) => (
            <TouchableOpacity key={f.id} style={styles.friendItem} onPress={() => onShareWithFriend(f.id)}>
              <View style={styles.friendPhotoContainer}>
                {f.profilePhoto ? (
                  <Image source={{ uri: f.profilePhoto }} style={styles.friendPhoto} />
                ) : (
                  <View style={styles.friendPhotoPlaceholder}>
                    <MaterialIcons name="person" size={32} color={COLORS.textSecondary} />
                  </View>
                )}
              </View>
              <AppText style={styles.friendName} numberOfLines={1}>
                {f.username}
              </AppText>
            </TouchableOpacity>
          ))}
        </ScrollView>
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
  friendsCarousel: {
    maxHeight: 100,
    marginBottom: 16,
  },
  friendsCarouselContent: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  friendItem: {
    alignItems: "center",
    marginRight: 16,
    width: 80,
  },
  friendPhotoContainer: {
    marginBottom: 8,
  },
  friendPhoto: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.background,
  },
  friendPhotoPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.background,
    justifyContent: "center",
    alignItems: "center",
  },
  friendName: {
    color: COLORS.textPrimary,
    fontSize: 12,
    textAlign: "center",
  },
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
  itemPhotoContainer: {
    alignItems: "center",
    marginBottom: 16,
  },
  itemPhoto: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.background,
  },
  itemPhotoPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.background,
    justifyContent: "center",
    alignItems: "center",
  },
});