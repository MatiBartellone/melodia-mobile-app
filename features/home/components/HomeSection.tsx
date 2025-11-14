import React, { useRef } from "react";
import { View, StyleSheet, FlatList, ActivityIndicator, NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { HomeSection as HomeSectionType, HomeCard as HomeCardType } from "../types";
import HomeCard from "./HomeCard";
import NewReleaseCard from "./NewReleaseCard";
import UpcomingReleaseCard from "./UpcomingReleaseCard";

interface HomeSectionProps {
  section: HomeSectionType;
  onCardPress: (card: HomeCardType) => void;
  onToast?: (message: string) => void;
  onEndReached?: () => void;
  isFetchingMore?: boolean;
  hasMore?: boolean;
  lastOffsetRef?: React.RefObject<number>;
}

const HomeSection: React.FC<HomeSectionProps> = ({ 
  section, 
  onCardPress,
  onToast,
  onEndReached,
  isFetchingMore,
  hasMore,
  lastOffsetRef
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

  return (
    <View style={styles.container}>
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
            <UpcomingReleaseCard card={item} onPress={onCardPress} />
          ) : (
            <HomeCard card={item} onPress={onCardPress} />
          )
        )}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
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
    marginBottom: 24,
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
});

export default HomeSection;
