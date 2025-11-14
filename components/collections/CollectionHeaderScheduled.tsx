import React from "react";
import {
  View,
  Image,
  ImageBackground,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
} from "react-native";
import AppText from "@/components/AppText";
import CountdownScheduled from "./CountdownScheduled";
import { COLORS } from "@/constants/colors";
import usersService from "@/services/usersService";
import { User } from "@/types/user";
import Feather from "@expo/vector-icons/build/Feather";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

interface Props {
  collection: any;
  onArtistPress?: (artistId: string) => void;
  onCoverPress?: () => void;
  onBackPress?: () => void;
  onCountdownComplete?: () => void;
}

const COVER_SIZE = 230;

const CollectionHeaderScheduled: React.FC<Props> = ({
  collection,
  onArtistPress,
  onCoverPress,
  onBackPress,  
  onCountdownComplete,
}) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const artistId =
    Array.isArray(collection.artists_ids) && collection.artists_ids.length > 0
      ? collection.artists_ids[0]
      : undefined;

  const [artist, setArtist] = React.useState<User | null>(null);

  React.useEffect(() => {
    let isMounted = true;
    if (artistId) {
      usersService.fetchUserById(artistId).then((user: User) => {
        if (isMounted) setArtist(user);
      });
    }
    return () => {
      isMounted = false;
    };
  }, [artistId]);

  const artistAvatar = artist?.profilePhoto;

  const coverForCountdown = collection.cover_url;

  const publishedTs =
    Date.parse(collection.scheduled_date ?? collection.published_at ?? "") || 0;

  const formatLaunchLabel = (ts: number) => {
    if (!ts) return "";
    try {
      const dt = new Date(ts);
      const parts = new Intl.DateTimeFormat("es-ES", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }).formatToParts(dt);
      const day = parts.find((p) => p.type === "day")?.value ?? "";
      const month = parts.find((p) => p.type === "month")?.value ?? "";
      const year = parts.find((p) => p.type === "year")?.value ?? "";
      const monthCap = month
        ? month.charAt(0).toUpperCase() + month.slice(1)
        : "";
      return `Lanzamiento el ${day} de ${monthCap}, ${year}`;
    } catch {
      return "";
    }
  };

  return (
    <View style={styles.wrap}>
      <LinearGradient
        colors={[COLORS.tertiary, COLORS.background]}
        style={styles.gradientBg}
        start={[0.5, 0]}
        end={[0.5, 0.9]}
      />
      <TouchableOpacity
        activeOpacity={onCoverPress ? 0.85 : 1}
        onPress={onCoverPress}
        style={styles.coverWrap}
      >
        <TouchableOpacity
          onPress={onBackPress}
          style={[styles.backBtn, { top: insets.top + 16 }]}
          activeOpacity={0.8}
        >
          <Feather name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={styles.centerContainer}>
          <Image
            source={collection.cover_url ? { uri: collection.cover_url } : undefined}
            style={styles.coverImage}
          />
          <View style={styles.countdownContainerNew}>
            <CountdownScheduled
              coverUrl={coverForCountdown}
              targetTimestamp={publishedTs}
              widthPercent={0.9}
              onComplete={onCountdownComplete}
            />
          </View>
        </View>
      </TouchableOpacity>
      

      <View style={styles.meta}>
        <AppText weight="bold" style={styles.title} numberOfLines={2}>
          {collection.title}
        </AppText>

        <View style={styles.artistRow}>
          <Image
            source={artistAvatar ? { uri: artistAvatar } : undefined}
            style={styles.avatar}
          />
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => artistId && onArtistPress && onArtistPress(artistId)}
          >
            <AppText weight="bold" style={styles.artistName}>
              {artist?.username}
            </AppText>
          </TouchableOpacity>
        </View>

        <View style={styles.infoRow}>
          <AppText style={styles.typeText}>
            {(collection.type || "").charAt(0).toUpperCase() +
              (collection.type || "").slice(1)}
          </AppText>

          {publishedTs ? (
            <>
              <AppText style={styles.dot}> · </AppText>
              <AppText style={styles.launchText}>
                {formatLaunchLabel(publishedTs)}
              </AppText>
            </>
          ) : null}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    backgroundColor: "transparent",
    position: "relative",
  },
  gradientBg: {
    ...StyleSheet.absoluteFillObject,
    zIndex: -1,
  },
  backBtn: {
    zIndex: 10,
    position: "absolute",
    left: 16,
    backgroundColor: "rgba(0,0,0,0.5)",
    padding: 8,
    borderRadius: 20,
  },
  coverWrap: {
    width: "100%",
  },
  cover: {
    justifyContent: "flex-end",
  },
  centerContainer: {
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    paddingTop: 50,
    paddingBottom: 16,
    backgroundColor: "transparent",
  },
  coverImage: {
    width: COVER_SIZE,
    height: COVER_SIZE,
    borderRadius: 19,
    backgroundColor: "#eee",
    marginBottom: 16,
    resizeMode: "cover",
  },
  countdownContainerNew: {
    width: "100%",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  meta: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: "transparent",
  },
  title: {
    fontSize: 22,
    color: COLORS.textPrimary,
  },
  artistRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
  },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.06)",
    marginRight: 10,
  },
  artistName: {
    color: COLORS.textPrimary,
    fontSize: 16,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    flexWrap: "wrap",
  },
  typeText: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
  dot: {
    color: COLORS.textSecondary,
    marginHorizontal: 6,
  },
  launchText: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
});

export default CollectionHeaderScheduled;
