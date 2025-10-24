import React from "react";
import {
  View,
  Image,
  StyleSheet,
  TouchableOpacity,
  StyleProp,
  ViewStyle,
} from "react-native";
import AppText from "@/components/AppText";
import { Collection } from "@/types/collection";
import { COLORS } from "@/constants/colors";

interface CollectionCardProps {
  collection: Collection;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  showYear?: boolean;
  isLatest?: boolean;
}

const CollectionCard: React.FC<CollectionCardProps> = ({
  collection,
  onPress,
  style,
  showYear = true,
  isLatest = false,
}) => {
  // safe year (evita NaN)
  const publishedTs = Date.parse(collection.published_at ?? "") || 0;
  const createdTs = Date.parse(collection.created_at ?? "") || 0;
  const year =
    publishedTs || createdTs
      ? new Date(publishedTs || createdTs).getFullYear()
      : null;

  return (
    <TouchableOpacity
      style={[styles.row, style]}
      onPress={onPress}
      activeOpacity={onPress ? 0.8 : 1}
    >
      <Image source={{ uri: collection.cover_url }} style={styles.cover} />
      <View style={styles.info}>
        {isLatest ? (
        <AppText weight="medium" style={styles.latestBadge}>
          Último lanzamiento
        </AppText>
      ) : null}
        <AppText weight="bold" style={styles.title} numberOfLines={1}>
          {collection.title}
        </AppText>
        {showYear && year ? (
          <AppText style={styles.year}>{year}</AppText>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    width: "100%",
  },
  cover: {
    width: 92,
    height: 92,
    borderRadius: 10,
    marginRight: 16,
    backgroundColor: "#222",
  },
  info: {
    flex: 1,
    justifyContent: "center",
  },
  title: {
    fontSize: 18,
    color: COLORS.textPrimary,
  },
  year: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 6,
  },
  latestBadge: {
    textAlign: "center",
    alignSelf: "flex-start",
    color: "#fff",
    fontSize: 12,
    backgroundColor: "rgba(128, 71, 227, 0.2)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 4,
  },
});

export default CollectionCard;
