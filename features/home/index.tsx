import React, { useState } from "react";
import { View, StyleSheet, ActivityIndicator, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS } from "@/constants/colors";
import HomeContent from "./components/HomeContent";
import { useRecentHistory } from "./hooks/useRecentHistory";
import { useNewReleases } from "./hooks/useNewReleases";
import { useUpcomingReleases } from "./hooks/useUpcomingReleases";
import useShortcutsSection from "./hooks/useShortcutsSection";
import { useMadeForYou } from "./hooks/useMadeForYou";
import { HomeCard } from "./types";;
import { useFocusEffect, router } from "expo-router";
import SimpleToast from "@/components/toasts/SimpleToast";
import { getCurrentUserId } from "@/utils/currentUser";
import FriendsActivityFeed from "@/components/home/FriendsActivityFeed";
import CoverAICard from "@/components/home/CoverAICard";

const HomePage: React.FC = () => {
  const [toastMessage, setToastMessage] = useState("");
  const [showToast, setShowToast] = useState(false);
  const insets = useSafeAreaInsets();

  // Obtener el ID del usuario actual
  const currentUserId = getCurrentUserId();

  // Calcular padding bottom para la barra de navegación y el reproductor
  const TAB_BAR_HEIGHT = 48;
  const PLAYER_BAR_HEIGHT = 56;
  const PLAYER_BAR_OFFSET = 8;
  const EXTRA_SPACE = 24;

  const bottomPadding = insets.bottom + TAB_BAR_HEIGHT + PLAYER_BAR_OFFSET + PLAYER_BAR_HEIGHT + EXTRA_SPACE;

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

  const {
    section: upcomingReleasesSection,
    isLoading: upcomingReleasesLoading,
    isFetchingMore: upcomingReleasesFetchingMore,
    hasMore: upcomingReleasesHasMore,
    loadMore: upcomingReleasesLoadMore,
    refresh: upcomingReleasesRefresh,
    lastOffsetRef: upcomingReleasesOffsetRef,
  } = useUpcomingReleases();

  const { section: shortcutsSection, loading: shortcutsLoading, refresh: shortcutsRefresh } = useShortcutsSection();

  const { section: madeForYouSection, isLoading: madeForYouLoading, refresh: madeForYouRefresh } = useMadeForYou();

  const handleCardPress = (card: HomeCard) => {
  console.log("Card pressed:", card);
  // Manejar Made For You
  if (card.isMadeForYou && card.songsIds) {
    // Navegar a una pantalla de reproducción o playlist temporal
    // Por ahora, podemos navegar a la vista de playlist si existe un collection_id
    if (card.collection_id) {
      router.push({
        pathname: "/(tabs-alt)/playlist/[playlistId]",
        params: {
          playlistId: card.collection_id,
          madeForYouSubtitle: card.subtitle || '', // Pasar el subtítulo
        },
      });
    }
    return;
  }
    
    // Lógica para navegar entre tarjetas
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

  const refreshAllSections = React.useRef<{
    recentRefresh?: () => void;
    newReleasesRefresh?: () => void;
    upcomingReleasesRefresh?: () => void;
    shortcutsRefresh?: () => void;
    madeForYouRefresh?: () => void;
  }>({});

  const hasInitiallyLoaded = React.useRef(false);

  // Update refs
  refreshAllSections.current.recentRefresh = recentRefresh;
  refreshAllSections.current.newReleasesRefresh = newReleasesRefresh;
  refreshAllSections.current.upcomingReleasesRefresh = upcomingReleasesRefresh;
  refreshAllSections.current.shortcutsRefresh = shortcutsRefresh;
  refreshAllSections.current.madeForYouRefresh = madeForYouRefresh;

  useFocusEffect(
    React.useCallback(() => {
      // Always refresh shortcuts on focus, but cache other sections
      if (hasInitiallyLoaded.current) {
        // Solo refrescamos atajos en cada focus, las otras secciones se mantienen en cache
        refreshAllSections.current.shortcutsRefresh?.();
      } else {
        hasInitiallyLoaded.current = true;
      }
    }, []) // No dependencies - stable callback
  );

  // Ya no mostramos spinner general, las secciones manejan sus propios esqueletos

  const composedSections = [
    ...(shortcutsSection ? [shortcutsSection] : []),
    ...(newReleasesSection ? [newReleasesSection] : []),
    ...(madeForYouSection ? [madeForYouSection] : []),
    ...(upcomingReleasesSection ? [upcomingReleasesSection] : []),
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
  
  if (upcomingReleasesSection) {
    paginatedSections[upcomingReleasesSection.title] = {
      onEndReached: upcomingReleasesLoadMore,
      isFetchingMore: upcomingReleasesFetchingMore,
      hasMore: upcomingReleasesHasMore,
      lastOffsetRef: upcomingReleasesOffsetRef,
    };
  }

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={{ paddingBottom: bottomPadding }}
      showsVerticalScrollIndicator={false}
    >
      {/* Cover AI Card - Always at the top */}
      <CoverAICard />
      
      <HomeContent
        sections={composedSections}
        onCardPress={handleCardPress}
        onToast={handleToast}
        paginatedSections={paginatedSections}
        onCountdownEnd={() => {
          console.log("Countdown ended, refreshing sections...");
          refreshAllSections.current.upcomingReleasesRefresh?.();
          refreshAllSections.current.newReleasesRefresh?.();
        }}
      />
      
      {/* Agregar FriendsActivityFeed como último componente si hay usuario */}
      {currentUserId && (
        <FriendsActivityFeed userId={currentUserId} />
      )}
      
      <SimpleToast message={toastMessage} visible={showToast} bottom={150} />
    </ScrollView>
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
