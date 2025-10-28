import React, { useMemo } from "react";
import {
  View,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
} from "react-native";
import AppText from "@/components/AppText";
import { Feather } from "@expo/vector-icons";
import { COLORS } from "@/constants/colors";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Collection } from "@/types/collection";

interface ScheduledReleasesBlockProps {
  releases: Collection[];
  artistId: string;
}

const SCREEN_WIDTH = Dimensions.get("window").width;
const CARD_HEIGHT = 120;
const CARD_MARGIN = 18;
const COVER_SIZE = 90;

const ScheduledReleasesBlock: React.FC<ScheduledReleasesBlockProps> = ({
  releases,
  artistId,
}) => {
  const router = useRouter();

  const sorted = useMemo(
    () =>
      [...releases].sort(
        (a, b) =>
          Date.parse(a.scheduled_date ?? a.published_at ?? a.created_at ?? "") -
          Date.parse(b.scheduled_date ?? b.published_at ?? b.created_at ?? "")
      ),
    [releases]
  );

  const formatLaunchLabel = (ts: number) => {
    if (!ts) return "";
    try {
      const dt = new Date(ts);
      const day = dt.getDate().toString().padStart(2, "0");
      const month = dt
        .toLocaleString("es-ES", { month: "short" })
        .replace(".", "");
      return `Lanzamiento ${day} ${
        month.charAt(0).toUpperCase() + month.slice(1)
      }`;
    } catch {
      return "";
    }
  };

  if (!sorted || sorted.length === 0) return null;

  return (
    <View style={styles.container}>
      {sorted.map((item) => {
        const targetTs =
          Date.parse(
            item.scheduled_date ?? item.published_at ?? item.created_at ?? ""
          ) || 0;
        return (
          <TouchableOpacity
            key={item.id}
            style={styles.cardTouchable}
            activeOpacity={0.92}
            onPress={() =>
              router.push({
                pathname: "/(tabs)/collection/[collection_id]",
                params: {
                  collection_id: item.id,
                  is_scheduled: "true",
                  from: `/(tabs)/artist/${item.artists_ids[0]}/discography`,
                },
              })
            }
          >
            <LinearGradient
              colors={["#1c0637ff", "#8d42deff", "#1c0637ff"]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.8 }}
              style={styles.cardGradient}
            >
              {/* Cover */}
              <Image
                source={item.cover_url ? { uri: item.cover_url } : undefined}
                style={styles.cover}
              />
              {/* Info */}
              <View style={styles.infoContainer}>
                <View style={styles.launchRow}>
                  <Feather
                    name="calendar"
                    size={18}
                    color="#fff"
                    style={{ marginRight: 6 }}
                  />
                  <AppText style={styles.launchText}>
                    {formatLaunchLabel(targetTs)}
                  </AppText>
                </View>
                <AppText weight="bold" style={styles.title} numberOfLines={2}>
                  {item.title}
                </AppText>
                <AppText style={styles.typeInCamino}>
                  {item.type
                    ? `${
                        item.type.charAt(0).toUpperCase() + item.type.slice(1)
                      } en camino`
                    : "En camino"}
                </AppText>
              </View>
              {/* Flecha derecha */}
              <View style={styles.arrowContainer}>
                <Feather name="chevron-right" size={28} color="#fff" />
              </View>
            </LinearGradient>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: CARD_MARGIN,
    gap: 14,
  },
  cardTouchable: {
    marginBottom: 8,
    overflow: "hidden",
  },
  cardGradient: {
    flexDirection: "row",
    alignItems: "center",
    height: CARD_HEIGHT,
    width: SCREEN_WIDTH - 32,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
  },
  cover: {
    width: COVER_SIZE,
    height: COVER_SIZE,
    borderRadius: 8,
    backgroundColor: "#181818",
    marginRight: 18,
  },
  infoContainer: {
    flex: 1,
    justifyContent: "center",
    minWidth: 0,
  },
  launchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 2,
  },
  launchText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  title: {
    color: "#fff",
    fontSize: 18,
    marginBottom: 2,
    marginTop: 2,
  },
  typeInCamino: {
    color: "#E3D6FF",
    fontSize: 14,
    marginTop: 2,
    fontWeight: "500",
  },
  arrowContainer: {
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 12,
  },
});

export default ScheduledReleasesBlock;
