import React from "react";
import { TouchableOpacity, StyleSheet } from "react-native";
import AppText from "@/components/AppText";

interface ActionButtonProps {
  icon: React.ReactNode;
  text: string;      
  onPress: () => void;     
  disabled?: boolean;
  style?: object;            
  textStyle?: object;           
}

export default function ActionButton({
  icon,
  text,
  onPress,
  disabled = false,
  style,
  textStyle,
}: ActionButtonProps) {
  return (
    <TouchableOpacity
      style={[styles.button, style, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled}
    >
      {icon}
      <AppText style={[styles.text, textStyle]}>{text}</AppText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1A1A1A",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 18,
    marginRight: 8,
    height: 34,
  },
  text: {
    color: "#fff",
    marginLeft: 6,
    fontSize: 13,
    top: 1,
  },
  disabled: {
    opacity: 0.5,
  },
});
