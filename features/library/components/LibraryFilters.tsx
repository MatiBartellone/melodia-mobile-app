import React, { useMemo } from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { LibraryItem } from "../types";
import { Skeleton } from "moti/skeleton";

export type FilterType = "all" | "playlist" | "album" | "ep" | "single" | "compilation";

interface LibraryFiltersProps {
  items: LibraryItem[];
  selectedFilter: FilterType;
  onFilterChange: (filter: FilterType) => void;
  isLoading?: boolean;
}

const LibraryFilters: React.FC<LibraryFiltersProps> = ({
  items,
  selectedFilter,
  onFilterChange,
  isLoading = false,
}) => {
  // Calcular qué filtros mostrar basados en los items disponibles
  const availableFilters = useMemo(() => {
    const filters: Set<FilterType> = new Set(["all"]);
    
    items.forEach((item) => {
      if (item.type === "playlist") {
        filters.add("playlist");
      } else if (item.type === "collection" && item.subtitle) {
        const type = item.subtitle.toLowerCase();
        if (type === "album") filters.add("album");
        else if (type === "ep") filters.add("ep");
        else if (type === "single") filters.add("single");
        else if (type === "compilation") filters.add("compilation");
      }
    });

    // Solo mostrar filtros si hay más de un tipo
    const uniqueTypes = Array.from(filters).filter(f => f !== "all");
    if (uniqueTypes.length <= 1) {
      return [];
    }

    return Array.from(filters);
  }, [items]);

  // Mostrar skeleton mientras carga
  if (isLoading) {
    return (
      <View style={styles.container}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {[1, 2, 3, 4].map((i) => (
            <View key={i} style={styles.skeletonButton}>
              <Skeleton
                colorMode="dark"
                height={32}
                width={80 + i * 10}
                radius={20}
                backgroundColor="rgba(255,255,255,0.08)"
              />
            </View>
          ))}
        </ScrollView>
      </View>
    );
  }

  // No mostrar filtros si solo hay un tipo o menos
  if (availableFilters.length === 0) {
    return null;
  }

  const getFilterLabel = (filter: FilterType): string => {
    switch (filter) {
      case "all":
        return "Todos";
      case "playlist":
        return "Playlists";
      case "album":
        return "Álbumes";
      case "ep":
        return "EPs";
      case "single":
        return "Singles";
      case "compilation":
        return "Compilaciones";
      default:
        return filter;
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {availableFilters.map((filter) => (
          <TouchableOpacity
            key={filter}
            style={[
              styles.filterButton,
              selectedFilter === filter && styles.filterButtonActive,
            ]}
            onPress={() => onFilterChange(filter)}
            activeOpacity={0.7}
          >
            <AppText
              weight={selectedFilter === filter ? "medium" : "book"}
              style={[
                styles.filterText,
                selectedFilter === filter && styles.filterTextActive,
              ]}
            >
              {getFilterLabel(filter)}
            </AppText>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 0,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    marginRight: 8,
  },
  filterButtonActive: {
    backgroundColor: COLORS.secondary,
  },
  filterText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  filterTextActive: {
    color: COLORS.textPrimary,
  },
  skeletonButton: {
    marginRight: 8,
  },
});

export default LibraryFilters;
