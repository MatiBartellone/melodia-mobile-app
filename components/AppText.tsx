import React from "react";
import { Text, TextProps } from "react-native";

type FontWeight = "black" | "blackItalic" | "bold" | "boldItalic" | "book" | "bookItalic" | "medium" | "mediumItalic";

const fontMap: Record<FontWeight, string> = {
  black: "CircularStd-Black",
  blackItalic: "CircularStd-BlackItalic",
  bold: "CircularStd-Bold",
  boldItalic: "CircularStd-BoldItalic",
  book: "CircularStd-Book",
  bookItalic: "CircularStd-BookItalic",
  medium: "CircularStd-Medium",
  mediumItalic: "CircularStd-MediumItalic",
};

type Props = TextProps & {
  weight?: FontWeight;
  style?: any;
};

export default function AppText({ weight = "book", style, ...props }: Props) {
  return (
    <Text
      {...props}
      style={[
        { fontFamily: fontMap[weight] },
        style,
      ]}
    />
  );
}