import React from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import AppText from '@/components/AppText';
import { RepeatMode } from '@/components/player/core/PlayerManager';

interface RepeatButtonProps {
  repeatMode: RepeatMode;
  onToggle: () => void;
  size?: number;
  style?: any;
}

// Custom repeat icon with rounded rectangle and arrow
const CustomRepeatIcon = ({ size = 24, color = '#b3b3b3', repeatMode = 'none' }: { 
  size?: number; 
  color?: string; 
  repeatMode?: RepeatMode;
}) => {
  const strokeWidth = 2;
  const radius = 4;
  const rectWidth = size * 0.75; // Made bigger
  const rectHeight = size * 0.6; // Made taller (was 0.5)
  const centerX = size / 2;
  const centerY = size / 2;
  
  // Calculate path for rounded rectangle with gap for "1" if needed
  const startX = centerX - 4; // Start further to the left
  const startY = centerY + rectHeight / 2;
  const endX = centerX + 4; // End further to the right  
  const endY = centerY + rectHeight / 2;
  const leftX = centerX - rectWidth / 2;
  const rightX = centerX + rectWidth / 2;
  const topY = centerY - rectHeight / 2;
  const bottomY = centerY + rectHeight / 2;
  
  let pathData;
  
  if (repeatMode === 'one') {
    // Path with clean gap in the top for the "1"
    const gapStart = centerX - 6;
    const gapEnd = centerX + 6;
    
    pathData = `
      M ${startX} ${startY}
      L ${leftX + radius} ${bottomY}
      Q ${leftX} ${bottomY} ${leftX} ${bottomY - radius}
      L ${leftX} ${topY + radius}
      Q ${leftX} ${topY} ${leftX + radius} ${topY}
      L ${gapStart} ${topY}
      M ${gapEnd} ${topY}
      L ${rightX - radius} ${topY}
      Q ${rightX} ${topY} ${rightX} ${topY + radius}
      L ${rightX} ${bottomY - radius}
      Q ${rightX} ${bottomY} ${rightX - radius} ${bottomY}
      L ${endX} ${endY}
    `;
  } else {
    // Continuous path for none and all modes
    pathData = `
      M ${startX} ${startY}
      L ${leftX + radius} ${bottomY}
      Q ${leftX} ${bottomY} ${leftX} ${bottomY - radius}
      L ${leftX} ${topY + radius}
      Q ${leftX} ${topY} ${leftX + radius} ${topY}
      L ${rightX - radius} ${topY}
      Q ${rightX} ${topY} ${rightX} ${topY + radius}
      L ${rightX} ${bottomY - radius}
      Q ${rightX} ${bottomY} ${rightX - radius} ${bottomY}
      L ${endX} ${endY}
    `;
  }
  
  return (
    <View style={{ width: size, height: size + 8, position: 'relative' }}>
      <Svg width={size} height={size + 8} viewBox={`0 0 ${size} ${size + 8}`}>
        {/* Main path */}
        <Path
          d={pathData}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        
        {/* Arrow head pointing left (into the start) */}
        <Path
          d={`M ${startX + 8} ${startY - 3} L ${startX + 6} ${startY} L ${startX + 8} ${startY + 3}`}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        
        {/* Dot for "all" and "one" modes */}
        {(repeatMode === 'all' || repeatMode === 'one') && (
          <Circle
            cx={centerX}
            cy={bottomY + 10}
            r={2.5}
            fill={color}
          />
        )}
      </Svg>
      
      {/* "1" for "one" mode */}
      {repeatMode === 'one' && (
        <View style={{
          position: 'absolute',
          left: centerX - 6,
          top: topY - 9, // Bajado de -14 a -10
          width: 12,
          alignItems: 'center',
        }}>
          <AppText style={{
            fontSize: 11,
            fontWeight: 'bold',
            color: color,
            textAlign: 'center',
          }}>1</AppText>
        </View>
      )}
    </View>
  );
};

export default function RepeatButton({ 
  repeatMode, 
  onToggle, 
  size = 24, 
  style 
}: RepeatButtonProps) {
  const getIconColor = () => {
    return repeatMode === 'none' ? '#ffffffff' : '#1DB954';
  };

  return (
    <TouchableOpacity
      onPress={onToggle}
      style={[styles.container, style]}
      activeOpacity={0.7}
    >
      <View style={styles.iconContainer}>
        <CustomRepeatIcon 
          size={size} 
          color={getIconColor()} 
          repeatMode={repeatMode}
        />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 12, // Increased from 8 to 12
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
});