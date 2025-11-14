import React, { useState } from "react";
import { View, StyleSheet, ActivityIndicator } from "react-native";
import { COLORS } from "@/constants/colors";
import HomeContent from "./components/HomeContent";
import { useRecentHistory } from "./hooks/useRecentHistory";
import { useNewReleases } from "./hooks/useNewReleases";
import useShortcutsSection from "./hooks/useShortcutsSection";
import { HomeCard } from "./types";
import AppText from "@/components/AppText";
import { useFocusEffect, router } from "expo-router";
import SimpleToast from "@/components/toasts/SimpleToast";

const HomePage: React.FC = () => {
  const [toastMessage, setToastMessage] = useState("");
  const [showToast, setShowToast] = useState(false);

  React.useEffect(() => {
    if (!showToast) return;
    const t = setTimeout(() => setShowToast(false), 1400);
    return () => clearTimeout(t);
  }, [showToast]);

  const handleToast = (message: string) => {
    setToastMessage(message);
    setShowToast(true);
  };

  const {
    section: recentSection,
    isLoading: recentLoading,
    isFetchingMore: recentFetchingMore,
    hasMore: recentHasMore,
    loadMore: recentLoadMore,
    refresh: recentRefresh,
    lastOffsetRef: recentOffsetRef,
  } = useRecentHistory();

  const {
    section: newReleasesSection,
    isLoading: newReleasesLoading,
    isFetchingMore: newReleasesFetchingMore,
    hasMore: newReleasesHasMore,
    loadMore: newReleasesLoadMore,
    refresh: newReleasesRefresh,
    lastOffsetRef: newReleasesOffsetRef,
  } = useNewReleases();

  const { section: shortcutsSection, loading: shortcutsLoading, refresh: shortcutsRefresh } = useShortcutsSection();

  const handleCardPress = (card: HomeCard) => {
    if (card.collection_id) {
      const idLength = card.collection_id.length;
      
      if (idLength === 24) {
        console.log(`Navigating to collection: ${card.collection_id}`);
        router.push({
          pathname: "/(tabs)/collection/[collection_id]",
          params: {
            collection_id: card.collection_id,
            from: "/(tabs)",
          },
        });
      } else if (idLength === 36) {
        console.log(`Navigating to playlist: ${card.collection_id}`);
        router.push(`/(tabs-alt)/playlist/${card.collection_id}`);
      } else {
        console.debug(`Unknown collection_id length (${idLength}):`, card.collection_id);
      }
    } else if (card.artist_id) {
      console.log(`Navigating to artist: ${card.artist_id}`);
      router.push(`/(tabs-alt)/user/${card.artist_id}`);
    } else {
      console.debug("Card has no collection_id or artist_id for routing:", card);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      recentRefresh();
      newReleasesRefresh();
      shortcutsRefresh();
    }, [ recentRefresh, newReleasesRefresh, shortcutsRefresh])
  );

  const isInitialLoading =
    (recentLoading && !recentSection) ||
    (newReleasesLoading && !newReleasesSection) ||
    (shortcutsLoading && !shortcutsSection);
  
  if (isInitialLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }

  const composedSections = [
    ...(shortcutsSection ? [shortcutsSection] : []),
    ...(newReleasesSection ? [newReleasesSection] : []),
    ...(recentSection ? [recentSection] : []),
  ];

  const paginatedSections: Record<string, any> = {};
  
  if (recentSection) {
    paginatedSections[recentSection.title] = {
      onEndReached: recentLoadMore,
      isFetchingMore: recentFetchingMore,
      hasMore: recentHasMore,
      lastOffsetRef: recentOffsetRef,
    };
  }
  
  if (newReleasesSection) {
    paginatedSections[newReleasesSection.title] = {
      onEndReached: newReleasesLoadMore,
      isFetchingMore: newReleasesFetchingMore,
      hasMore: newReleasesHasMore,
      lastOffsetRef: newReleasesOffsetRef,
    };
  }

  return (
    <View style={styles.container}>
      <HomeContent
        sections={composedSections}
        onCardPress={handleCardPress}
        onToast={handleToast}
        paginatedSections={paginatedSections}
      />
      <SimpleToast message={toastMessage} visible={showToast} bottom={150} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.background,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 16,
  },
});

export default HomePage;
