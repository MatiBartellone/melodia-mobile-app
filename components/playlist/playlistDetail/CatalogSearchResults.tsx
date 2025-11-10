import React from "react";
import { View, ScrollView, TouchableOpacity, Image, ActivityIndicator, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import { SearchItem } from "@/features/search";
import { MusicalNoteIcon } from "@/utils/icons";
import { isSongBlocked } from "@/utils/songValidation";
import { useUser } from "@/context/user-context";

const formatDuration = (ms: number | undefined) => {
  if (!ms) return "";
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
};


interface CatalogSearchResultsProps {
  results: SearchItem[];
  onPressItem: (item: SearchItem) => void;
  loading?: boolean;
  error?: string | null;
}

export default function CatalogSearchResults({
  results,
  onPressItem,
  loading,
  error,
}: CatalogSearchResultsProps) {
  const { user } = useUser();
  
  if (loading) return <ActivityIndicator color="#fff" style={{ marginTop: 12 }} />;
  if (error) return <AppText style={{ color: "red", marginTop: 12 }}>{error}</AppText>;
  if (!results.length) return <AppText style={{ color: "#aaa", marginTop: 12 }}>No se encontraron resultados</AppText>;

  return (
    <ScrollView style={{ marginTop: 12 }}>
      {results.map((item) => {
        // Check if song is blocked for this user
        const isBlocked = item.type === 'song' 
          ? isSongBlocked({
              id: item.id,
              state: item.metadata?.state,
              regions: item.metadata?.regions || null,
              anticipated: item.metadata?.anticipated
            } as any, user.country)
          : false;

        return (
          <TouchableOpacity
            key={item.id}
            style={[styles.itemContainer, isBlocked && styles.itemContainerBlocked]}
            onPress={() => !isBlocked && onPressItem(item)}
            disabled={isBlocked}
          >
            {item.cover_url ? (
              <Image
                source={{ uri: item.cover_url }}
                style={[styles.itemImage, isBlocked && styles.itemImageBlocked]}
              />
            ) : (
              <View style={[styles.placeholderIcon, isBlocked && styles.placeholderIconBlocked]}>
                <MusicalNoteIcon size={50} color={isBlocked ? "#555" : "#fff"} />
              </View>
            )}

            <View style={{ flex: 1, marginLeft: 12 }}>
              <AppText style={[styles.itemTitle, isBlocked && styles.itemTextBlocked]}>
                {item.title}
              </AppText>
              <AppText style={[styles.itemSubtitle, isBlocked && styles.itemTextBlocked]}>
                {item.type ? item.type.charAt(0).toUpperCase() + item.type.slice(1) : ""}
                {item.artist ? ` • ${item.artist}` : ""}
                {item.duration_ms ? ` • ${formatDuration(item.duration_ms)}` : ""}
              </AppText>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  itemContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#333",
  },
  itemImage: {
    width: 50,
    height: 50,
    borderRadius: 4,
    marginRight: 12,
  },
  itemTitle: {
    color: "#fff",
    fontWeight: "600",
  },
  itemSubtitle: {
    color: "#aaa",
    fontSize: 12,
  },
  
  // Blocked styles
  itemContainerBlocked: {
    opacity: 0.5,
  },
  itemImageBlocked: {
    opacity: 0.5,
  },
  placeholderIcon: {
    width: 50,
    height: 50,
    borderRadius: 4,
    marginRight: 12,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  placeholderIconBlocked: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  itemTextBlocked: {
    color: "#555",
  },
});
