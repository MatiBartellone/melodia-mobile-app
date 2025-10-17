import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';
import AppText from '../AppText';

type ScrollingTextProps = {
  text: string;
  style?: any;
  containerStyle?: any;
};

export default function ScrollingText({ text, style, containerStyle }: ScrollingTextProps) {
  const scrollX = useRef(new Animated.Value(0)).current;
  const [containerWidth, setContainerWidth] = React.useState(0);
  const [textWidth, setTextWidth] = React.useState(0);

  useEffect(() => {
    if (textWidth > containerWidth && containerWidth > 0) {
      // Start scrolling animation if text is wider than container
      const scrollDistance = textWidth - containerWidth + 20; // 20px padding
      
      Animated.loop(
        Animated.sequence([
          Animated.timing(scrollX, {
            toValue: -scrollDistance,
            duration: Math.max(3000, scrollDistance * 20), // Adjust speed based on distance
            useNativeDriver: true,
          }),
          Animated.timing(scrollX, {
            toValue: 0,
            duration: 1000,
            useNativeDriver: true,
          }),
        ]),
        { iterations: -1 }
      ).start();
    }
  }, [textWidth, containerWidth, scrollX]);

  return (
    <View 
      style={[styles.container, containerStyle]}
      onLayout={(event) => {
        setContainerWidth(event.nativeEvent.layout.width);
      }}
    >
      <Animated.View 
        style={[
          styles.textContainer,
          { 
            transform: [{ translateX: scrollX }] 
          }
        ]}
      >
        <AppText 
          style={[styles.text, style]}
          onLayout={(event) => {
            setTextWidth(event.nativeEvent.layout.width);
          }}
        >
          {text}
        </AppText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    flex: 1,
  },
  textContainer: {
    flexDirection: 'row',
  },
  text: {
    color: '#fff',
    fontSize: 15,
  },
});