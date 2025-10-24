import React, { useEffect, useState } from "react";
import { View, StyleSheet, Image, FlatList, ActivityIndicator, TouchableOpacity, Modal, TextInput, Alert, ScrollView } from "react-native";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import AppText from "@/components/AppText";
import { useLocalSearchParams, useRouter } from "expo-router";
import catalogService from "@/services/catalogService";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";

function formatDurationMs(ms: any) {
  if (ms == null) return "--:--";
  let n = Number(ms);
  if (isNaN(n)) return "--:--";
  n = Math.round(n / 1000);
  const m = Math.floor(n / 60);
  const s = n % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function CollectionDetail() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const id = params.id as string;
  const [loading, setLoading] = useState(true);
  const [collection, setCollection] = useState<any | null>(null);
  const [songs, setSongs] = useState<any[]>([]);
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [editingTrackValue, setEditingTrackValue] = useState<string>("");
  // edit handled in separate screen
  const { user } = useUser();

  useEffect(() => {
    let active = true;
    (async () => {
      if (!id) return;
      setLoading(true);
      // Try to fetch collection row metadata from artist collections (no single collection endpoint available)
      try {
        if (user?.id) {
          const colsRes = await catalogService.listCollectionsByArtist(user.id);
          const items = colsRes && colsRes.items ? colsRes.items : Array.isArray(colsRes) ? colsRes : [];
          const found = items.find((c: any) => c.id === id);
          if (found) setCollection(found);
        }
      } catch (e) {
        // ignore
      }
      try {
  const songsRes = await catalogService.listCollectionSongs(id);
        let items: any[] = [];
        if (songsRes) {
          if (Array.isArray(songsRes.items)) items = songsRes.items;
          else if (Array.isArray(songsRes)) items = songsRes;
        }
        const norm = items.map((s: any, i: number) => ({
          id: s.id,
          title: s.title || s.name || "Untitled",
          duration_ms: s.duration_ms ?? s.duration ?? null,
          artists: s.artists_names || s.artists || [],
          track_number: typeof s.track_number === 'number' ? s.track_number : undefined,
          _orig_index: i,
        }));
        // sort by track_number ascending; undefined track_number go to the end and keep original order
        norm.sort((a, b) => {
          if (a.track_number == null && b.track_number == null) return a._orig_index - b._orig_index;
          if (a.track_number == null) return 1;
          if (b.track_number == null) return -1;
          return a.track_number - b.track_number;
        });
        if (active) setSongs(norm.map(({ _orig_index, ...rest }) => rest));
      } catch (err) {
        console.error("Failed to load songs for detail", err);
        if (active) setSongs([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false };
  }, [id]);

  const renderHeader = () => {
    if (loading) {
      return <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} />;
    }

    if (!collection) return null;

    return (
      <View style={styles.header}> 
        <View style={styles.coverContainer}>
          <View style={styles.coverCard}>
            {collection.cover ? (
              <Image source={{ uri: collection.cover }} style={styles.headerCover} resizeMode="cover" />
            ) : (
              <View style={[styles.headerCover, styles.coverPlaceholder]}>
                <AppText style={{ color: '#666' }}>No cover</AppText>
              </View>
            )}
          </View>
          {/* Edit handled in separate screen */}
        </View>

        <View style={styles.titleBlock}>
          <AppText weight="bold" style={styles.titleText}>{collection.title}</AppText>
          <AppText style={styles.artistsText}>{(collection.artists_names || collection.artists || []).join(", ")}</AppText>
          {collection.description ? (
            <AppText style={{ color: '#ccc', marginTop: 8 }}>{collection.description}</AppText>
          ) : null}

          <View style={styles.metaRow}>
            <AppText style={styles.metaPill}>{collection.type}</AppText>
            {Array.isArray(collection.genres) && collection.genres.map((g: string) => (
              <AppText key={g} style={styles.metaPill}>{String(g).toLowerCase()}</AppText>
            ))}
            {collection.published_at ? (
              <AppText style={styles.metaPill}>Publicada: {new Date(collection.published_at).toLocaleDateString()}</AppText>
            ) : collection.scheduled_date ? (
              <AppText style={styles.metaPill}>Programada: {new Date(collection.scheduled_date).toLocaleDateString()}</AppText>
            ) : collection.state && collection.state.toLowerCase().includes('program') ? (
              <AppText style={styles.metaPill}>Programada</AppText>
            ) : null}
          </View>

          <View style={{ marginTop: 10, alignSelf: 'flex-start' }}>
            <TouchableOpacity onPress={() => router.push({ pathname: `/create/my-content/edit/${encodeURIComponent(collection.id)}` } as any)} style={styles.editBtn}>
              <AppText style={{ color: '#fff', fontSize: 14 }}>Editar</AppText>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <HeaderAlt transparent />
      <FlatList
        data={songs}
        keyExtractor={(s) => s.id}
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 20 }}
        ListHeaderComponent={renderHeader}
        renderItem={({ item, index }) => (
          <View style={styles.songRow}>
            <AppText style={styles.trackIndex}>{item.track_number ?? index + 1}</AppText>
            <View style={{ flex: 1 }}>
              <AppText style={styles.songTitle}>{item.title}</AppText>
              <AppText style={styles.songMeta}>{(item.artists || []).join(", ")}</AppText>
            </View>
            <AppText style={styles.songDuration}>{formatDurationMs(item.duration_ms)}</AppText>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  header: { marginBottom: 12, alignItems: 'flex-start' },
  headerCover: { width: 220, height: 220, borderRadius: 8, overflow: 'hidden' },
  coverContainer: { alignItems: 'center', justifyContent: 'center', width: '100%' },
  coverPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#111' },
  coverCard: {
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    // subtle shadow but not a solid block
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 6,
  },
  titleBlock: { marginTop: 12 },
  titleText: { fontSize: 24, color: '#fff' },
  artistsText: { color: '#ccc', marginTop: 6 },
  metaRow: { flexDirection: 'row', gap: 8, marginTop: 8, flexWrap: 'wrap' },
  metaPill: { color: '#999', backgroundColor: 'rgba(255,255,255,0.02)', paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8, marginRight: 8 },
  songRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.02)' },
  trackIndex: { color: '#aaa', width: 28 },
  songTitle: { color: '#fff', fontSize: 16 },
  songMeta: { color: '#999', fontSize: 12 },
  songDuration: { color: '#aaa', marginLeft: 12, width: 64, textAlign: 'right' },
  editBtn: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 8, minWidth: 92, alignItems: 'center' }
});
