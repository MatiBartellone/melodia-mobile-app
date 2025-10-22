import React from "react";
import {
  View,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import AppText from "@/components/AppText";
import TrackItem from "./TrackItem";
import { Collection } from "@/types/collection";
import { Song } from "@/types/song";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";

interface Props {
  collection: Collection;
  songs: Song[];
  loading?: boolean;
  onPlayAll?: () => void;
  onShuffle?: () => void;
  isShuffleActive?: boolean;
  onTrackPress?: (song: Song, index: number) => void;
}

const CollectionTracks: React.FC<Props> = ({
  collection,
  songs,
  loading,
  onPlayAll,
  onShuffle,
  isShuffleActive,
  onTrackPress,
}) => {
  const renderEmpty = () => (
    <View style={styles.empty}>
      <AppText>No hay canciones</AppText>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <AppText weight="bold" style={styles.sectionTitle}>
          Pistas
        </AppText>

        <View style={styles.headerButtons}>
          <TouchableOpacity onPress={onShuffle} style={styles.shuffleBtn}>
            <Ionicons
              name="shuffle"
              size={20}
              color={isShuffleActive ? COLORS.secondary : COLORS.textSecondary}
            />
          </TouchableOpacity>

          <TouchableOpacity onPress={onPlayAll} style={styles.playBtn}>
            <Ionicons name="play" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="small" color={COLORS.secondary} />
      ) : (
        <FlatList
          data={songs}
          keyExtractor={(t) => t.id}
          renderItem={({ item, index }) => (
            <TrackItem
              song={item}
              index={index}
              collectionState={(collection.state ?? "").toLowerCase()}
              onPress={() => onTrackPress && onTrackPress(item, index)}
            />
          )}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={{ paddingBottom: 40 }}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginTop: 16, flex: 1, width: "100%" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 18, color: COLORS.textPrimary },
  headerButtons: { flexDirection: "row", alignItems: "center" },
  shuffleBtn: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  playBtn: {
    width: 50,
    height: 50,
    borderRadius: 28,
    backgroundColor: COLORS.secondary,
    justifyContent: "center",
    alignItems: "center",
  },
  empty: { paddingVertical: 20, alignItems: "center" },
});

export default CollectionTracks;
