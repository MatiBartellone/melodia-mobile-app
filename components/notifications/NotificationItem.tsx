import { useRef } from "react";
import { View, StyleSheet, TouchableOpacity, Image, Animated, PanResponder } from "react-native";
import AppText from "../AppText";
import { Notification } from "@/types/notification";
import { COLORS } from "@/constants/colors";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { Trash2, Check } from "lucide-react-native";
import { MusicalNoteIcon } from "@/utils/icons";

interface NotificationItemProps {
  notification: Notification;
  onPress: () => void;
  onDelete?: (id: string) => void;
  onMarkAsRead?: (id: string) => void;
}

export default function NotificationItem({
  notification,
  onPress,
  onDelete,
  onMarkAsRead,
}: NotificationItemProps) {
  const isUnread = !notification.readAt;
  const translateX = useRef(new Animated.Value(0)).current;
  const swipeThreshold = 80;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10,
      onPanResponderMove: (_, g) => {
        if (g.dx > 0) {
          translateX.setValue(Math.min(g.dx, swipeThreshold * 1.5));
        } else {
          translateX.setValue(Math.max(g.dx, -swipeThreshold * 1.5));
        }
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx > swipeThreshold) {
          if (isUnread) {
            // Marcar como leído
            Animated.spring(translateX, {
              toValue: 0,
              useNativeDriver: true,
            }).start(() => {
              onMarkAsRead?.(notification.id);
            });
          } else {
            // Ya leído: eliminar
            onDelete?.(notification.id);
          }
        } else if (g.dx < -swipeThreshold) {
          // Eliminar hacia la izquierda
          onDelete?.(notification.id);
        } else {
          // Volver
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  const renderContent = () => {
    const { type, data, imageUrl } = notification;

    // Imagen por defecto dependiendo del tipo
    let defaultImage = imageUrl;
    let title = "";
    let subtitle = "";

    switch (type) {
      case "new_release":
        title = `${data.artistName} lanzó ${data.albumName}`;
        subtitle = "Nuevo álbum";
        break;

      case "playlist_published":
        title = `${data.userName} creó la playlist ${data.playlistName}`;
        subtitle = data.playlistName || "";
        break;

      case "content_shared":
        if (data.playlistId) {
          title = `${data.senderName} te compartió una playlist`;
          subtitle = data.playlistName || "";
        } else {
          title = `${data.senderName} te compartió ${data.albumName}`;
          subtitle = data.albumName || "";
        }
        break;

      case "new_follower":
        title = `${data.followerName} empezó a seguirte`;
        subtitle = "Nuevo seguidor";
        defaultImage = data.followerPhoto || null;
        break;

      case "playlist_liked":
        title = `${data.likerName} guardó tu playlist ${data.playlistName}`;
        subtitle = data.playlistName || "";
        break;
    }

    return (
      <View style={styles.contentContainer}>
        {/* Imagen */}
        <View style={styles.imageContainer}>
          {defaultImage ? (
            <Image
              source={{ uri: defaultImage }}
              style={[
                styles.image,
                type === "new_follower" && styles.circularImage,
              ]}
            />
          ) : (
            <View
              style={[
                styles.imagePlaceholder,
                type === "new_follower" && styles.circularImage,
              ]}
            >
              {type === "new_follower" ? (
                <AppText style={styles.placeholderLetter}>
                  {(data.followerName || "?")[0].toUpperCase()}
                </AppText>
              ) : (
                <MusicalNoteIcon size={24} color="rgba(255, 255, 255, 0.5)" />
              )}
            </View>
          )}
        </View>

        {/* Texto */}
        <View style={styles.textContainer}>
          <AppText
            weight={isUnread ? "bold" : undefined}
            style={styles.title}
            numberOfLines={2}
          >
            {title} 
          </AppText>
          <AppText style={styles.timestamp}>
            {formatDistanceToNow(new Date(notification.createdAt + 'Z'), {
              addSuffix: true,
              locale: es,
            })}
          </AppText>
        </View>

        {/* Indicador de no leído */}
        {isUnread && <View style={styles.unreadDot} />}
      </View>
    );
  };

  return (
    <View style={styles.wrapper}>
      {/* Background actions */}
      <View style={styles.actionsContainer}>
        {/* Acción izquierda: mostrar acción contextual */}
        {isUnread ? (
          <View style={styles.leftAction}>
            <Check size={24} color="#fff" />
          </View>
        ) : (
          <View style={styles.leftActionDelete}>
            <Trash2 size={24} color="#fff" />
          </View>
        )}
        {/* Acción derecha: eliminar */}
        <View style={styles.rightAction}>
          <Trash2 size={24} color="#fff" />
        </View>
      </View>

      {/* Swipeable content */}
      <Animated.View
        style={[styles.swipeableContent, { transform: [{ translateX }] }]}
        {...panResponder.panHandlers}
      >
        <TouchableOpacity
          style={[styles.container]}
          onPress={onPress}
          activeOpacity={0.7}
        >
          {renderContent()}
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "relative",
    overflow: "hidden",
  },
  actionsContainer: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  leftAction: {
    backgroundColor: COLORS.melodiaSecondary,
    paddingHorizontal: 24,
    height: "100%",
    width: "50%",
    justifyContent: "flex-start",
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  leftActionDelete: {
    backgroundColor: "#e74c3c",
    paddingHorizontal: 24,
    height: "100%",
    width: "50%",
    justifyContent: "flex-start",
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  rightAction: {
    backgroundColor: "#e74c3c",
    paddingHorizontal: 24,
    height: "100%",
    width: "50%",
    justifyContent: "flex-end",
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    marginLeft: "auto",
  },
  actionText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  swipeableContent: {
    backgroundColor: COLORS.background,
  },
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  contentContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  imageContainer: {
    marginRight: 12,
  },
  image: {
    width: 48,
    height: 48,
    borderRadius: 4,
  },
  circularImage: {
    borderRadius: 28,
  },
  imagePlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 4,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  placeholderLetter: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "400",
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    color: "#fff",
    marginBottom: 4,
    lineHeight: 20,
  },
  subtitle: {
    fontSize: 13,
    color: "#b3b3b3",
    marginBottom: 4,
  },
  timestamp: {
    fontSize: 12,
    color: "#888",
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.melodiaSecondary,
    marginLeft: 8,
  },
});
