import React from "react";
import { Animated, StyleSheet, ViewStyle ,ImageBackground} from "react-native";
import AppText from "@/components/AppText";
interface PlaylistToastProps {
  toast: { visible: boolean; message: string; type: "error" | "success" };
  opacity: Animated.Value;
}

export default function PlaylistToast({ toast, opacity }: PlaylistToastProps) {
  if (!toast.visible) return null;

  const isError = toast.type === "error";
  const backgroundColor = isError ? "#FFFFFF" : "transparent";
  const textColor = isError ? "#000000" : "#FFFFFF";

  const backgroundImage = !isError
    ? require("@/assets/images/background-auth.jpg")
    : null;

  return (
    <Animated.View style={[styles.toast, { opacity }]}>
      {backgroundImage ? (
        <ImageBackground
          source={backgroundImage}
          style={[styles.toast, { overflow: "hidden" }]}
          imageStyle={styles.imageBackground}
          resizeMode="cover"
        >
          <AppText style={[styles.toastText, { color: textColor }]}>
            {toast.message}
          </AppText>
        </ImageBackground>
      ) : (
        <Animated.View
          style={[
            styles.toast,
            {
              backgroundColor,
              borderColor: "#E0E0E0",
              borderWidth: isError ? 1 : 0,
            },
          ]}
        >
          <AppText style={[styles.toastText, { color: textColor }]}>
            {toast.message}
          </AppText>
        </Animated.View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: "absolute",
    bottom: 40,
    left: 20,
    right: 20,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    zIndex: 999,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 5,
  } as ViewStyle,
  imageBackground: {
    borderRadius: 10,
  },
  toastText: {
    fontWeight: "600",
    textAlign: "center",
    fontSize: 15,
  },
});
