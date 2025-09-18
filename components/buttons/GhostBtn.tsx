import React from 'react';
import { TouchableOpacity, StyleSheet, ViewStyle, StyleProp, View } from 'react-native';
import AppText from '../AppText';
import { Dimensions } from 'react-native';
import { COLORS } from '@/constants/colors';

const { width } = Dimensions.get('window');

type Props = {
  onPress: () => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  leftIcon?: React.ReactNode;
};

export default function GhostBtn({ onPress, children, style, leftIcon }: Props) {
  return (
    <TouchableOpacity style={[styles.button, style]} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.content}>
        {leftIcon && <View style={styles.icon}>{leftIcon}</View>}
        <AppText weight="medium" style={styles.text}>
          {children}
        </AppText>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    width: '100%',
    backgroundColor: COLORS.tertiary,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    paddingVertical: 12,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  content: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  icon: {
    position: 'absolute',
    left: 20,
    top: '50%',
    transform: [{ translateY: -10 }],
    zIndex: 1,
  },
  text: {
    color: 'white',
    fontSize: width * 0.045,
    letterSpacing: 0.5,
    textAlign: 'center',
    width: '100%',
  },
});