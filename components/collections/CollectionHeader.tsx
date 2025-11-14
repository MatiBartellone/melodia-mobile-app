import React from "react";
import { View, Image, StyleSheet, TouchableOpacity } from "react-native";
import AppText from "@/components/AppText";
import { Collection } from "@/types/collection";
import { COLORS } from "@/constants/colors";
import { User } from "@/types/user";
import usersService from "@/services/usersService";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

interface Props {
  collection: any;
  onArtistPress?: (artistId: string) => void;
  onBackPress?: () => void;
}

const CollectionHeader: React.FC<Props> = ({
  collection,
  onArtistPress,
  onBackPress,
}) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const coverUri = collection.cover_url || null;
  const rawType = String(collection.type ?? "");
  const typeLabel =
    rawType.length <= 2
      ? rawType.toUpperCase() // mantener siglas cortas (EP, DJ, ...)
      : rawType.charAt(0).toUpperCase() + rawType.slice(1).toLowerCase();
  const publishedTs = Date.parse(collection.published_at ?? "") || 0;
  const publishedLabel = publishedTs
    ? new Intl.DateTimeFormat("es-ES", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date(publishedTs))
    : "";

  const artistId =
    Array.isArray(collection.artists_ids) && collection.artists_ids.length > 0
      ? collection.artists_ids[0]
      : undefined;

  const [artist, setArtist] = React.useState<User | null>(null);

  React.useEffect(() => {
    let isMounted = true;
    // evitar volver a fetch si ya tenemos el mismo artista
    if (!artistId) return;
    if (artist && ((artist as any).id || (artist as any)._id) === artistId)
      return;
    (async () => {
      try {
        const user = await usersService.fetchUserById(artistId);
        if (!isMounted) return;
        setArtist(user);
      } catch (e) {
        // silencioso
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [artistId, artist]);

  const artistName = artist?.username || "Artista";

  return (
    <LinearGradient
      colors={[COLORS.tertiary, COLORS.background]}
      start={[0, 0]}
      end={[0, 1]}
      style={[styles.wrap, { paddingTop: insets.top + 20 }]}
    >
      <TouchableOpacity
        onPress={onBackPress}
        style={[styles.backBtn, { top: insets.top + 16 }]}
        activeOpacity={0.8}
      >
        <Feather name="arrow-left" size={24} color={COLORS.textPrimary} />
      </TouchableOpacity>

      <Image
        source={coverUri ? { uri: coverUri } : undefined}
        style={styles.cover}
      />
      <View style={styles.meta}>
        <AppText weight="bold" style={styles.title} numberOfLines={2}>
          {collection.title}
        </AppText>

        <View style={styles.artistRow}>
          {(() => {
            if (artist?.profilePhoto) {
              return (
                <View style={styles.avatar}>
                  <Image
                    source={{ uri: artist.profilePhoto }}
                    style={styles.avatarImage}
                  />
                </View>
              );
            }

            const initials = artistName
              .split(" ")
              .map((p: string) => (p && p[0]) || "")
              .slice(0, 2)
              .join("")
              .toUpperCase();

            return (
              <View style={styles.avatar}>
                <AppText style={styles.avatarText}>{initials}</AppText>
              </View>
            );
          })()}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => artistId && onArtistPress && onArtistPress(artistId)}
          >
            <AppText weight="bold" style={styles.artistName}>
              {artistName}
            </AppText>
          </TouchableOpacity>
        </View>

        <View style={styles.infoRow}>
          <AppText style={styles.typeText}>{typeLabel}</AppText>
          {publishedLabel ? <AppText style={styles.dot}>·</AppText> : null}
          {publishedLabel ? (
            <AppText style={styles.dateText}>{publishedLabel}</AppText>
          ) : null}
        </View>
      </View>
    </LinearGradient>
  );
};

const COVER_SIZE = 240;

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    marginBottom: 20,
    alignItems: "center",
  },
  backBtn: {
    position: "absolute",
    left: 16,
    backgroundColor: "transparent",
  },
  cover: {
    width: COVER_SIZE,
    height: COVER_SIZE,
    borderRadius: 6,
  },
  meta: {
    marginTop: 12,
    width: "100%",
    paddingHorizontal: 16,
    alignItems: "flex-start",
  },
  title: { fontSize: 24, color: COLORS.textPrimary, marginTop: 10 },
  artistRow: { flexDirection: "row", alignItems: "center", marginVertical: 12 },
  avatar: {
    width: 20,
    height: 20,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: COLORS.textPrimary, fontSize: 10 },
  artistName: { marginLeft: 6, color: COLORS.textPrimary, fontSize: 15 },
  avatarImage: {
    width: 20,
    height: 20,
    borderRadius: 20,
    resizeMode: "cover",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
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
