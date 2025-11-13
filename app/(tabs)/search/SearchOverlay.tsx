import React from "react";
import {
  View,
  Modal,
  StyleSheet,
  TouchableOpacity,
  Text,
  ScrollView,
} from "react-native";
import { usePlayerManager } from "@/hooks/usePlayerManager";
import PlayerBar from "@/components/player/ui/PlayerBar";
import { useHasTrack } from "@/hooks/useHasTrack";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StatusBar } from "expo-status-bar";
import {
  useSearch,
  ResultsList,
  TopResultCard,
  SearchBar,
} from "@/features/search";
import SearchTabs from "./SearchTabs";
import { COLORS } from "@/constants/colors";
import { router } from "expo-router";
import { useUser } from "@/context/user-context";

export default function SearchOverlay({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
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
    insets.bottom + (hasTrack ? PLAYER_BAR_HEIGHT + 16 : 16);
  const newPlayer = usePlayerManager();

  const handleResultPress = async (item: any) => {
    // Normalizamos type y state para evitar errores de propiedades indefinidas
    const itemType = (item?.type || '').toString().toLowerCase();
    const rawState = (item?.state || '').toString().toLowerCase();
    switch (itemType) {
      case "listener":
      case "artist":
        console.debug(`Clicked on ${item.type} with ID ${item.id}`);
        router.push(`/(tabs-alt)/user/${item.id}`);
        break;
      case "song":
        // Verificar si la canción está programada pero no anticipada (no debe reproducirse)
        const isScheduledSong = rawState === "programado";
        const isAnticipated = item.metadata?.anticipated || item.anticipated;
        const canPlaySong = !isScheduledSong || isAnticipated;
        
        if (!canPlaySong) {
          console.debug(`Song ${item.title} is scheduled but not anticipated, cannot play`);
          return; // No hacer nada si no se puede reproducir
        }
        
        console.debug(`Playing song: ${item.title}`);
        try {
          if (newPlayer.isReady) {
            console.log("SearchOverlay: Using new system to play song");
            await newPlayer.playSongById(item.id, "buscador");
          } else {
            console.warn("SearchOverlay: PlayerManager not ready");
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
        // Tratamos álbum/colección/catálogo igual: abrimos la pantalla de colección.
        // Verificamos si está programado usando metadatos primero, luego el estado raw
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
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
          <StatusBar style="light" translucent backgroundColor="#353535" />
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <SearchBar
                value={query}
                onChangeText={(text) => {
                  setQuery(text);
                  setLoading(true);
                }}
                autoFocus
              />
            </View>
            <TouchableOpacity
              onPress={() => {
                setQuery("");
                onClose();
              }}
              style={{ marginHorizontal: 10, justifyContent: "center" }}
            >
              <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>
                Cancelar
              </Text>
            </TouchableOpacity>
          </View>

          {query?.trim() ? (
            <View style={styles.header}>
              <SearchTabs active={activeType} onChange={setActiveType} />
            </View>
          ) : null}

          <View style={styles.content}>
            {!query ? (
              <View style={{ padding: 16 }}>
                <Text
                  style={{
                    color: COLORS.textPrimary,
                    fontWeight: "700",
                    fontSize: 18,
                  }}
                >
                  Búsquedas recientes
                </Text>
              </View>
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
                            "SearchOverlay: PlayerManager not ready for enqueue"
                          );
                        }
                      } catch (e) {
                        console.warn("enqueue failed", e);
                      }
                    }}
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
          {/* Ensure player controls are visible while the modal is open (only if a track exists) */}
          {hasTrack ? <PlayerBar /> : null}
        </SafeAreaView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B0B0B" },
  header: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 0.3,
    borderBottomColor: "#222",
    backgroundColor: "#1F1F1F",
  },
  headerRow: {
    paddingHorizontal: 12,
    paddingTop: 10,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 0.3,
    borderBottomColor: "#222",
    backgroundColor: "#1F1F1F",
  },
  content: { flex: 1 },
  loadingText: {
    color: COLORS.textSecondary,
    marginTop: 10,
    textAlign: "center",
    fontSize: 14,
  },
});
