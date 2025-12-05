import React, { useRef, useState, useMemo } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { LibraryItem } from "../types";
import LibraryItemCard from "./LibraryItemCard";
import LibraryFilters, { FilterType } from "./LibraryFilters";

interface LibraryContentProps {
  items: LibraryItem[];
  isLoading: boolean;
  isFetchingMore: boolean;
  hasMore: boolean;
  onItemPress: (item: LibraryItem) => void;
  onEndReached?: () => void;
  onRefresh?: () => void;
  lastOffsetRef?: React.MutableRefObject<number>;
}

const LibraryContent: React.FC<LibraryContentProps> = ({
  items,
  isLoading,
  isFetchingMore,
  hasMore,
  onItemPress,
  onEndReached,
  onRefresh,
  lastOffsetRef,
}) => {
  const internalOffsetRef = useRef(0);
  const activeOffsetRef = lastOffsetRef || internalOffsetRef;
  const insets = useSafeAreaInsets();
  const [selectedFilter, setSelectedFilter] = useState<FilterType>("all");

  // Filtrar items según el filtro seleccionado
  const filteredItems = useMemo(() => {
    if (selectedFilter === "all") return items;

    return items.filter((item) => {
      if (selectedFilter === "playlist") {
        return item.type === "playlist";
      } else {
        // Filtros de colección: album, ep, single, compilation
        return (
          item.type === "collection" &&
          item.subtitle?.toLowerCase() === selectedFilter
        );
      }
    });
  }, [items, selectedFilter]);

  // Calcular padding bottom para evitar que el player tape el contenido
  const TAB_BAR_HEIGHT = 48;
  const PLAYER_BAR_HEIGHT = 56;
  const PLAYER_BAR_OFFSET = 8;
  const EXTRA_SPACE = 24;
  const bottomPadding = insets.bottom + TAB_BAR_HEIGHT + PLAYER_BAR_OFFSET + PLAYER_BAR_HEIGHT + EXTRA_SPACE;

  const handleEndReached = () => {
    if (!onEndReached) return;
    if (isFetchingMore) return;
    if (hasMore === false) return;
    if (activeOffsetRef.current <= 0) return;

    onEndReached();
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    activeOffsetRef.current = offsetY;
  };

  if (isLoading && items.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }

  if (!isLoading && items.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <AppText style={styles.emptyText}>
          Tu biblioteca está vacía
        </AppText>
        <AppText style={styles.emptySubtext}>
          Agrega playlists y álbumes a tu biblioteca
        </AppText>
      </View>
    );
  }

  return (
    <>
      <LibraryFilters
        items={items}
        selectedFilter={selectedFilter}
        onFilterChange={setSelectedFilter}
        isLoading={isLoading && items.length === 0}
      />
      {filteredItems.length === 0 ? (
        <View style={styles.centerContainer}>
          <AppText style={styles.emptyText}>
            No hay elementos de este tipo
          </AppText>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.gridItem}>
              <LibraryItemCard item={item} onPress={onItemPress} />
            </View>
          )}
          numColumns={3}
          columnWrapperStyle={styles.row}
          contentContainerStyle={[styles.listContent, { paddingBottom: bottomPadding }]}
          showsVerticalScrollIndicator={false}
          onEndReached={onEndReached ? handleEndReached : undefined}
          onEndReachedThreshold={0.5}
          onScroll={onEndReached ? handleScroll : undefined}
          scrollEventThrottle={16}
          refreshing={isLoading}
          onRefresh={onRefresh}
          ListFooterComponent={
            isFetchingMore && hasMore ? (
              <View style={styles.footer}>
                <ActivityIndicator size="small" color={COLORS.textSecondary} />
              </View>
            ) : null
          }
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  emptyText: {
    fontSize: 18,
    color: COLORS.textPrimary,
    textAlign: "center",
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  listContent: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  row: {
    justifyContent: 'flex-start',
    paddingHorizontal: 0,
    gap: 8,
  },
  gridItem: {
    width: '31.5%',
  },
  footer: {
    paddingVertical: 20,
    alignItems: "center",
  },
});

export default LibraryContent;
