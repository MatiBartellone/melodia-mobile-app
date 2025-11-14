import React from 'react';
import { TouchableOpacity, View, StyleSheet, Animated } from 'react-native';
import { COLORS } from '@/constants/colors';

interface CustomSwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  activeColor?: string;
  inactiveColor?: string;
}

export default function CustomSwitch({
  value,
  onValueChange,
  activeColor = COLORS.melodiaPrimary,
  inactiveColor = '#3e3e3e',
}: CustomSwitchProps) {
  const translateX = React.useRef(new Animated.Value(value ? 1 : 0)).current;

  React.useEffect(() => {
    Animated.spring(translateX, {
      toValue: value ? 1 : 0,
      useNativeDriver: true,
      bounciness: 8,
    }).start();
  }, [value, translateX]);

  const handlePress = () => {
    onValueChange(!value);
  };

  const thumbPosition = translateX.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 24],
  });

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={handlePress}
      style={[
        styles.container,
        { backgroundColor: value ? activeColor : inactiveColor },
      ]}
    >
      <Animated.View
        style={[
          styles.thumb,
          {
            transform: [{ translateX: thumbPosition }],
          },
        ]}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 56,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    padding: 2,
  },
  thumb: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
});
