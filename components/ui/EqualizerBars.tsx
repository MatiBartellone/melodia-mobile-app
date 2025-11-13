import React, { useEffect, useRef } from 'react';
import { View, Animated } from 'react-native';
import { COLORS } from '@/constants/colors';

interface EqualizerBarsProps {
  isPlaying: boolean;
  color?: string;
  size?: number;
}

const EqualizerBars: React.FC<EqualizerBarsProps> = ({ 
  isPlaying, 
  color = COLORS.secondary, 
  size = 12 
}) => {
  const bar1Anim = useRef(new Animated.Value(0.3)).current;
  const bar2Anim = useRef(new Animated.Value(0.7)).current;
  const bar3Anim = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    if (isPlaying) {
      const createAnimation = (animValue: Animated.Value, delays: number[] = []) => {
        const animations = delays.map((delay, index) => 
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(animValue, {
              toValue: Math.random() * 0.8 + 0.2,
              duration: 300 + Math.random() * 200,
              useNativeDriver: false,
            })
          ])
        );

        return Animated.loop(
          Animated.sequence([
            Animated.parallel(animations),
            Animated.timing(animValue, {
              toValue: Math.random() * 0.8 + 0.2,
              duration: 300 + Math.random() * 200,
              useNativeDriver: false,
            })
          ])
        );
      };

      const bar1Animation = createAnimation(bar1Anim, [0, 400, 800]);
      const bar2Animation = createAnimation(bar2Anim, [100, 500]);
      const bar3Animation = createAnimation(bar3Anim, [200, 600]);

      bar1Animation.start();
      bar2Animation.start();
      bar3Animation.start();

      return () => {
        bar1Animation.stop();
        bar2Animation.stop();
        bar3Animation.stop();
      };
    } else {
      // Cuando no está reproduciendo, mantener barras en estado estático
      bar1Anim.setValue(0.3);
      bar2Anim.setValue(0.5);
      bar3Anim.setValue(0.4);
    }
  }, [isPlaying, bar1Anim, bar2Anim, bar3Anim]);

  const barWidth = size * 0.2;
  const barMaxHeight = size;

  return (
    <View style={{ 
      flexDirection: 'row', 
      alignItems: 'flex-end', 
      justifyContent: 'center',
      height: barMaxHeight,
      width: size + 2,
    }}>
      <Animated.View
        style={{
          width: barWidth,
          height: bar1Anim.interpolate({
            inputRange: [0, 1],
            outputRange: [2, barMaxHeight],
          }),
          backgroundColor: color,
          marginHorizontal: 0.5,
          borderRadius: barWidth / 2,
        }}
      />
      <Animated.View
        style={{
          width: barWidth,
          height: bar2Anim.interpolate({
            inputRange: [0, 1],
            outputRange: [2, barMaxHeight],
          }),
          backgroundColor: color,
          marginHorizontal: 0.5,
          borderRadius: barWidth / 2,
        }}
      />
      <Animated.View
        style={{
          width: barWidth,
          height: bar3Anim.interpolate({
            inputRange: [0, 1],
            outputRange: [2, barMaxHeight],
          }),
          backgroundColor: color,
          marginHorizontal: 0.5,
          borderRadius: barWidth / 2,
        }}
      />
    </View>
  );
};

export default EqualizerBars;