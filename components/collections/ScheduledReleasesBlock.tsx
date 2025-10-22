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

  const formatDate = (ts: number) => {
    if (!ts) return "";
    try {
      return new Intl.DateTimeFormat("es-AR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(ts));
    } catch {
      return new Date(ts).toLocaleString();
    }
  };

  const formatCountdown = (ms: number) => {
    if (ms <= 0) return "Lanzado";
    const totalSeconds = Math.floor(ms / 1000);
    const days = Math.floor(totalSeconds / (24 * 3600));
    const hours = Math.floor((totalSeconds % (24 * 3600)) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (days > 0)
      return `En ${days}d ${String(hours).padStart(2, "0")}:${String(
        minutes
      ).padStart(2, "0")}`;
    return `En ${String(hours).padStart(2, "0")}:${String(minutes).padStart(
      2,
      "0"
    )}:${String(seconds).padStart(2, "0")}`;
  };

  useEffect(() => {
    // inicializa
    const compute = () => {
      const now = Date.now();
      const map: Record<string, string> = {};
      sorted.forEach((c) => {
        const target = targetDateFor(c);
        map[c.id] = formatCountdown(target - now);
      });
      setCountdowns(map);
    };

    compute();
    const id = setInterval(compute, 1000);
    return () => clearInterval(id);
  }, [sorted]);

  // Accesibilidad: anuncio cuando un lanzamiento está muy próximo (opcional)
  useEffect(() => {
    // Si alguna colección entró a <1 minuto, anunciar (evita spam: solo la primera vez)
    const imminent = sorted.find((c) => {
      const ms = targetDateFor(c) - Date.now();
      return ms > 0 && ms < 60 * 1000;
    });
    if (imminent) {
      AccessibilityInfo.announceForAccessibility(
        `Próximo lanzamiento: ${imminent.title} en menos de un minuto.`
      );
    }
  }, [sorted]);

  if (!sorted || sorted.length === 0) return null;

  const effectiveCardWidth = Math.min(
    cardWidth,
    SCREEN_WIDTH - HORIZONTAL_MARGIN * 2
  );

  return (
    <LinearGradient
      colors={[
        // COLORS.secondary, // violeta intenso de arranque
        COLORS.secondary, // púrpura medio
        COLORS.accent, // azul profundo intermedio
        COLORS.background, // fondo oscuro para suavizar
      ]}
      start={[0, 0]}
      end={[1, 1]}
      locations={[0, 0.4, 1]}
      style={[styles.container, { paddingHorizontal: HORIZONTAL_MARGIN }]}
    >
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
          const isReleased = targetTs <= Date.now();

          return (
            <View style={[{ width: effectiveCardWidth }]}>
              {/* Contenedor simple (sin gradient interior) */}
              <View
                style={[
                  {
                    borderRadius: 12,
                    padding: 12,
                    minHeight: 160,
                    backgroundColor: "rgba(255,255,255,0.06)", // fondo semitransparente (ajusta si querés más/menos)
                    borderWidth: 1,
                    borderColor: "rgba(108, 105, 113, 0.12)", // borde violeta sutil
                  },
                ]}
              >
                <TouchableOpacity
                  activeOpacity={onPressCard ? 0.8 : 1}
                  onPress={() => onPressCard && onPressCard(item)}
                  accessibilityRole={onPressCard ? "button" : "none"}
                  accessible={!!onPressCard}
                >
                  <CollectionCard
                    collection={item}
                    onPress={onPressCard ? () => onPressCard(item) : undefined}
                    showYear={false} // no mostrar año en programados
                  />
                </TouchableOpacity>

                {/* fecha y countdown con mismo padding horizontal que el contenido de la tarjeta */}
                <AppText style={styles.dateText}>
                  {targetTs ? formatDate(targetTs) : ""}
                </AppText>

                <AppText style={styles.countdownText}>
                  {isReleased
                    ? "Lanzado"
                    : countdowns[item.id] ?? "Calculando..."}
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
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 14,
    marginVertical: 18,
    borderRadius: 12,
    overflow: "hidden",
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
