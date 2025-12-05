import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Animated,
  Linking,
} from "react-native";
import AppText from "@/components/AppText";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import { Collection } from "@/types/collection";
import { COLORS } from "@/constants/colors";
import { router, useLocalSearchParams } from "expo-router";
import CollectionList from "@/components/collections/CollectionList";
import { classifyDiscography } from "@/utils/discography";
import { Feather } from "@expo/vector-icons";
import catalogService from "@/services/catalogService";
import metricsService from "@/services/metricsService";

const DISC_TABS = [
  { key: "albums", label: "Álbumes" },
  { key: "singles", label: "Sencillos y EP" },
  { key: "popular", label: "Lanzamientos Populares" },
];

export default function DiscographyScreen() {
  const params = useLocalSearchParams();
  const artist_id = params.artist_id as string;
  const [publishedDiscography, setPublishedDiscography] = useState<
    Collection[]
  >([]);

  useEffect(() => {
    if (params.publishedDiscography) {
      try {
        const arr = JSON.parse(params.publishedDiscography as string);
        setPublishedDiscography(Array.isArray(arr) ? arr : []);
      } catch {
        setPublishedDiscography([]);
      }
    }
  }, [params.publishedDiscography]);

  const latestDiscography: string | undefined =
    publishedDiscography.length > 0 ? publishedDiscography[0].id : undefined;

  const [proxDiscography, setProxDiscography] = useState<Collection[]>([]);
  const [popularDiscography, setPopularDiscography] = useState<Collection[]>(
    []
  );

  React.useEffect(() => {
    let isMounted = true;
    const fetchProxDiscography = async () => {
      try {
        const collections = await catalogService.getCollectionsByArtist(
          artist_id,
          "Programado"
        );
        if (isMounted) setProxDiscography(collections);
      } catch (error) {
        setProxDiscography([]);
      }
    };
    fetchProxDiscography();
    return () => {
      isMounted = false;
    };
  }, [artist_id]);

  useEffect(() => {
    let isMounted = true;
    const fetchPopularDiscography = async () => {
      try {
        const response = await metricsService.getTopCollectionsByArtist(artist_id);

        if (!response || !Array.isArray(response.top_items) || response.top_items.length === 0) {
          setPopularDiscography([]);
          return;
        }

        // Verificar si todas las colecciones tienen count <= 0
        const allCountsZeroOrLess = response.top_items.every((item: any) => item.count <= 0);

        // Si todas tienen count <= 0, usar el orden original
        const collectionIds = allCountsZeroOrLess
          ? response.top_items.map((item: any) => item.item_id)
          : response.top_items
              .filter((item: any) => item.count > 0) // Filtrar solo las que tienen reproducciones
              .map((item: any) => item.item_id);

        if (collectionIds.length === 0) {
          setPopularDiscography([]);
          return;
        }

        // Obtener los detalles de las colecciones
        const collections = await Promise.all(
          collectionIds.map(async (id: string) => {
            try {
              return await catalogService.getCollectionById(id);
            } catch (error) {
              console.warn(`Error fetching collection ${id}:`, error);
              return null;
            }
          })
        );

        // Filtrar solo las colecciones válidas y publicadas
        const validCollections = collections
          .filter(Boolean)
          .filter(
            (collection: any) =>
              collection && collection.state && collection.state.toLowerCase() === "publicado"
          );

        if (isMounted) setPopularDiscography(validCollections);
      } catch (e) {
        if (isMounted) setPopularDiscography([]);
        console.warn("Error fetching popular discography", e);
      }
    };

    if (artist_id) fetchPopularDiscography();

    return () => {
      isMounted = false;
    };
  }, [artist_id]);

  const classified = useMemo(
    () => classifyDiscography(publishedDiscography || [], artist_id),
    [publishedDiscography, artist_id]
  );

  const sections = [
    { key: "albums", title: "Álbumes", items: classified.albums || [] },
    {
      key: "singles",
      title: "Sencillos y EP",
      items: classified.singlesAndEPs || [],
    },
    {
      key: "popular",
      title: "Lanzamientos Populares",
      items: popularDiscography || [],
    },
  ];

  const [activeTab, setActiveTab] = useState<string | null>(null);

  const getActiveCollections = (): Collection[] => {
    switch (activeTab) {
      case "albums":
        return classified.albums || [];
      case "singles":
        return classified.singlesAndEPs || [];
      case "popular":
        return popularDiscography || [];
      default:
        // Si no hay filtro, muestra todas
        const all = [
          ...(classified.albums || []),
          ...(classified.singlesAndEPs || []),
          ...(popularDiscography || []),
        ];
        return all.filter(
          (col, idx, arr) => arr.findIndex((c) => c.id === col.id) === idx
        );
    }
  };

  const selectedSection = DISC_TABS.find((t) => t.key === activeTab);

  const scheduledMap: Record<string, Collection[]> = {
    albums: (proxDiscography || []).filter(
      (c) => (c.type?.toLowerCase?.() ?? "") === "album"
    ),
    singles: (proxDiscography || []).filter((c) => {
      const t = c.type?.toLowerCase?.() ?? "";
      return t === "single" || t === "ep";
    }),
  };

  const handlePresavePress = (c: Collection) => {
    const link =
      (c as any).presave_url ||
      (c as any).presave_link ||
      (c as any).pre_save_url;
    if (link) {
      Linking.openURL(link).catch((e) => {
        console.warn("No se pudo abrir presave link:", e);
      });
    }
  };

  return (
    <View style={[styles.container, {paddingBottom: 60}]}>
      <HeaderAlt title="Lanzamientos" backTo={`/user/${artist_id}`} />

      {/* Chips de filtro debajo del header */}
      <View style={styles.chipsRow}>
        {activeTab === null ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ alignItems: "center", paddingLeft: 16 }}
          >
            {DISC_TABS.map((tab) => (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.chip,
                  activeTab === tab.key && styles.chipActive,
                ]}
                onPress={() => setActiveTab(tab.key)}
              >
                <AppText
                  style={{
                    color:
                      activeTab === tab.key ? "#fff" : COLORS.textSecondary,
                  }}
                >
                  {tab.label}
                </AppText>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : (
          <View style={styles.selectedChipRow}>
            <TouchableOpacity
              style={styles.clearChip}
              onPress={() => setActiveTab(null)}
            >
              <Feather name="x" size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
            <View style={[styles.chip, styles.chipActive, { marginRight: 0 }]}>
              <AppText style={{ color: "#fff" }}>
                {DISC_TABS.find((t) => t.key === activeTab)?.label}
              </AppText>
            </View>
          </View>
        )}
      </View>

      {/* Lista de colecciones */}
      <View style={styles.listContainer}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Lista principal (CollectionList) */}
          {activeTab === null ? (
            <CollectionList
              sections={sections}
              onPressCollection={(collection) =>
                router.push({
                  pathname: "/(tabs)/collection/[collection_id]",
                  params: {
                    collection_id: collection.id,
                    from: `/(tabs)/artist/${artist_id}/discography`,
                  },
                })
              }
              scheduledReleases={scheduledMap}
              onPresavePress={handlePresavePress}
              latestId={latestDiscography}
            />
          ) : (
            <CollectionList
              sections={[
                {
                  key: selectedSection?.key ?? "custom",
                  title: selectedSection?.label ?? "",
                  items: getActiveCollections(),
                },
              ]}
              onPressCollection={(collection) =>
                router.push({
                  pathname: "/(tabs)/collection/[collection_id]",
                  params: {
                    collection_id: collection.id,
                    from: `/(tabs)/artist/${artist_id}/discography`,
                  },
                })
              }
              scheduledReleases={
                selectedSection?.key
                  ? {
                      [selectedSection.key]:
                        scheduledMap[selectedSection.key] ?? [],
                    }
                  : {}
              }
              onPresavePress={handlePresavePress}
              latestId={latestDiscography}
            />
          )}
        </ScrollView>
      </View>
      <View style={{ height: 60 }}></View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  chipsRow: {
    flexDirection: "row",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)",
    backgroundColor: COLORS.background,
    minHeight: 48,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.08)",
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: COLORS.secondary,
  },
  selectedChipRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  clearChip: {
    marginLeft: 16,
    marginRight: 6,
    padding: 6,
    backgroundColor: COLORS.surface,
    borderRadius: 16, // círculo
    justifyContent: "center",
    alignItems: "center",
  },
  listContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
});
