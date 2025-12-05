import React, { useEffect, useRef } from "react";
import { View, StyleSheet } from "react-native";
import Svg, { Circle } from "react-native-svg";
import Animated, { 
  useSharedValue, 
  useAnimatedProps, 
  withRepeat, 
  withTiming,
  Easing,
  withSequence
} from "react-native-reanimated";
import { COLORS } from "@/constants/colors";

interface BreathingCircleProps {
  size?: number;
  color?: string;
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export default function BreathingCircle({ 
  size = 120, 
  color = COLORS.secondary,
}: BreathingCircleProps) {
  const wave1 = useSharedValue(0);
  const wave2 = useSharedValue(0);
  const wave3 = useSharedValue(0);

  useEffect(() => {
    wave1.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    wave2.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 2500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    wave3.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 3000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, []);

  const center = size / 2;
  const baseRadius = size * 0.35;

  const animatedProps1 = useAnimatedProps(() => ({
    r: baseRadius + wave1.value * 8,
    opacity: 0.3 + wave1.value * 0.3,
  }));

  const animatedProps2 = useAnimatedProps(() => ({
    r: baseRadius * 0.75 + wave2.value * 6,
    opacity: 0.4 + wave2.value * 0.3,
  }));

  const animatedProps3 = useAnimatedProps(() => ({
    r: baseRadius * 0.5 + wave3.value * 5,
    opacity: 0.6 + wave3.value * 0.4,
  }));

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        {/* Wave 1 - outer */}
        <AnimatedCircle
          cx={center}
          cy={center}
          stroke={color}
          strokeWidth="2"
          fill="none"
          animatedProps={animatedProps1}
        />
        
        {/* Wave 2 - middle */}
        <AnimatedCircle
          cx={center}
          cy={center}
          stroke={color}
          strokeWidth="2.5"
          fill="none"
          animatedProps={animatedProps2}
        />
        
        {/* Wave 3 - inner */}
        <AnimatedCircle
          cx={center}
          cy={center}
          stroke={color}
          strokeWidth="3"
          fill="none"
          animatedProps={animatedProps3}
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
  },
});
