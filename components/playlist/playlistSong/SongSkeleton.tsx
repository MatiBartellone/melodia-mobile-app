import React from "react";
import { View, StyleSheet } from "react-native";
import { Skeleton } from "moti/skeleton";

export default function SongSkeleton() {
  return (
    <View style={styles.container}>
      {[...Array(6)].map((_, i) => (
        <View key={i} style={styles.songItem}>
          {/* Imagen o ícono */}
          <Skeleton
            colorMode="dark"
            radius={10}
            height={50}
            width={50}
            backgroundColor="#1c1c1c"
          />

          {/* Info de la canción */}
          <View style={styles.songInfo}>
            <Skeleton
              colorMode="dark"
              width={160}
              height={14}
              radius={4}
              backgroundColor="#2a2a2a"
            />

            <View style={{ marginTop: 8 }}>
              <Skeleton
                colorMode="dark"
                width={100}
                height={10}
                radius={4}
                backgroundColor="#222"
              />
            </View>
          </View>

          {/* Botón de opciones */}
          <View style={styles.options}>
            <Skeleton
              colorMode="dark"
              width={22}
              height={22}
              radius={4}
              backgroundColor="#2b2b2b"
            />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: "#0B0B0B",
  },
  songItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#111",
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
    height: 70,
  },
  songInfo: {
    marginLeft: 20,
    flex: 1,
    justifyContent: "center",
  },
  options: {
    position: "absolute",
    right: 20,
    top: 25,
  },
});
