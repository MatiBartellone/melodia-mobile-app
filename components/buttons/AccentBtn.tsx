import React from 'react';
import { TouchableOpacity, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { COLORS } from '../../constants/colors';
import AppText from '../AppText';
import { Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

type Props = {
  onPress: () => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

export default function AccentBtn({ onPress, children, style }: Props) {
  return (
    <TouchableOpacity style={[styles.button, style]} onPress={onPress} activeOpacity={0.8}>
      <AppText weight="medium" style={styles.text}>
        {children}
      </AppText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    width: '100%',
    backgroundColor: COLORS.accent,
    paddingVertical: 12,
    borderRadius: 24,
    alignItems: 'center',
  },
  text: {
    color: 'white',
    fontSize: width * 0.045,
    letterSpacing: 0.5,
  },
});