import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Image, StyleSheet, Dimensions } from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";

interface CountdownScheduledProps {
  coverUrl?: string | null;
  targetTimestamp: number | string; // ms or ISO string
  onComplete?: () => void;
  widthPercent?: number; // 0..1, default 0.9
}

export default function CountdownScheduled({
  coverUrl,
  targetTimestamp,
  onComplete,
  widthPercent = 0.1,
}: CountdownScheduledProps) {
  const targetMs = useMemo(() => {
    if (!targetTimestamp) return 0;
    return typeof targetTimestamp === "number"
      ? targetTimestamp
      : Date.parse(String(targetTimestamp)) || 0;
  }, [targetTimestamp]);

  const [leftMs, setLeftMs] = useState(() =>
    targetMs ? Math.max(0, targetMs - Date.now()) : 0
  );

  const completedRef = useRef(false);

  useEffect(() => {
    if (!targetMs) return;
    const tick = () => {
      const rem = Math.max(0, targetMs - Date.now());
      setLeftMs(rem);
      if (rem === 0 && !completedRef.current) {
        completedRef.current = true;
        onComplete && onComplete();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetMs, onComplete]);

  if (!targetMs) return null;

  const totalSeconds = Math.floor(leftMs / 1000);
  const days = Math.floor(totalSeconds / (24 * 3600));
  const hours = Math.floor((totalSeconds % (24 * 3600)) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const backgroundColor = "#2d2d2dc2";

  const formatNum = (n: number) => String(n).padStart(2, "0");

  return (
    <View style={[styles.outer, {  }]}>
      <View style={[styles.container, { backgroundColor }]}>
        <Image
          source={coverUrl ? { uri: coverUrl } : undefined}
          style={styles.cover}
        />

        <View style={styles.countWrapper}>
          <View style={styles.row}>
            <View style={styles.block}>
              <AppText weight="bold" style={styles.number}>
                {String(days)}
              </AppText>
              <AppText style={styles.label}>Días</AppText>
            </View>

            <AppText style={styles.sep}>|</AppText>

            <View style={styles.block}>
              <AppText weight="bold" style={styles.number}>
                {formatNum(hours)}
              </AppText>
              <AppText style={styles.label}>Horas</AppText>
            </View>

            <AppText style={styles.sep}>|</AppText>

            <View style={styles.block}>
              <AppText weight="bold" style={styles.number}>
                {formatNum(minutes)}
              </AppText>
              <AppText style={styles.label}>Minutos</AppText>
            </View>

            <AppText style={styles.sep}>|</AppText>

            <View style={styles.block}>
              <AppText weight="bold" style={styles.number}>
                {formatNum(seconds)}
              </AppText>
              <AppText style={styles.label}>Segundos</AppText>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const COVER_SIZE = 60;

const styles = StyleSheet.create({
  outer: {
    alignItems: "center",
    marginVertical: 12,
  },
  container: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    padding: 12,
  },
  cover: {
    width: COVER_SIZE,
    height: COVER_SIZE,
    borderRadius: 8,
    backgroundColor: "#222",
    marginRight: 12,
  },
  countWrapper: {
    flex: 1,
    justifyContent: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  block: {
    alignItems: "center",
    minWidth: 56,
  },
  number: {
    fontSize: 26,
    color: COLORS.textPrimary,
  },
  label: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  sep: {
    marginHorizontal: 0,
    color: COLORS.textSecondary,
    fontSize: 18,
  },
});