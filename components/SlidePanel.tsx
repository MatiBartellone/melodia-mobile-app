import React from "react";
import {
    Animated,
    StyleSheet,
    TouchableOpacity,
    Dimensions,
    PanResponder,
    View,
  } from "react-native";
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
    direction = "top",
    panelHeight = 260,
    children,
  }: SlidePanelProps) {
const translateY = React.useRef(
  new Animated.Value(direction === "top" ? -panelHeight : panelHeight)
).current;

React.useEffect(() => {
  Animated.timing(translateY, {
    toValue: visible ? 0 : (direction === "top" ? -panelHeight : panelHeight),
    duration: 250,
    useNativeDriver: true,
  }).start();
}, [visible, direction, panelHeight]);

const panResponder = React.useRef(
  PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) =>
      direction === "top" ? gesture.dy < -10 : gesture.dy > 10,
    onPanResponderMove: (_, gesture) => {
      if (direction === "top" && gesture.dy < 0) translateY.setValue(gesture.dy);
      if (direction === "bottom" && gesture.dy > 0)
        translateY.setValue(screenHeight - panelHeight + gesture.dy);
    },
    onPanResponderRelease: (_, gesture) => {
      const threshold = 40;
      if (
        (direction === "top" && gesture.dy < -threshold) ||
        (direction === "bottom" && gesture.dy > threshold)
      ) {
        handleAnimatedClose();
      } else {
        Animated.spring(translateY, {
          toValue: direction === "top" ? 0 : screenHeight - panelHeight,
          useNativeDriver: true,
        }).start();
      }
    },
  })
).current;

const handleAnimatedClose = React.useCallback(() => {
  Animated.timing(translateY, {
    toValue: direction === "top" ? -panelHeight : screenHeight,
    duration: 250,
    useNativeDriver: true,
  }).start(onClose);
}, [direction, onClose, translateY]);

if (!visible) return null;

return (
  <>
    <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={handleAnimatedClose} />
    <Animated.View
      style={[
        styles.panel,
        {
          height: panelHeight,
          width: screenWidth,
          transform: [{ translateY }],
          borderTopLeftRadius: direction === "bottom" ? 20 : 0,
          borderTopRightRadius: direction === "bottom" ? 20 : 0,
          borderBottomLeftRadius: direction === "top" ? 20 : 0,
          borderBottomRightRadius: direction === "top" ? 20 : 0,
          bottom: direction === "bottom" ? 0 : undefined,
          top: direction === "top" ? 0 : undefined,
        },
      ]}
      {...panResponder.panHandlers}
    >
      {children}
    </Animated.View>
  </>
);}


const styles = StyleSheet.create({
    overlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: "#0008",
      zIndex: 10,
    },
    panel: {
      position: "absolute",
      backgroundColor: "#111",
      zIndex: 20,
      padding: 20,
    },
  });