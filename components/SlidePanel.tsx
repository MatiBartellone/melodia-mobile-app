import React, { useEffect, useState } from "react";
import {
  Animated,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  PanResponder,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { height: screenHeight, width: screenWidth } = Dimensions.get("window");

interface SlidePanelProps {
  visible: boolean;
  onClose: () => void;
  direction?: "top" | "bottom";
  panelHeight?: number;
  children: React.ReactNode;
}

export default function SlidePanel({
  visible,
  onClose,
  direction = "bottom",
  panelHeight,
  children,
}: SlidePanelProps) {
  const insets = useSafeAreaInsets();
  const defaultMarginTop = 10;
  const height =
    panelHeight ??
    (direction === "bottom" ? screenHeight - defaultMarginTop : screenHeight);

  const translateY = React.useRef(
    new Animated.Value(direction === "top" ? -height : screenHeight)
  ).current;

  React.useEffect(() => {
    Animated.timing(translateY, {
      toValue:
        visible
          ? direction === "top"
            ? 0
            : screenHeight - height
          : direction === "top"
            ? -height
            : screenHeight,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [visible, direction, height]);

  const handleClose = React.useCallback(() => {
    Animated.timing(translateY, {
      toValue: direction === "top" ? -height : screenHeight,
      duration: 250,
      useNativeDriver: true,
    }).start(onClose);
  }, [direction, height, onClose, translateY]);

  const panResponder = React.useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        direction === "top" ? gesture.dy < -10 : gesture.dy > 10,
      onPanResponderMove: (_, gesture) => {
        if (direction === "top" && gesture.dy < 0) translateY.setValue(gesture.dy);
        if (direction === "bottom" && gesture.dy > 0)
          translateY.setValue(screenHeight - height + gesture.dy);
      },
      onPanResponderRelease: (_, gesture) => {
        const threshold = 40;
        if (
          (direction === "top" && gesture.dy < -threshold) ||
          (direction === "bottom" && gesture.dy > threshold)
        ) {
          handleClose();
        } else {
          Animated.spring(translateY, {
            toValue: direction === "top" ? 0 : screenHeight - height,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  if (!visible) return null;

  return (
    <>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={handleClose} />
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.panel,
          {
            height,
            width: screenWidth,
            transform: [{ translateY }],
            borderTopLeftRadius: direction === "bottom" ? 20 : 0,
            borderTopRightRadius: direction === "bottom" ? 20 : 0,
            borderBottomLeftRadius: direction === "top" ? 20 : 0,
            borderBottomRightRadius: direction === "top" ? 20 : 0,
            paddingBottom: direction === "bottom" ? 80 + insets.bottom : 20,
            bottom: 0,
            left: 0,
            right: 0,
          },
        ]}
      >
        {children}
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#0008",
    zIndex: 10,
  },
  panel: {
    position: "absolute",
    backgroundColor: "#0B0B0B",
    zIndex: 20,
    padding: 20,
  },
});
