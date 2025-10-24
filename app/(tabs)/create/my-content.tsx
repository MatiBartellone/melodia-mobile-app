import React, { useEffect, useState } from "react";
import { View, TouchableOpacity, StyleSheet, Image, FlatList, ActivityIndicator, ScrollView } from "react-native";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import { useUser } from "@/context/user-context";
import catalogService from "@/services/catalogService";
import { useRouter } from "expo-router";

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
  const [songsLoadingFor, setSongsLoadingFor] = useState<Record<string, boolean>>({});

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
    // backend uses localized states e.g. "Borrador" or english. Do a contains check
    const s = (c.state || "").toString().toLowerCase();
    return s.includes(filter.toString().toLowerCase());
  });
  const onOpenCollection = async (item: any) => {
    // navigate to detail screen (detail will re-fetch songs)
    router.push({ pathname: `/create/my-content/${encodeURIComponent(item.id)}` } as any);
  };

  function renderCollection({ item }: { item: any }) {
    const count = counts[item.id] ?? 0;
    return (
      <View style={styles.collectionWrap}>
        <TouchableOpacity style={styles.collectionRow} onPress={() => onOpenCollection(item)} activeOpacity={0.85}>
          {item.cover ? (
            <Image source={{ uri: item.cover }} style={styles.coverLarge} />
          ) : (
            <View style={[styles.coverLarge, styles.coverPlaceholder]}>
              <Feather name="image" size={28} color="#999" />
            </View>
          )}
          <View style={styles.collectionInfo}>
            <AppText weight="bold" style={styles.colTitle}>{item.title}</AppText>
            <AppText style={styles.colMeta}>{(item.artists_names || item.artists || []).join(", ")}</AppText>
            <View style={{ flexDirection: 'row', marginTop: 8, alignItems: 'center' }}>
              <View style={[styles.stateBadge, item.state && item.state.toLowerCase().includes('bor') ? { backgroundColor: 'rgba(255,255,255,0.04)' } : { backgroundColor: 'rgba(29,185,84,0.08)' }]}>
                <AppText style={{ color: '#ccc', fontSize: 12 }}>{item.state ?? '—'}</AppText>
              </View>
              <AppText style={styles.colMeta}>{`    ${count === 0 ? 'sin canciones' : count === 1 ? '1 canción' : `${count} canciones`}`}</AppText>
            </View>
          </View>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <HeaderAlt title="Mi contenido" transparent />
      <FlatList
        style={styles.scroll}
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
        data={filtered}
        keyExtractor={(c) => c.id}
        renderItem={renderCollection}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListHeaderComponent={() => (
          <View>
            <View style={styles.filterRow}>
              {STATES.map(st => (
                <TouchableOpacity key={st.key} style={[styles.filterBtn, filter === st.key && styles.filterBtnActive]} onPress={() => setFilter(st.key)}>
                  <AppText style={{ color: filter === st.key ? '#fff' : '#ccc' }}>{st.label}</AppText>
                </TouchableOpacity>
              ))}
            </View>
            {loading && <ActivityIndicator color={COLORS.primary} style={{ marginTop: 12 }} />}
            {!loading && filtered.length === 0 && <AppText style={{ color: '#aaa', marginTop: 24 }}>No hay contenido disponible.</AppText>}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: COLORS.background 
  },
  scroll: { 
    flexGrow: 1, 
    backgroundColor: COLORS.background, 
    paddingTop: 8 
  },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  filterBtn: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.02)' },
  filterBtnActive: { backgroundColor: COLORS.primary ?? '#1DB954' },
  collectionWrap: { backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: 12, padding: 12 },
  collectionActive: { borderWidth: 1, borderColor: COLORS.primary ?? '#1DB954' },
  collectionRow: { flexDirection: 'row', alignItems: 'center' },
  coverLarge: { width: 110, height: 110, borderRadius: 12, marginRight: 12, backgroundColor: '#121212' },
  coverPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  collectionInfo: { flex: 1 },
  colTitle: { color: '#fff', fontSize: 18 },
  colMeta: { color: '#aaa', marginTop: 4 },
  stateBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  detailCard: { marginTop: 12, backgroundColor: 'rgba(255,255,255,0.02)', padding: 12, borderRadius: 10 },
  songRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.02)' },
  trackIndex: { color: '#aaa', width: 28 },
  songTitle: { color: '#fff', fontSize: 16 },
  songMeta: { color: '#999', fontSize: 12 },
  songDuration: { color: '#aaa', marginLeft: 12, width: 64, textAlign: 'right' },
});
