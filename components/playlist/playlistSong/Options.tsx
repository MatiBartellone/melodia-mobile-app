import { Song } from "@/types/song";
import { View, TouchableOpacity, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import { FavoriteIcon, TrashIcon } from "@/utils/icons";
import { useUser } from "@/context/user-context";
interface OptionsProps {
    song: Song;
    onFavoritePress: () => void;
    onTrashPress: () => void;
    playlistOwnerId: string;
}

export default function Options({
  song,
  onFavoritePress,
  onTrashPress,
  playlistOwnerId,
}: OptionsProps) {
  const { user } = useUser();

  return (
    <View style={styles.container}>
      <View style={styles.leftSection}>
        <AppText style={styles.title}>{song.title}</AppText>
      </View>

      <View style={styles.separator} />

      <View style={styles.rightSection}>
        <TouchableOpacity onPress={onFavoritePress} style={styles.icon}>
          <FavoriteIcon size={22} color="white" />
        </TouchableOpacity>

        {playlistOwnerId === user?.id && (
          <TouchableOpacity onPress={onTrashPress} style={styles.icon}>
            <TrashIcon size={34} color="white" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#111",
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
    flexDirection: "row",
    alignItems: "center",
  },

  leftSection: {
    flex: 7,
    paddingRight: 10,
  },

  rightSection: {
    flex: 3,
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 10,
  },

  separator: {
    width: 1.5,
    backgroundColor: "white",
    alignSelf: "stretch",
    marginHorizontal: 8,
  },

  title: {
    color: "white",
    fontSize: 20,
    fontWeight: "600",
    flexShrink: 1,
    flexWrap: "wrap",
  },

  icon: {
    marginLeft: 10,
  },
});