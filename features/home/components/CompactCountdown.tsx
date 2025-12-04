import React, { useEffect, useState, useMemo, useRef } from "react";
import { View, Text, StyleSheet } from "react-native";
import { COLORS } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";

interface CompactCountdownProps {
  targetDate: string; // ISO string
  onFinish?: () => void;
}

const CompactCountdown: React.FC<CompactCountdownProps> = ({ targetDate, onFinish }) => {
  const targetMs = useMemo(() => {
    return Date.parse(targetDate) || 0;
  }, [targetDate]);

  const [leftMs, setLeftMs] = useState(() =>
    targetMs ? Math.max(0, targetMs - Date.now()) : 0
  );

  const hasFinishedRef = useRef(false);

  useEffect(() => {
    if (!targetMs) return;
    
    const tick = () => {
      const rem = Math.max(0, targetMs - Date.now());
      setLeftMs(rem);

      if (rem === 0 && !hasFinishedRef.current) {
        hasFinishedRef.current = true;
        onFinish?.();
      }
    };
    
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetMs, onFinish]);

  if (!targetMs || leftMs <= 0) return null;

  const totalSeconds = Math.floor(leftMs / 1000);
  const days = Math.floor(totalSeconds / (24 * 3600));
  const hours = Math.floor((totalSeconds % (24 * 3600)) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  // Mostrar el formato más apropiado según el tiempo restante
  let displayText = "";
  if (days > 0) {
    displayText = `${days}d ${hours}h ${minutes}m`;
  } else if (hours > 0) {
    displayText = `${hours}h ${minutes}m ${seconds}s`;
  } else {
    // Siempre mostrar minutos y segundos
    displayText = `${minutes}m ${seconds}s`;
  }

  return (
    <View style={styles.container}>
      <Feather name="clock" size={10} color={COLORS.textPrimary} />
      <Text style={styles.text}>{displayText}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(147, 51, 234, 0.9)', // Violeta con transparencia
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 3,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  text: {
    color: COLORS.textPrimary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});

export default CompactCountdown;