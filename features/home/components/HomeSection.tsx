import React, { useRef } from "react";
import { View, StyleSheet, FlatList, ActivityIndicator, NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { HomeSection as HomeSectionType, HomeCard as HomeCardType } from "../types";
import HomeCard from "./HomeCard";
import ShortcutCard from "./ShortcutCard";
import NewReleaseCard from "./NewReleaseCard";
import UpcomingReleaseCard from "./UpcomingReleaseCard";
import MadeForYouCard from "./MadeForYouCard";

interface HomeSectionProps {
  section: HomeSectionType;
  onCardPress: (card: HomeCardType) => void;
  onToast?: (message: string) => void;
  onEndReached?: () => void;
  isFetchingMore?: boolean;
  hasMore?: boolean;
  lastOffsetRef?: React.RefObject<number>;
  onCountdownEnd?: () => void;
}

const HomeSection: React.FC<HomeSectionProps> = ({ 
  section, 
  onCardPress,
  onToast,
  onEndReached,
  isFetchingMore,
  hasMore,
  lastOffsetRef,
  onCountdownEnd
}) => {
  const internalOffsetRef = useRef(0);
  const activeOffsetRef = lastOffsetRef || internalOffsetRef;

  const handleEndReached = (info: { distanceFromEnd: number }) => {
    if (!onEndReached) return;
    if (isFetchingMore) return;
    if (hasMore === false) return;
    if (activeOffsetRef.current <= 0) return;
    
    onEndReached();
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    activeOffsetRef.current = offsetX;
  };

  const isShortcutsSection = section.title === "Tus Atajos";

  // Renderizado en grid para shortcuts (2 columnas)
  if (isShortcutsSection) {
    return (
      <View style={styles.container}>
        <View style={styles.gridContainer}>
          <View style={styles.gridColumn}>
            {section.cards.filter((_, index) => index % 2 === 0).map((item, index) => (
              <ShortcutCard
                key={`${section.title}:${item.id || item.collection_id || item.artist_id || 'item'}:${index * 2}`}
                card={item}
                onPress={onCardPress}
              />
            ))}
          </View>
          <View style={styles.gridColumn}>
            {section.cards.filter((_, index) => index % 2 === 1).map((item, index) => (
              <ShortcutCard
                key={`${section.title}:${item.id || item.collection_id || item.artist_id || 'item'}:${index * 2 + 1}`}
                card={item}
                onPress={onCardPress}
              />
            ))}
          </View>
        </View>
      </View>
    );
  }

  // Renderizado horizontal para el resto de secciones
  return (
    <View style={[styles.container, { maxHeight: 240 }]}>
      <AppText weight="bold" style={styles.sectionTitle}>
        {section.title}
      </AppText>
      <FlatList
        horizontal
        data={section.cards}
        keyExtractor={(item, index) => {
          const base = item.id || item.collection_id || item.artist_id || 'item';
          return `${section.title}:${base}:${index}`;
        }}
        renderItem={({ item }) => (
          item.isNewRelease ? (
            <NewReleaseCard card={item} onPress={onCardPress} onToast={onToast} />
          ) : item.isUpcomingRelease ? (
            <UpcomingReleaseCard 
              card={item} 
              onPress={onCardPress} 
              onCountdownEnd={onCountdownEnd}
            />
          ) : item.isMadeForYou ? (
            <MadeForYouCard card={item} onPress={onCardPress} />
          ) : (
            <HomeCard card={item} onPress={onCardPress} />
          )
        )}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingLeft: 16 }}
        style={{ paddingRight: 16, height: 190 }}
        onEndReached={onEndReached ? handleEndReached : undefined}
        onEndReachedThreshold={0.5}
        onScroll={onEndReached ? handleScroll : undefined}
        scrollEventThrottle={16}
        ListFooterComponent={
          isFetchingMore && hasMore !== false ? (
            <View style={styles.footer}>
              <ActivityIndicator size="small" color={COLORS.textSecondary} />
            </View>
          ) : null
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 0,
  },
  sectionTitle: {
    fontSize: 20,
    color: COLORS.textPrimary,
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  scrollContent: {
    paddingHorizontal: 16,
  },
  footer: {
    width: 60,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  gridContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
  },
  gridColumn: {
    flex: 1,
  },
});

export default HomeSection;
