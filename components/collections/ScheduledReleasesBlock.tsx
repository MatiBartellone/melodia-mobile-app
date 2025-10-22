import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  AccessibilityInfo,
  Dimensions,
} from "react-native";
import AppText from "@/components/AppText";
import CollectionCard from "./CollectionCard";
import { Collection } from "@/types/collection";
import { COLORS } from "@/constants/colors";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";

interface ScheduledReleasesBlockProps {
  releases: Collection[];
  artistId: string;
  onPresavePress?: (collection: Collection) => void;
  onPressCard?: (collection: Collection) => void | null;
  cardWidth?: number;
}

const DEFAULT_CARD_WIDTH = 320;
const SCREEN_WIDTH = Dimensions.get("window").width;
const HORIZONTAL_MARGIN = 16;

const ScheduledReleasesBlock: React.FC<ScheduledReleasesBlockProps> = ({
  releases,
  artistId,
  onPresavePress,
  onPressCard = null,
  cardWidth = DEFAULT_CARD_WIDTH,
}) => {
  const router = useRouter();
  const [countdowns, setCountdowns] = useState<Record<string, string>>({});

  const targetDateFor = (c: Collection) =>
    Date.parse(c.scheduled_date ?? c.published_at ?? c.created_at ?? "") || 0;

  const sorted = useMemo(
    () => [...releases].sort((a, b) => targetDateFor(a) - targetDateFor(b)),
    [releases]
  );

  const presaveLink = (c: Collection) =>
    (c as any).presave_url ||
    (c as any).presave_link ||
    (c as any).pre_save_url ||
    (c as any).presave;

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

  if (!sorted || sorted.length === 0) return null;

  const effectiveCardWidth = Math.min(
    cardWidth,
    SCREEN_WIDTH - HORIZONTAL_MARGIN * 2
  );

  return (
    <View style={[styles.container, { paddingHorizontal: HORIZONTAL_MARGIN }]}>
      <View style={styles.headerRow}>
        <AppText weight="bold" style={styles.title}>
          Próximos lanzamientos
        </AppText>
        <AppText style={styles.subtitle}>
          {sorted.length} {sorted.length === 1 ? "lanzamiento" : "lanzamientos"}
        </AppText>
      </View>

      <FlatList
        data={sorted}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingRight: HORIZONTAL_MARGIN },
        ]}
        renderItem={({ item }) => {
          const targetTs = targetDateFor(item);
          const presave = presaveLink(item);

          return (
            <View style={[{ width: effectiveCardWidth }]}>
              {/* Contenedor simple (sin gradient interior) */}
              <View
                style={[
                  {
                    borderRadius: 12,
                    padding: 12,
                    minHeight: 160,
                    backgroundColor: "rgba(255,255,255,0.04)",
                    borderWidth: 1,
                    borderColor: "rgba(255,255,255,0.03)",
                  },
                ]}
              >
                <CollectionCard
                  collection={item}
                  onPress={() => {
                    console.log("Scheduled release pressed:", item.id);
                    router.push({
                      pathname: "/(tabs)/collection/[collection_id]",
                      params: { collection_id: item.id, is_scheduled: "true" },
                    });
                  }}
                  showYear={false}
                />

                {/* Label de lanzamiento */}
                <AppText style={styles.dateText}>
                  {targetTs ? formatLaunchLabel(targetTs) : ""}
                </AppText>

                {presave ? (
                  <TouchableOpacity
                    style={styles.presaveButton}
                    onPress={() =>
                      onPresavePress
                        ? onPresavePress(item)
                        : window?.open
                        ? window.open(presave)
                        : null
                    }
                    accessibilityRole="button"
                  >
                    <AppText weight="bold" style={styles.presaveText}>
                      Pre-save
                    </AppText>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 14,
    marginVertical: 18,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 2, // Más grueso para más presencia
    borderColor: `${COLORS.secondary}ff`, // Usar 'ff' (opacidad total) o simplemente COLORS.primary
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 18,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
  listContent: {
    paddingVertical: 4,
  },
  badgeRow: {
    position: "absolute",
    zIndex: 2,
    left: 12,
    top: 12,
  },
  badge: {
    backgroundColor: "rgba(255,255,255,0.06)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeText: {
    color: COLORS.textPrimary,
    fontSize: 12,
  },
  collectionCard: {
    width: "100%",
    height: 120,
  },
  dateText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 8,
    // mismo padding horizontal que el interior de la tarjeta (cardInner tiene padding:12)
    paddingHorizontal: 12,
  },
  countdownText: {
    color: COLORS.secondary,
    fontSize: 13,
    marginTop: 6,
    paddingHorizontal: 12,
  },
  presaveButton: {
    marginTop: 10,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  presaveText: {
    color: COLORS.primary,
    fontSize: 13,
  },
});

export default ScheduledReleasesBlock;
