import { View, StyleSheet, TouchableOpacity, Animated, Easing } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { COLORS } from "@/constants/colors";
import AppText from "@/components/AppText";
import BreathingCircleHalf from "@/components/ui/BreathingCircleHalf";
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import { useState, useRef, useEffect } from "react";

export default function CoverAICard() {
  const [isExpanded, setIsExpanded] = useState(false);
  const heightAnim = useRef(new Animated.Value(56)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  const handlePress = () => {
    router.push("/(tabs)/cover-ai");
  };

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  useEffect(() => {
    Animated.parallel([
      Animated.timing(heightAnim, {
        toValue: isExpanded ? 180 : 56,
        duration: 300,
        useNativeDriver: false,
      }),
      Animated.timing(opacityAnim, {
        toValue: isExpanded ? 1 : 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start();

    // Shimmer effect cuando está colapsado
    if (!isExpanded) {
      shimmerAnim.setValue(0);
      Animated.loop(
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 2500,
          useNativeDriver: true,
          easing: Easing.linear,
        })
      ).start();
    } else {
      shimmerAnim.setValue(0);
    }
  }, [isExpanded]);

  const shimmerTranslate = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-400, 400],
  });

  return (
    <View style={styles.wrapper}>
      <TouchableOpacity onPress={handlePress} activeOpacity={0.9}>
        <Animated.View style={{ height: heightAnim }}>
          <LinearGradient
            colors={[COLORS.secondary, COLORS.primary, "#1a1a2e"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.card}
          >
            {/* Capa de shimmer solo cuando está colapsado */}
            {!isExpanded && (
              <Animated.View 
                style={[
                  StyleSheet.absoluteFillObject,
                  { 
                    transform: [{ translateX: shimmerTranslate }],
                  }
                ]} 
              >
                <LinearGradient
                  colors={['transparent', "#5a2aa7ff", 'transparent']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[StyleSheet.absoluteFillObject, { width: 300 }]}
                />
              </Animated.View>
            )}
          {/* Botón de colapsar/expandir */}
          <TouchableOpacity 
            onPress={toggleExpanded} 
            style={styles.toggleButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <FontAwesome6 
              name={isExpanded ? "chevron-up" : "chevron-down"} 
              size={16} 
              color="white" 
            />
          </TouchableOpacity>

          {/* Texto abajo */}
          <View style={styles.textContainer}>
            {/* Círculo encima del texto - solo cuando está expandido */}
            <Animated.View style={[styles.circleWrapperAbove, { opacity: opacityAnim }]}>
              {isExpanded && <BreathingCircleHalf size={180} color="#fff" />}
            </Animated.View>

            <View style={styles.titleRow}>
              <FontAwesome6 name="wand-magic-sparkles" size={16} color="white" />
              <AppText weight="bold" style={styles.title}>
                Cover AI
              </AppText>
            </View>

            <Animated.View style={{ opacity: opacityAnim }}>
              {isExpanded && (
                <AppText style={styles.subtitle}>
                  Crea versiones únicas de tus canciones favoritas
                </AppText>
              )}
            </Animated.View>
          </View>
        </LinearGradient>
        </Animated.View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "relative",
    marginHorizontal: 16,
    marginVertical: 12,
  },

  card: {
    borderRadius: 16,
    overflow: "hidden",
    height: "100%",
    position: "relative",
  },

  toggleButton: {
    position: "absolute",
    top: 12,
    right: 12,
    zIndex: 20,
    backgroundColor: "rgba(0, 0, 0, 0.3)",
    borderRadius: 20,
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
  },

  textContainer: {
    width: "100%",
    marginTop: "auto",
    paddingHorizontal: 16,
    paddingVertical: 14,
    position: "relative",
  },

  circleWrapperAbove: {
    position: "absolute",
    top: -90,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 10,
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
    marginTop: 0,
    height: 24,
  },

  title: {
    fontSize: 22,
    color: "#fff",
    marginLeft: 8,
  },

  subtitle: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.85)",
    lineHeight: 20,
  },
});
