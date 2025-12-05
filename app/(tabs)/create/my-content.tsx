import React, { useEffect, useState } from "react";
import { View, TouchableOpacity, StyleSheet, Image, FlatList, ActivityIndicator, Dimensions } from "react-native";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import { useUser } from "@/context/user-context";
import catalogService from "@/services/catalogService";
import { useRouter } from "expo-router";
import { MotiView } from "moti";
import { Skeleton } from "moti/skeleton";
import { LinearGradient } from "expo-linear-gradient";

const STATES = [
  { key: "all", label: "Todos" },
  { key: "Publicado", label: "Publicado" },
  { key: "Programado", label: "Programado" },
  { key: "Borrador", label: "Borrador" },
];

export default function MyContent() {
  const { user } = useUser();
  const router = useRouter();
  const [filter, setFilter] = useState("all");
  const [collections, setCollections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    let active = true;
    (async () => {
      if (!user?.id) return;
      setLoading(true);
      try {
        const res = await catalogService.listCollectionsByArtist(user.id);
        const items = res && res.items ? res.items : Array.isArray(res) ? res : [];
        if (!active) return;
        setCollections(items);
        // fetch song counts for each collection (simple approach)
        try {
          const countsMap: Record<string, number> = {};
          await Promise.all(
            items.map(async (c: any) => {
              try {
                const songsRes = await catalogService.listCollectionSongs(c.id);
                let n = 0;
                if (songsRes) {
                  if (Array.isArray(songsRes.items)) n = songsRes.items.length;
                  else if (Array.isArray(songsRes)) n = songsRes.length;
                  else if (songsRes.total) n = Number(songsRes.total) || 0;
                }
                countsMap[c.id] = n;
              } catch (e) {
                countsMap[c.id] = 0;
              }
            })
          );
          if (active) setCounts(countsMap);
        } catch (e) {
          /* ignore counts error */
        }
      } catch (err) {
        console.error("Error loading collections", err);
        if (active) setCollections([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false };
  }, [user?.id]);

  const filtered = collections.filter(c => {
    if (filter === "all") return true;
    const s = (c.state || "").toString().toLowerCase();
    return s.includes(filter.toString().toLowerCase());
  });

  const onOpenCollection = async (item: any) => {
    router.push({ pathname: `/create/my-content/${encodeURIComponent(item.id)}` } as any);
  };

  function renderCollection({ item, index }: { item: any, index: number }) {
    const count = counts[item.id] ?? 0;
    const isDraft = item.state && item.state.toLowerCase().includes('bor');
    
    return (
      <MotiView
        from={{ opacity: 0, translateY: 20 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: 'timing', duration: 400, delay: index * 50 }}
      >
        <TouchableOpacity 
          style={styles.collectionCard} 
          onPress={() => onOpenCollection(item)} 
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={["rgba(255,255,255,0.03)", "rgba(255,255,255,0.01)"]}
            style={StyleSheet.absoluteFill}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />
          
          <View style={styles.cardContent}>
            {item.cover ? (
              <Image source={{ uri: item.cover }} style={styles.coverLarge} />
            ) : (
              <View style={[styles.coverLarge, styles.coverPlaceholder]}>
                <Feather name="image" size={28} color="#555" />
              </View>
            )}
            
            <View style={styles.collectionInfo}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <AppText weight="bold" style={styles.colTitle} numberOfLines={1}>{item.title}</AppText>
                {isDraft && (
                  <View style={styles.draftBadge}>
                    <AppText style={{ color: '#aaa', fontSize: 10, fontWeight: 'bold' }}>BORRADOR</AppText>
                  </View>
                )}
              </View>
              
              <AppText style={styles.colMeta} numberOfLines={1}>
                {(item.artists_names || item.artists || []).join(", ")}
              </AppText>
              
              <View style={styles.metaRow}>
                <View style={[styles.statePill, !isDraft && styles.statePillPublished]}>
                  <View style={[styles.stateDot, !isDraft && { backgroundColor: '#1DB954' }]} />
                  <AppText style={[styles.stateText, !isDraft && { color: '#fff' }]}>
                    {item.state ?? 'Desconocido'}
                  </AppText>
                </View>
                
                {item.genres && item.genres.length > 0 && (
                  <View style={styles.genrePill}>
                    <AppText style={styles.genreText} numberOfLines={1}>
                      {item.genres[0]}
                      {item.genres.length > 1 ? ` +${item.genres.length - 1}` : ''}
                    </AppText>
                  </View>
                )}

                <View style={styles.countPill}>
                  <Feather name="music" size={10} color="#888" style={{ marginRight: 4 }} />
                  <AppText style={{ color: '#888', fontSize: 12 }}>
                    {count === 0 ? 'Sin canciones' : count === 1 ? '1 canción' : `${count} canciones`}
                  </AppText>
                </View>
              </View>
            </View>
            
            <Feather name="chevron-right" size={20} color="#444" />
          </View>
        </TouchableOpacity>
      </MotiView>
    );
  }

  function renderSkeleton() {
    return (
      <View style={styles.collectionCard}>
        <View style={styles.cardContent}>
          <Skeleton colorMode="dark" width={80} height={80} radius={12} backgroundColor="rgba(255,255,255,0.08)" />
          <View style={{ marginLeft: 16, flex: 1 }}>
            <Skeleton colorMode="dark" width="60%" height={20} radius={4} backgroundColor="rgba(255,255,255,0.08)" />
            <View style={{ height: 8 }} />
            <Skeleton colorMode="dark" width="40%" height={14} radius={4} backgroundColor="rgba(255,255,255,0.05)" />
            <View style={{ height: 12 }} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Skeleton colorMode="dark" width={60} height={20} radius={6} backgroundColor="rgba(255,255,255,0.05)" />
              <Skeleton colorMode="dark" width={80} height={20} radius={6} backgroundColor="rgba(255,255,255,0.05)" />
            </View>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <HeaderAlt title="Mi contenido" transparent />
      
      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          data={STATES}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
          keyExtractor={(item) => item.key}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={[styles.filterBtn, filter === item.key && styles.filterBtnActive]} 
              onPress={() => setFilter(item.key)}
            >
              <AppText style={[styles.filterText, filter === item.key && styles.filterTextActive]}>
                {item.label}
              </AppText>
            </TouchableOpacity>
          )}
        />
      </View>

      {loading ? (
        <View style={styles.scroll}>
          <View style={{ padding: 16, gap: 12 }}>
            {Array.from({ length: 6 }).map((_, i) => (
              <View key={i}>{renderSkeleton()}</View>
            ))}
          </View>
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIconContainer}>
            <Feather name="music" size={40} color="#444" />
          </View>
          <AppText weight="bold" style={{ color: "#fff", fontSize: 18, marginTop: 16 }}>
            No hay contenido
          </AppText>
          <AppText style={{ color: "#888", textAlign: "center", marginTop: 8, maxWidth: 250 }}>
            {filter === 'all' 
              ? "Todavía no creaste ninguna colección. ¡Empezá ahora!" 
              : `No tenés colecciones en estado "${STATES.find(s => s.key === filter)?.label}".`}
          </AppText>
          {filter === 'all' && (
            <TouchableOpacity 
              style={styles.createBtn}
              onPress={() => router.push('/(tabs)/create/create-collection')}
            >
              <AppText weight="bold" style={{ color: '#fff' }}>Crear Colección</AppText>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          style={styles.scroll}
          contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
          data={filtered}
          keyExtractor={(c) => c.id}
          renderItem={renderCollection}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: COLORS.background 
  },
  filterContainer: {
    height: 50,
    marginBottom: 8,
  },
  filterBtn: { 
    paddingVertical: 8, 
    paddingHorizontal: 16, 
    borderRadius: 20, 
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBtnActive: { 
    backgroundColor: 'rgba(138, 43, 226, 0.15)',
    borderColor: 'rgba(138, 43, 226, 0.4)',
  },
  filterText: {
    color: '#888',
    fontSize: 14,
  },
  filterTextActive: {
    color: '#BB86FC',
    fontWeight: 'bold',
  },
  scroll: { 
    flex: 1,
  },
  collectionCard: { 
    borderRadius: 16, 
    overflow: 'hidden',
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: 'rgba(138, 43, 226, 0.3)', // Violet accent
    shadowColor: "#8A2BE2",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  coverLarge: { 
    width: 80, 
    height: 80, 
    borderRadius: 12, 
    marginRight: 16, 
    backgroundColor: '#121212' 
  },
  coverPlaceholder: { 
    alignItems: 'center', 
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  collectionInfo: { 
    flex: 1,
    marginRight: 8,
  },
  colTitle: { 
    color: '#fff', 
    fontSize: 16,
    marginBottom: 4,
  },
  colMeta: { 
    color: '#888', 
    fontSize: 14,
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  genrePill: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    maxWidth: 100,
  },
  genreText: {
    color: '#ccc',
    fontSize: 10,
    fontWeight: '600',
  },
  statePillPublished: {
    backgroundColor: 'rgba(29,185,84,0.1)',
  },
  stateDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#888',
    marginRight: 6,
  },
  stateText: {
    color: '#aaa',
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  draftBadge: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    marginTop: 60,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.03)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  createBtn: {
    marginTop: 24,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 24,
  },
});
