import React from "react";
import {
  View,
  StyleSheet,
  ImageBackground,
  TouchableOpacity,
  Animated,
  Dimensions,
  PanResponder,
  Image,
} from "react-native";
import { COLORS } from "@/constants/colors";
import AppText from "../AppText";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");
const TOPBAR_HEIGHT = 320;

export default function TopBarMenu({
  visible,
  onClose,
  username,
  fullName,
  photo,
  items,
}: {
  visible: boolean;
  onClose: () => void;
  username: string;
  fullName: string;
  photo?: string;
  items: { icon: React.ReactNode; label: string; onPress: () => void }[];
}) {
  const translateY = React.useRef(new Animated.Value(-TOPBAR_HEIGHT)).current;
  const insets = useSafeAreaInsets();
  const initial = fullName ? fullName[0].toUpperCase() : "?";

  // Animación de entrada/salida
  React.useEffect(() => {
    Animated.timing(translateY, {
      toValue: visible ? 0 : -TOPBAR_HEIGHT,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [visible]);

  // PanResponder para deslizar hacia arriba y cerrar
  const panResponder = React.useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) => gesture.dy < -10,
      onPanResponderMove: (_, gesture) => {
        if (gesture.dy < 0) {
          translateY.setValue(gesture.dy);
        }
      },
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dy < -40) {
          onClose();
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  const handleAnimatedClose = React.useCallback(() => {
    Animated.timing(translateY, {
      toValue: -TOPBAR_HEIGHT,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      onClose();
    });
  }, [onClose, translateY]);

  if (!visible) return null;

  return (
    <>
      {/* Overlay */}
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={handleAnimatedClose}
      />
      {/* TopBar */}
      <Animated.View
        style={[styles.topBar, { transform: [{ translateY }] }]}
        {...panResponder.panHandlers}
      >
        <ImageBackground
          source={require("../../assets/images/background-tab.jpg")}
          style={[styles.bg, { paddingTop: insets.top + 10 }]}
          imageStyle={styles.bgImage}
        >
          <View style={styles.headerRow}>
            <View style={styles.avatarLarge}>
              {photo ? (
                <Image source={{ uri: photo }} style={styles.avatarLarge} />
              ) : (
                <AppText style={styles.avatarLargeText}>
                  {initial}
                </AppText>
              )}
            </View>
            <View style={{ marginLeft: 16 }}>
              <AppText weight="bold" style={styles.username}>
                {username || "Usuario"}
              </AppText>
              <AppText style={styles.fullName}>{fullName}</AppText>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.menuItems}>
            {items.map((item, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.menuItem}
                onPress={item.onPress}
              >
                <View style={styles.menuIcon}>{item.icon}</View>
                <AppText style={styles.menuLabel}>{item.label}</AppText>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.handleContainer}>
            <View style={styles.handle} />
          </View>
        </ImageBackground>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#0A0A0A99",
    zIndex: 1999,
  },
  topBar: {
    backgroundColor: "#0a0a0aff",
    position: "absolute",
    width: width,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    overflow: "hidden",
    zIndex: 2000,
  },
  bg: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: "flex-start",
  },
  bgImage: {
    resizeMode: "cover",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarLarge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLargeText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 24,
  },
  username: {
    color: "#fff",
    fontSize: 18,
  },
  fullName: {
    color: "#fff",
    fontSize: 13,
    opacity: 0.8,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: "#fff2",
    marginVertical: 16,
    width: "100%",
  },
  menuItems: {
    flex: 1,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },
  menuIcon: {
    width: 32,
    alignItems: "flex-start",
  },
  menuLabel: {
    color: "#fff",
    fontSize: 16,
    marginLeft: 8,
  },
  handleContainer: {
    marginVertical: 10,
    alignItems: "center",
  },
  handle: {
    width: 43,
    height: 2,
    borderRadius: 12,
    backgroundColor: "#fff",
    opacity: 0.7,
  },
});
