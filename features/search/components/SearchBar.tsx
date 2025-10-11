import React, { useState, useRef } from 'react';
import {
  TextInput,
  StyleSheet,
  Animated,
  Pressable,
} from 'react-native';
import { COLORS } from '@/constants/colors';

interface SearchBarProps {
  placeholder?: string;
  onSearch?: (text: string) => void;
  onFocus?: () => void;
  onChangeText?: (text: string) => void;
  value?: string;
  style?: any;
  autoFocus?: boolean;
}

export default function SearchBar({
  placeholder = "¿Qué quieres escuchar?",
  onSearch,
  onFocus,
  onChangeText,
  value,
  style,
  autoFocus = false,
}: SearchBarProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [animatedValue] = useState(new Animated.Value(0));
  const inputRef = useRef<TextInput | null>(null);

  const handleFocus = () => {
    setIsFocused(true);
    Animated.timing(animatedValue, {
      toValue: 1,
      duration: 200,
      useNativeDriver: false,
    }).start();
    onFocus?.();
  };

  const handleBlur = () => {
    setIsFocused(false);
    Animated.timing(animatedValue, {
      toValue: 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  };

  const handleSearch = () => {
    if (onSearch && value) {
      onSearch(value);
    }
  };

  const borderColor = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['#333333', COLORS.textPrimary],
  });

  return (
    <Pressable onPress={() => inputRef.current?.focus()}>
      <Animated.View style={[styles.container, { borderColor }, style]}>
        <TextInput
          ref={inputRef}
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor="#888888"
          value={value}
          onChangeText={onChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onSubmitEditing={handleSearch}
          autoFocus={autoFocus}
          returnKeyType="search"
          selectionColor={COLORS.textPrimary}
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#353535',
    borderRadius: 8,
    paddingHorizontal: 8,
    marginVertical: 8,
  },
  input: {
    color: '#ffffff',
    fontSize: 16,
    fontFamily: 'CircularStd-Book',
    paddingVertical: 5,
  },
});