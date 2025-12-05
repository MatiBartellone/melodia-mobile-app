import React, { useEffect, useRef, useState } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  Animated,
  Easing,
  PanResponder,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import notificationsService from "@/services/notificationsService";
import { Notification } from "@/types/notification";
import NotificationItem from "@/components/notifications/NotificationItem";
import { ArrowLeft, MoreVertical, Check } from "lucide-react-native";

export default function NotificationsScreen() {
  const PAGE_SIZE = 20;
  const insets = useSafeAreaInsets();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [menuMounted, setMenuMounted] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const deletedCountRef = useRef(0);
  const menuStateRef = useRef({ mounted: false, visible: false });

  const slideY = useRef(new Animated.Value(-220)).current;
  const dragY = useRef(new Animated.Value(0)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const panelHeightRef = useRef<number>(220);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => menuVisible,
      onMoveShouldSetPanResponder: (_, g) => menuVisible && Math.abs(g.dy) > 3,
      onPanResponderMove: (_, g) => {
        if (!menuVisible) return;
        const y = Math.min(0, g.dy);
        dragY.setValue(y);
      },
      onPanResponderRelease: (_, g) => {
        if (!menuVisible) return;
        const threshold = -60;
        if (g.dy < threshold) {
          Animated.parallel([
            Animated.timing(slideY, {
              toValue: -panelHeightRef.current,
              duration: 180,
              easing: Easing.in(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(backdropOpacity, {
              toValue: 0,
              duration: 160,
              easing: Easing.in(Easing.quad),
              useNativeDriver: true,
            }),
          ]).start(() => {
            dragY.setValue(0);
            setMenuVisible(false);
            setMenuMounted(false);
            slideY.setValue(-panelHeightRef.current);
          });
        } else {
          Animated.timing(dragY, {
            toValue: 0,
            duration: 160,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  const loadNotifications = async () => {
    setIsLoading(true);
    try {
      // Ajustar offset basado en items eliminados
      const offset = 0;
      const response = await notificationsService.getNotifications(PAGE_SIZE, offset);
      if (response) {
        setNotifications(response.notifications);
        setHasMore(response.notifications.length === PAGE_SIZE);
      }
    } catch (e) {
      console.error("Error loading notifications:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const loadMoreNotifications = async () => {
    if (isLoading || !hasMore) return;
    setIsLoading(true);
    try {
      const offset = notifications.length + deletedCountRef.current;
      const response = await notificationsService.getNotifications(PAGE_SIZE, offset);
      if (response) {
        setNotifications((prev) => [...prev, ...response.notifications]);
        setHasMore(response.notifications.length === PAGE_SIZE);
      }
    } catch (e) {
      console.error("Error loading more notifications:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    deletedCountRef.current = 0; // Reset contador al refrescar
    await loadNotifications();
    setIsRefreshing(false);
  };

  // Sync ref with state
  useEffect(() => {
    menuStateRef.current = { mounted: menuMounted, visible: menuVisible };
  }, [menuMounted, menuVisible]);

  useFocusEffect(
    React.useCallback(() => {
      loadNotifications();

      return () => {
        // Cleanup when screen loses focus
        if (menuStateRef.current.mounted || menuStateRef.current.visible) {
          setMenuVisible(false);
          setMenuMounted(false);
          slideY.setValue(-panelHeightRef.current);
          dragY.setValue(0);
          backdropOpacity.setValue(0);
        }
      };
    }, [])
  );

  const handleNotificationPress = async (notification: Notification) => {
    await notificationsService.markAsRead(notification.id);
    await notificationsService.markAsClicked(notification.id);
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === notification.id
          ? { ...n, readAt: n.readAt || new Date().toISOString(), clickedAt: new Date().toISOString() }
          : n
      )
    );
    navigate(notification);
  };

  const navigate = (notification: Notification) => {
    const { type, data } = notification;
    try {
      switch (type) {
        case "new_release":
          if (data.collectionId) router.push(`/collection/${data.collectionId}?from=/(tabs)/notifications` as any);
          else if (data.artistId) router.push(`/(tabs-alt)/user/${data.artistId}` as any);
          break;
        case "playlist_published":
          if (data.playlistId) router.push(`/(tabs-alt)/playlist/${data.playlistId}` as any);
          break;
        case "content_shared":
          if (data.playlistId) router.push(`/(tabs-alt)/playlist/${data.playlistId}` as any);
          else if (data.collectionId) router.push(`/collection/${data.collectionId}?from=/(tabs)/notifications` as any);
          break;
        case "new_follower":
          if (data.followerId) router.push(`/(tabs-alt)/user/${data.followerId}` as any);
          break;
        case "playlist_liked":
          if (data.playlistId) router.push(`/(tabs-alt)/playlist/${data.playlistId}` as any);
          break;
      }
    } catch (e) {
      console.error("Navigation error from notification:", e);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      const success = await notificationsService.markAllAsRead();
      if (success) {
        setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })));
      }
    } catch (e) {
      console.error("Error marking all as read:", e);
    }
  };

  const handleDeleteNotification = async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    deletedCountRef.current += 1;
    try {
      await notificationsService.deleteNotification(id);
    } catch (e) {
      console.error("Error deleting notification:", e);
    }
  };

  const handleMarkNotificationAsRead = async (id: string) => {
    await notificationsService.markAsRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, readAt: n.readAt || new Date().toISOString() } : n))
    );
  };

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <AppText style={styles.emoji}>🔔</AppText>
      <AppText weight="bold" style={styles.emptyTitle}>No hay notificaciones</AppText>
      <AppText style={styles.emptySubtitle}>Te avisaremos sobre lanzamientos, seguidores y actividad</AppText>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top, height: 56 + insets.top }]}>        
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <AppText weight="bold" style={styles.headerTitle}>Notificaciones</AppText>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => {
              if (menuMounted) return;
              setMenuMounted(true);
              setMenuVisible(true);
              slideY.setValue(-panelHeightRef.current);
              dragY.setValue(0);
              backdropOpacity.setValue(0);
              Animated.parallel([
                Animated.timing(slideY, {
                  toValue: 0,
                  duration: 220,
                  easing: Easing.out(Easing.cubic),
                  useNativeDriver: true,
                }),
                Animated.timing(backdropOpacity, {
                  toValue: 1,
                  duration: 180,
                  easing: Easing.out(Easing.quad),
                  useNativeDriver: true,
                }),
              ]).start();
            }}
            style={styles.menuButton}
          >
            <MoreVertical size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {menuMounted && (
        <View style={styles.topOverlay} pointerEvents="box-none">
          <Animated.View style={[styles.topBackdrop, { opacity: backdropOpacity }]}>            
            <TouchableOpacity
              style={styles.flexFill}
              activeOpacity={1}
              onPress={() => {
                Animated.parallel([
                  Animated.timing(slideY, {
                    toValue: -panelHeightRef.current,
                    duration: 180,
                    easing: Easing.in(Easing.cubic),
                    useNativeDriver: true,
                  }),
                  Animated.timing(backdropOpacity, {
                    toValue: 0,
                    duration: 160,
                    easing: Easing.in(Easing.quad),
                    useNativeDriver: true,
                  }),
                ]).start(() => {
                  setMenuVisible(false);
                  setMenuMounted(false);
                  slideY.setValue(-panelHeightRef.current);
                  dragY.setValue(0);
                });
              }}
            />
          </Animated.View>
          <Animated.View
            onLayout={(e) => (panelHeightRef.current = e.nativeEvent.layout.height)}
            {...panResponder.panHandlers}
            style={[
              styles.topPanel,
              {
                paddingTop: insets.top + 8,
                transform: [{ translateY: Animated.add(slideY, dragY) }],
              },
            ]}
          >
            <AppText weight="bold" style={styles.panelTitle}>Opciones</AppText>
            <View style={styles.panelDivider} />
            <TouchableOpacity
              style={styles.panelItem}
              onPress={async () => {
                await handleMarkAllAsRead();
                Animated.parallel([
                  Animated.timing(slideY, {
                    toValue: -panelHeightRef.current,
                    duration: 180,
                    easing: Easing.in(Easing.cubic),
                    useNativeDriver: true,
                  }),
                  Animated.timing(backdropOpacity, {
                    toValue: 0,
                    duration: 160,
                    easing: Easing.in(Easing.quad),
                    useNativeDriver: true,
                  }),
                ]).start(() => {
                  setMenuVisible(false);
                  setMenuMounted(false);
                  slideY.setValue(-panelHeightRef.current);
                  dragY.setValue(0);
                });
              }}
            >
              <Check size={18} color="#fff" style={styles.panelItemIcon} />
              <AppText style={styles.panelItemText}>Marcar todo como leído</AppText>
            </TouchableOpacity>
            <View style={styles.dragIndicator} />
          </Animated.View>
        </View>
      )}

      {isLoading && notifications.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.melodiaSecondary} />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <NotificationItem
              notification={item}
              onPress={() => handleNotificationPress(item)}
              onDelete={handleDeleteNotification}
              onMarkAsRead={handleMarkNotificationAsRead}
            />
          )}
          ListEmptyComponent={renderEmptyState}
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          contentContainerStyle={notifications.length === 0 ? styles.emptyListContent : undefined}
          ListFooterComponent={
            notifications.length > 0 ? (
              <>
                {hasMore ? (
                  <View style={styles.footerContainer}>
                    <TouchableOpacity
                      style={styles.loadMoreBtn}
                      onPress={loadMoreNotifications}
                      disabled={isLoading}
                    >
                      <AppText style={styles.loadMoreText}>
                        {isLoading ? "Cargando..." : "Cargar más"}
                      </AppText>
                    </TouchableOpacity>
                  </View>
                ) : null}
                <View style={{ height: insets.bottom + 220 }} />
              </>
            ) : null
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: "#222",
  },
  backButton: { marginRight: 12, padding: 4 },
  headerTitle: { fontSize: 20, color: "#fff", flex: 0 },
  headerActions: { marginLeft: "auto", flexDirection: "row", alignItems: "center" },
  menuButton: { paddingHorizontal: 8, paddingVertical: 4 },
  loadingContainer: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyListContent: { flexGrow: 1 },
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  emoji: { fontSize: 64, marginBottom: 16 },
  emptyTitle: { fontSize: 18, color: "#fff", marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: "#888", textAlign: "center" },
  footerContainer: {
    paddingVertical: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  loadMoreBtn: {
    backgroundColor: COLORS.melodiaSecondary,
    borderRadius: 22,
    paddingHorizontal: 32,
    paddingVertical: 10,
    marginBottom: 10,
  },
  loadMoreText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 15,
  },
  topOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20000,
  },
  topBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  topPanel: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: "#1f1f1f",
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    paddingHorizontal: 20,
    paddingBottom: 8,
    elevation: 30,
    zIndex: 20001,
  },
  panelTitle: { fontSize: 16, color: "#fff", marginBottom: 12, textAlign: "center" },
  panelDivider: { height: 1, backgroundColor: "#333", marginBottom: 8 },
  panelItem: { paddingVertical: 14, flexDirection: "row", alignItems: "center" },
  panelItemIcon: { marginRight: 12 },
  panelItemText: { color: "#fff", fontSize: 15 },
  dragIndicator: {
    width: 40,
    height: 4,
    backgroundColor: "#555",
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 16,
  },
  flexFill: { flex: 1 },
});