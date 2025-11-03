import React from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppText from '@/components/AppText';
import { RepeatMode } from '@/components/player/core/PlayerManager';

interface RepeatButtonProps {
  repeatMode: RepeatMode;
  onToggle: () => void;
  size?: number;
  style?: any;
}

export default function RepeatButton({ 
  repeatMode, 
  onToggle, 
  size = 24, 
  style 
}: RepeatButtonProps) {
  const getIconColor = () => {
    return repeatMode === 'none' ? '#b3b3b3' : '#1DB954'; // Gray when inactive, green when active
  };

  const getIconName = (): 'repeat' => {
    return 'repeat';
  };

  return (
    <TouchableOpacity
      onPress={onToggle}
      style={[styles.container, style]}
      activeOpacity={0.7}
    >
      <View style={styles.iconContainer}>
        <MaterialCommunityIcons
          name={getIconName()}
          size={size}
          color={getIconColor()}
        />
        {repeatMode === 'one' && (
          <View style={styles.oneIndicator}>
            <AppText style={styles.oneText}>1</AppText>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  oneIndicator: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#1DB954',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  oneText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#000000',
    textAlign: 'center',
    lineHeight: 14,
  },
});