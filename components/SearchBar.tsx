import React, { useState, useRef } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Pressable,
} from 'react-native';
import { SearchIcon } from '@/utils/icons';
import { COLORS } from '@/constants/colors';

interface SearchBarProps {
  placeholder?: string;
  onSearch?: (text: string) => void;
  onFocus?: () => void;
  onChangeText?: (text: string) => void;
  onPress?: () => void;
  value?: string;
  style?: any;
  autoFocus?: boolean;
  editable?: boolean;
  placeholderColor?: string;
  iconColor?: string;
}

export default function SearchBar({
  placeholder = "¿Qué querés escuchar?",
  onSearch,
  onFocus,
  onChangeText,
  onPress,
  value,
  style,
  autoFocus = false,
  editable = true,
  placeholderColor,
  iconColor,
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
    <Pressable onPress={() => (onPress ? onPress() : inputRef.current?.focus())}>
      <Animated.View style={[styles.container, { borderColor }, style]}>
        <TextInput
          ref={inputRef}
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={placeholderColor ?? "#888888"}
          value={value}
          onChangeText={onChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onSubmitEditing={handleSearch}
          autoFocus={autoFocus}
          returnKeyType="search"
          selectionColor={COLORS.textPrimary}
          editable={editable}
        />
        <TouchableOpacity 
          style={styles.searchButton} 
          onPress={() => (onPress ? onPress() : handleSearch())}
          activeOpacity={0.7}
        >
          <SearchIcon 
            color={isFocused ? COLORS.textPrimary : (iconColor ?? '#888888')} 
            size={20} 
          />
        </TouchableOpacity>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 25,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 3,
    marginHorizontal: 16,
    marginVertical: 8,
  },
  input: {
    flex: 1,
    color: '#ffffff',
    fontSize: 16,
    fontFamily: 'CircularStd-Book',
    paddingRight: 12,
  },
  searchButton: {
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
});