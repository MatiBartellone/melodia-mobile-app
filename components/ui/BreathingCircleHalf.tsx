import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";
import Svg, { Path, Defs, LinearGradient, Stop } from "react-native-svg";
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { COLORS } from "@/constants/colors";

interface BreathingCircleHalfProps {
  size?: number;
  color?: string;
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

const buildArcPath = (centerX: number, centerY: number, radius: number) => {
  'worklet';
  const x0 = centerX - radius;
  const x1 = centerX + radius;
  const y = centerY;
  return `M ${x0} ${y} A ${radius} ${radius} 0 0 1 ${x1} ${y}`;
};

export default function BreathingCircleHalf({
  size = 120,
  color = COLORS.secondary,
}: BreathingCircleHalfProps) {
  const wave1 = useSharedValue(0);
  const wave2 = useSharedValue(0);
  const wave3 = useSharedValue(0);

  useEffect(() => {
    const config = (duration: number) =>
      ({
        duration,
        easing: Easing.inOut(Easing.ease),
      } as any);

    wave1.value = withRepeat(
      withSequence(withTiming(1, config(2000)), withTiming(0, config(2000))),
      -1
    );

    wave2.value = withRepeat(
      withSequence(withTiming(1, config(2500)), withTiming(0, config(2500))),
      -1
    );

    wave3.value = withRepeat(
      withSequence(withTiming(1, config(3000)), withTiming(0, config(3000))),
      -1
    );
  }, []);

  const center = size / 2;
  const baseRadius = size * 0.35;

  const animatedProps1 = useAnimatedProps(() => {
    const r = baseRadius + wave1.value * 8;
    return {
      d: buildArcPath(center, center, r),
      opacity: 0.25 + wave1.value * 0.25,
    };
  });

  const animatedProps2 = useAnimatedProps(() => {
    const r = baseRadius * 0.75 + wave2.value * 6;
    return {
      d: buildArcPath(center, center, r),
      opacity: 0.35 + wave2.value * 0.25,
    };
  });

  const animatedProps3 = useAnimatedProps(() => {
    const r = baseRadius * 0.5 + wave3.value * 5;
    return {
      d: buildArcPath(center, center, r),
      opacity: 0.45 + wave3.value * 0.3,
    };
  });

  return (
    <View style={[styles.container, { width: size, height: size / 2 }]}>
      <Svg width={size} height={size / 2}>
        <Defs>
          <LinearGradient id="fadeGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={color} stopOpacity="1" />
            <Stop offset="70%" stopColor={color} stopOpacity="0.6" />
            <Stop offset="100%" stopColor={color} stopOpacity="0.1" />
          </LinearGradient>
        </Defs>
        <AnimatedPath
          stroke="url(#fadeGradient)"
          strokeWidth={2}
          fill="none"
          animatedProps={animatedProps1}
        />
        <AnimatedPath
          stroke="url(#fadeGradient)"
          strokeWidth={2.5}
          fill="none"
          animatedProps={animatedProps2}
        />
        <AnimatedPath
          stroke="url(#fadeGradient)"
          strokeWidth={3}
          fill="none"
          animatedProps={animatedProps3}
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
});
