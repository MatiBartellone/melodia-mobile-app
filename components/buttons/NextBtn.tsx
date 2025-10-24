import React from "react";
import { TouchableOpacity, StyleSheet } from "react-native";
import AppText from "../AppText";

type Props = {
  onPress: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  style?: any;
  textStyle?: any;
};

export default function NextBtn({ onPress, children, disabled, style, textStyle }: Props) {
  return (
    <TouchableOpacity
      style={[
        styles.btn,
        disabled ? styles.btnDisabled : styles.btnEnabled,
        style,
      ]}
      onPress={onPress}
      activeOpacity={0.8}
      disabled={disabled}
    >
      <AppText
        weight="bold"
        style={[
          styles.text,
          textStyle,
        ]}
      >
        {children}
      </AppText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderRadius: 24,
    paddingVertical: 14,
    paddingHorizontal: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  btnEnabled: {
    backgroundColor: "#fff",
  },
  btnDisabled: {
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  text: {
    color: "#000",
    fontSize: 18,
  },
});