import React from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  ScrollView,
  Keyboard,
} from "react-native";
import { usePlayerManager } from "@/hooks/usePlayerManager";
import { useHasTrack } from "@/hooks/useHasTrack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useSearch,
  ResultsList,
  TopResultCard,
  SearchBar,
} from "@/features/search";
import SimpleToast from "@/components/toasts/SimpleToast";
import { SearchItem } from "@/features/search/types";
import playbackService, { HistoryItem } from "@/services/playbackService";
import SearchTabs from "./SearchTabs";
import { COLORS } from "@/constants/colors";
import { router } from "expo-router";
import { useUser } from "@/context/user-context";
import { ArrowLeft } from "lucide-react-native";
import { Feather } from "@expo/vector-icons";

export default function SearchResultsScreen() {
  const { user } = useUser();
  const {
    query,
    setQuery,
    activeType,
    setActiveType,
    loading,
    setLoading,
    loadingMore,
    hasMore,
    loadMore,
    error,
    results,
    topResult,
  } = useSearch(1000, user.country);
  const insets = useSafeAreaInsets();
  const hasTrack = useHasTrack();
  const PLAYER_BAR_HEIGHT = 64;
  const scrollBottomPadding =
    insets.bottom + (hasTrack ? PLAYER_BAR_HEIGHT + 56 : 48);
  const newPlayer = usePlayerManager();

  const [historyItems, setHistoryItems] = React.useState<SearchItem[]>([]);
  const [loadingHistory, setLoadingHistory] = React.useState(false);
  const isHistoryEnabled = ((user.preferences ?? 1) & 1) !== 0;
  const [toastVisible, setToastVisible] = React.useState(false);

  const handleShowToast = () => {
    Keyboard.dismiss();
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 2500);
  };

  React.useEffect(() => {
    if (!query) {
      if (isHistoryEnabled) {
        loadHistory();
      } else {
        setHistoryItems([]);
      }
    }
  }, [query, isHistoryEnabled]);

  const loadHistory = async () => {
    try {
      setLoadingHistory(true);
      const history = await playbackService.getPlaybackHistory({ limit: 20 });
      // Filter duplicates by song_id
      const uniqueHistory = history.filter((item, index, self) =>
        self.findIndex(i => i.song.song_id === item.song.song_id) === index
      );

      const mappedHistory: SearchItem[] = uniqueHistory.map((item: HistoryItem) => ({
        id: item.song.song_id,
        type: 'song',
        title: item.song.title,
        subtitle: item.song.artists_names?.join(", ") || "Artista desconocido",
        image: item.song.cover_url,
        score: 0,
        artist: item.song.artists_names?.[0],
        collection: item.song.collection_name,
        cover_url: item.song.cover_url,
        duration_ms: item.song.duration_ms,
        metadata: {
          canPlay: true,
          statusLabel: null
        }
      }));
      setHistoryItems(mappedHistory);
    } catch (error) {
      console.error("Error loading history:", error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleResultPress = async (item: any) => {
    const itemType = (item?.type || '').toString().toLowerCase();
    const rawState = (item?.state || '').toString().toLowerCase();
    switch (itemType) {
      case "listener":
      case "artist":
        console.debug(`Clicked on ${item.type} with ID ${item.id}`);
        router.push(`/(tabs-alt)/user/${item.id}`);
        break;
      case "song":
        const isScheduledSong = rawState === "programado";
        const isAnticipated = item.metadata?.anticipated || item.anticipated;
        const canPlaySong = !isScheduledSong || isAnticipated;

        if (!canPlaySong) {
          console.debug(`Song ${item.title} is scheduled but not anticipated, cannot play`);
          return;
        }

        console.debug(`Playing song: ${item.title}`);
        try {
          if (newPlayer.isReady) {
            console.log("SearchResults: Using new system to play song");
            await newPlayer.playSongById(item.id, "buscador");
          } else {
            console.warn("SearchResults: PlayerManager not ready");
          }
        } catch (err) {
          console.warn("Play song failed", err);
        }
        break;
      case "playlist":
        console.debug(`Opening playlist: ${item.title}`);
        router.push(`/(tabs-alt)/playlist/${item.id}`);
        break;
      case "album":
      case "catalog":
      case "collection":
      default:
        const itemMetadata = item.metadata || {};
        const isScheduledFromMetadata = itemMetadata.isScheduled === true;
        const isScheduledFromState = (rawState === "programado");
        const isScheduled = (isScheduledFromMetadata || isScheduledFromState) ? "true" : "false";
        console.debug(`Opening collection/album: ${item.title || item.name || item.id}, scheduled: ${isScheduled}`);
        router.push({
          pathname: "/(tabs)/collection/[collection_id]",
          params: {
            collection_id: item.id,
            is_scheduled: isScheduled,
            from: "/(tabs)/search",
          },
        });
    }
  };

  const rest = React.useMemo(
    () =>
      topResult
        ? (results || []).filter((r: any) => r.id !== topResult.id)
        : results || [],
    [results, topResult]
  );

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.searchBarContainer}>
          <SearchBar
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              setLoading(true);
            }}
            autoFocus
          />
        </View>
      </View>

      {query?.trim() ? (
        <View style={styles.tabsContainer}>
          <SearchTabs active={activeType} onChange={setActiveType} />
        </View>
      ) : null}

      <View style={styles.content}>
        {!query ? (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              padding: 16,
              paddingBottom: scrollBottomPadding,
            }}
            showsVerticalScrollIndicator={false}
          >
            <Text
              style={{
                color: COLORS.textPrimary,
                fontWeight: "700",
                fontSize: 18,
                marginBottom: 16,
              }}
            >
              Escuchado recientemente
            </Text>
            {!isHistoryEnabled ? (
              <View style={{ padding: 20, alignItems: "center", marginTop: 40 }}>
                <Feather name="clock" size={48} color={COLORS.textSecondary} style={{ marginBottom: 16 }} />
                <Text style={{ color: COLORS.textSecondary, textAlign: "center", fontSize: 16 }}>
                  El historial está desactivado
                </Text>
                <Text style={{ color: COLORS.textSecondary, textAlign: "center", fontSize: 14, marginTop: 8, opacity: 0.7 }}>
                  Actívalo en configuración para ver tus canciones recientes aquí.
                </Text>
              </View>
            ) : loadingHistory ? (
              <Text style={styles.loadingText}>Cargando...</Text>
            ) : (
              <ResultsList
                items={historyItems}
                onPress={handleResultPress}
                onAdd={async (item) => {
                  try {
                    if (newPlayer.isReady) {
                      await newPlayer.addToQueue(item.id, "historial_busqueda");
                      console.log("Enqueued from history", item.id);
                    }
                  } catch (e) {
                    console.warn("enqueue failed", e);
                  }
                }}
                onShowToast={handleShowToast}
              />
            )}
          </ScrollView>
        ) : (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              padding: 16,
              paddingBottom: scrollBottomPadding,
            }}
            showsVerticalScrollIndicator={false}
          >
            {error ? <Text style={{ color: "red" }}>{error}</Text> : null}
            {loading ? (
              <Text style={styles.loadingText}>Cargando...</Text>
            ) : null}
            {topResult ? (
              <TopResultCard item={topResult} onPress={handleResultPress} />
            ) : null}
            {!loading && (!topResult || (topResult && rest.length > 0)) ? (
              <ResultsList
                items={rest}
                onPress={handleResultPress}
                onAdd={async (item) => {
                  try {
                    if (newPlayer.isReady) {
                      await newPlayer.addToQueue(item.id, "buscador");
                      console.log("Enqueued", item.id);
                    } else {
                      console.warn(
                        "SearchResults: PlayerManager not ready for enqueue"
                      );
                    }
                  } catch (e) {
                    console.warn("enqueue failed", e);
                  }
                }}
                onShowToast={handleShowToast}
              />
            ) : null}
            {hasMore ? (
              <TouchableOpacity
                onPress={() => {
                  loadMore();
                }}
                style={{ paddingVertical: 18, alignItems: "flex-start" }}
              >
                {loadingMore ? (
                  <Text style={{ color: "#C9A3FF" }}>Cargando...</Text>
                ) : (
                  <Text style={{ color: "#C9A3FF", fontSize: 14 }}>
                    {`Ver más resultados para "${query}"`}
                  </Text>
                )}
              </TouchableOpacity>
            ) : null}
          </ScrollView>
        )}
      </View>
      <SimpleToast
        visible={toastVisible}
        message="Se agregó a la cola de reproducción"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    borderBottomWidth: 0.3,
    borderBottomColor: "#222",
    backgroundColor: "#1F1F1F",
  },
  backButton: {
    marginRight: 8,
    padding: 4,
  },
  searchBarContainer: {
    flex: 1,
  },
  tabsContainer: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 0.3,
    borderBottomColor: "#222",
    backgroundColor: "#1F1F1F",
  },
  content: {
    flex: 1
  },
  loadingText: {
    color: COLORS.textSecondary,
    marginTop: 10,
    textAlign: "center",
    fontSize: 14,
  },
});
