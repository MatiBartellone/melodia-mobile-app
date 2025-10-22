import React from "react";
import { View, Image, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import { Collection } from "@/types/collection";
import { COLORS } from "@/constants/colors";

interface Props {
  collection: any;
}

/**
 * Header: cover grande, título, artista (avatar + name), tipo + fecha + badge "Último lanzamiento" si collection.is_latest === true
 */
const CollectionHeader: React.FC<Props> = ({ collection }) => {
  const coverUri = collection.cover_url || null;
  const artistName =
    Array.isArray(collection.artists_names) && collection.artists_names.length > 0
      ? collection.artists_names[0]
      : "Artista";
  const typeLabel = (collection.type || "").toUpperCase(); // ALBUM / EP / SINGLE
  const publishedTs = Date.parse(collection.published_at ?? "") || 0;
  const publishedLabel = publishedTs
    ? new Intl.DateTimeFormat("es-ES", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date(publishedTs))
    : "";

  //   const isLatest = !!(collection.is_latest || collection.latest || collection.latest_release);

  return (
    <View style={styles.wrap}>
      <Image
        source={coverUri ? { uri: coverUri } : undefined}
        style={styles.cover}
      />
      <View style={styles.meta}>
        <AppText weight="bold" style={styles.title} numberOfLines={2}>
          {collection.title}
        </AppText>

        <View style={styles.artistRow}>
          <View style={styles.avatar}>
            <AppText style={styles.avatarText}>
              {artistName
                .split(" ")
                .map((p: string) => p[0])
                .slice(0, 2)
                .join("")
                .toUpperCase()}
            </AppText>
          </View>
          <AppText style={styles.artistName}>{artistName}</AppText>
        </View>

        <View style={styles.infoRow}>
          <AppText style={styles.typeText}>{typeLabel}</AppText>
          {publishedLabel ? <AppText style={styles.dot}>·</AppText> : null}
          {publishedLabel ? (
            <AppText style={styles.dateText}>{publishedLabel}</AppText>
          ) : null}
        </View>
      </View>
    </View>
  );
};

const COVER_SIZE = 220;

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    marginTop: 12,
    marginBottom: 20,
    alignItems: "center",
  },
  cover: {
    width: COVER_SIZE,
    height: COVER_SIZE,
    borderRadius: 12,
    backgroundColor: "#222",
  },
  meta: {
    marginTop: 12,
    width: "100%",
    paddingHorizontal: 6,
    alignItems: "flex-start",
  },
  title: { fontSize: 22, color: COLORS.textPrimary },
  artistRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: COLORS.textPrimary, fontSize: 14, fontWeight: "700" },
  artistName: { marginLeft: 10, color: COLORS.textPrimary, fontSize: 15 },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    flexWrap: "wrap",
  },
  typeText: { color: COLORS.textSecondary, fontSize: 13 },
  dot: { marginHorizontal: 8, color: COLORS.textSecondary },
  dateText: { color: COLORS.textSecondary, fontSize: 13 },
  latestBadge: {
    marginLeft: 12,
    color: COLORS.secondary,
    fontSize: 13,
    fontWeight: "700",
  },
});

export default CollectionHeader;
