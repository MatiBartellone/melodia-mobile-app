import { Song } from "@/types/song";
import { View, TouchableOpacity, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import { TrashIcon } from "@/utils/icons";
import LikeButton from "@/components/buttons/LikeButton";

interface OptionsProps {
  song: Song;
  onFavoritePress: () => void;
  onTrashPress: () => void;
}

export default function Options({
  song,
  onFavoritePress,
  onTrashPress,
}: OptionsProps) {
  return (
    <View style={styles.container}>
      <AppText style={styles.title}>{song.title}</AppText>
      <View style={styles.separator} />
      <TouchableOpacity onPress={onFavoritePress}>
        <LikeButton songId={song.id} size={24} color="white" />
      </TouchableOpacity>
      <View style={styles.separator} />
      <TouchableOpacity onPress={onTrashPress}>
        <TrashIcon size={43} color="white" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  separator: {
    width: 1.5,
    height: 25,
    backgroundColor: "white",
    marginHorizontal: 5,
  },
  title: {
    color: "white",
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
    // paddingBottom: 16,
  },
  container: {
    backgroundColor: "#111",
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
