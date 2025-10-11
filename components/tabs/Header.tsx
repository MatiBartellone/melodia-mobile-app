import React, { useContext } from "react";
import { View, StyleSheet, TouchableOpacity, Image } from "react-native";
import { COLORS } from "@/constants/colors";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TopBarMenuContext } from "@/app/(tabs)/_layout";
import AppText from "../AppText";

type Props = {
  username?: string;
  photo?: string;
  right?: React.ReactNode;
  firstRightCorner?: React.ReactNode;
  secondRightCorner?: React.ReactNode;
};

export default function Header({ username, photo, right,  firstRightCorner,secondRightCorner}: Props) {
  const firstLetter = username ? username[0].toUpperCase() : "?";
  const insets = useSafeAreaInsets();
  const { open } = useContext(TopBarMenuContext);
  
  return (
    <View style={[styles.header, { paddingTop: insets.top, height: 56 + insets.top }]}>
      <TouchableOpacity style={styles.avatar} onPress={open}>
        {photo ? (
          <Image source={{ uri: photo }} style={styles.avatarImage} />
        ) : (
          <AppText style={styles.avatarText}>{firstLetter}</AppText>
        )}
      </TouchableOpacity>

      <View style={styles.right}>{right}</View>

      <View style={styles.rightCorner}>
        {firstRightCorner}
        {secondRightCorner}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: "#222",
  },
  avatar: {
    width: 37,
    height: 37,
    borderRadius: 18.5,
    backgroundColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  avatarText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 18,
  },
  right: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  avatarImage: {
    width: 37,
    height: 37,
    borderRadius: 18.5,
  },
  rightCorner: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: -8,
    gap:2,
  }
});
