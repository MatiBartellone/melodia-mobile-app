import React from "react";
import { TouchableOpacity, StyleSheet, ViewStyle } from "react-native";
import AppText from "../AppText";

type Props = {
  title: string;
  selected?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
};

export default function SelectableButton({
  title,
  selected = false,
  onPress,
  style,
}: Props) {
  return (
    <TouchableOpacity
      style={[
        styles.button,
        selected ? styles.selected : styles.unselected,
        style,
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <AppText weight="medium" style={[styles.text, selected ? styles.textSelected : styles.textUnselected]}>
        {title}
      </AppText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  selected: {
    borderColor: "#FFF",
    backgroundColor: "rgba(179,179,179,0.1)",
  },
  unselected: {
    borderColor: "rgba(255,255,255,0.4)",
    backgroundColor: "rgba(179,179,179,0.1)",
  },
  text: {
    fontSize: 18,
    textAlign: "center",
  },
  textSelected: {
    color: "#FFF",
  },
  textUnselected: {
    color: "rgba(255,255,255,0.4)",
  },
});