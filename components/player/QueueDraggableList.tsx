import React from 'react';
import { View, Image, StyleSheet, Pressable } from 'react-native';
import DraggableFlatList from 'react-native-draggable-flatlist';
import AppText from '@/components/AppText';
import playbackService from '@/services/playbackService';
import catalogService from '@/services/catalogService';
import playerStore from './playerStore';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '@/constants/colors';

type Props = {
  // head (currently playing) is shown above and not draggable
  headId: string | null;
  // tail is an array of upcoming item ids (draggable among themselves)
  tail: string[];
  songs: any[];
  onReorder: (newTail: string[]) => Promise<void> | void;
  setIsPlaying: (v: boolean) => void;
  setCurrentSongId?: (id: string | null) => void;
  setPanEnabled?: (v: boolean) => void;
};

export default function QueueDraggableList({ headId, tail, songs, onReorder, setIsPlaying, setCurrentSongId, setPanEnabled }: Props) {
  React.useEffect(() => {
    // mount trace (kept minimal)
    console.log('QueueDraggableList mounted, tailItems:', tail?.length, 'headId:', headId ? headId.substring(0,6) : null);

    // subscribe to playback status & metadata so UI updates (play/pause icon)
    let mounted = true;
    const statusRem = playerStore.addStatusListener((status: any) => {
      if (!mounted) return;
      try {
        setLocalIsPlaying(!!(status?.isPlaying));
      } catch (e) {
        // fallback
        setLocalIsPlaying(false);
      }
    });
    const metaRem = playerStore.addMetadataListener(() => {
      if (!mounted) return;
      setDummy((d) => d + 1);
    });
    return () => { mounted = false; try { statusRem(); } catch (e) {} try { metaRem(); } catch (e) {} };
  }, []);

  const [localIsPlaying, setLocalIsPlaying] = React.useState<boolean>(!!(playerStore.sound));
  const [dummy, setDummy] = React.useState<number>(0);
  const songsById = React.useMemo(() => {
    const m: Record<string, any> = {};
    for (const s of songs || []) if (s && s.id) m[String(s.id)] = s;
    return m;
  }, [songs]);
  // Helper to render a single queue row (used for head)
  const renderRow = (item: string | null, index: number | null, isCurrentRow: boolean) => {
    const s = item ? (songsById[item] ?? songs[index ?? 0] ?? null) : null;
    const sAny: any = s ?? {};
    const displayTitle: string = sAny?.title ?? sAny?.name ?? (item ?? '—');
    const artistsArr = sAny?.artists_names ?? sAny?.artists ?? [];
    const displayArtists: string = Array.isArray(artistsArr) ? artistsArr.join(', ') : (artistsArr || '');
    const coverUrl = sAny?.cover_url ?? sAny?.image_url ?? null;

    return (
      <View style={[localStyles.queueItem, isCurrentRow ? localStyles.currentRow : null]} key={item ?? `head_${index}`}>
        <View style={[localStyles.row, isCurrentRow ? localStyles.currentRowInner : null]}>
          {coverUrl ? (
            <Image source={{ uri: coverUrl }} style={localStyles.coverThumb} />
          ) : (
            <View style={[localStyles.coverThumb, { backgroundColor: 'rgba(255,255,255,0.02)' }]} />
          )}
          <View style={localStyles.meta}>
            <AppText weight={'book'} style={[localStyles.songTitle, isCurrentRow ? localStyles.currentTitle : {}]} numberOfLines={1}>{displayTitle}</AppText>
            <AppText style={localStyles.artistText} numberOfLines={1}>{displayArtists}</AppText>
          </View>

          <View style={localStyles.rightControl}>
            <Pressable onPress={async () => {
              try {
                // Toggle play/pause for head item
                const pre = await playerStore.getStatusAsync();
                console.log('head press pre-status', { currentSongId: playerStore.currentSongId, isPlaying: !!(pre as any)?.isPlaying });
                if (playerStore.sound && playerStore.currentSongId === item) {
                  const status = pre;
                  const playing = !!(status as any)?.isPlaying;
                  if (playing) { await playerStore.pause(); setIsPlaying(false); } else { await playerStore.play(); setIsPlaying(true); }
                  const post = await playerStore.getStatusAsync();
                  console.log('head press post-status', { isPlaying: !!(post as any)?.isPlaying });
                  return;
                }
                // otherwise try to load and play
                let playbackUrl: string | null = null;
                try { const window = await playbackService.current('u_guest', 10, 10); const found = window?.items?.find((it: any) => it.item_id === item); if (found) playbackUrl = found.playback ?? null; } catch (e) {}
                if (!playbackUrl) { try { const resp = await catalogService.getSongPlayback(item!); playbackUrl = resp?.playback ?? null; } catch (e) {} }
                if (!playbackUrl) return;
                await playerStore.createOrLoad(item!, playbackUrl, true);
                if (setCurrentSongId) setCurrentSongId(item);
                setIsPlaying(true);
                const post = await playerStore.getStatusAsync();
                console.log('head loaded post-status', { isPlaying: !!(post as any)?.isPlaying });
              } catch (e) { console.warn('head play/pause failed', e); }
            }} style={localStyles.playIconContainer}>
              {/* show pause if currently playing */}
              <Feather name={(playerStore.currentSongId === item && localIsPlaying) ? 'pause' : 'play'} size={18} color="#fff" />
            </Pressable>
          </View>
        </View>
      </View>
    );
  };

  return (
    <>
      {/* Head (current song) */}
      {headId ? renderRow(headId, null, true) : null}

      <DraggableFlatList
      data={tail}
      activationDistance={8}
      keyExtractor={(id: string, index: number) => {
        // Guard against undefined/null ids — fallback to index-based key
        try {
          if (id == null || id === '') return `idx_${index}`;
          return String(id);
        } catch (e) {
          return `idx_${index}`;
        }
      }}
      onDragBegin={() => {
        try { setPanEnabled && setPanEnabled(false); } catch (e) {}
        console.log('QueueDraggableList: onDragBegin');
      }}
      onDragEnd={async ({ data, from, to }: any) => {
        console.log('QueueDraggableList: onDragEnd', { from, to });
        try {
          // data is the new tail order; notify parent to persist
          await onReorder(data);
        } catch (e) {
          console.warn('QueueDraggableList: onReorder failed', e);
        } finally {
          try { setPanEnabled && setPanEnabled(true); } catch (e) {}
        }
      }}
      renderItem={({ item, index, drag, isActive }: any) => {
        const s = songsById[item] ?? songs[index] ?? null;
        const sAny: any = s ?? {};
        const displayTitle: string = sAny?.title ?? sAny?.name ?? item;
        const artistsArr = sAny?.artists_names ?? sAny?.artists ?? [];
        const displayArtists: string = Array.isArray(artistsArr) ? artistsArr.join(', ') : (artistsArr || '');
        const coverUrl = sAny?.cover_url ?? sAny?.image_url ?? null;
  // item is part of tail; it's never the current/playing track in this list
  const isCurrent = false;

        return (
          <View style={[localStyles.queueItem, isCurrent ? localStyles.currentRow : null]}>
            <View style={[localStyles.row, isCurrent ? localStyles.currentRowInner : null]}>
              {coverUrl ? (
                <Image source={{ uri: coverUrl }} style={localStyles.coverThumb} />
              ) : (
                <View style={[localStyles.coverThumb, { backgroundColor: 'rgba(255,255,255,0.02)' }]} />
              )}
              <View style={localStyles.meta}>
                <AppText weight={'book'} style={[localStyles.songTitle, isCurrent ? localStyles.currentTitle : {}]} numberOfLines={1}>{displayTitle}</AppText>
                <AppText style={localStyles.artistText} numberOfLines={1}>{displayArtists}</AppText>
              </View>

              <View style={localStyles.rightControl}>
                {isCurrent ? (
                  <Pressable onPress={async () => {
                    try {
                      if (playerStore.sound && playerStore.currentSongId === item) {
                        const status = await playerStore.getStatusAsync();
                        const playing = !!(status as any)?.isPlaying;
                        if (playing) { await playerStore.pause(); setIsPlaying(false); } else { await playerStore.play(); setIsPlaying(true); }
                        return;
                      }
                      let playbackUrl: string | null = null;
                      try { const window = await playbackService.current('u_guest', 10, 10); const found = window?.items?.find((it: any) => it.item_id === item); if (found) playbackUrl = found.playback ?? null; } catch (e) {}
                      if (!playbackUrl) { try { const resp = await catalogService.getSongPlayback(item); playbackUrl = resp?.playback ?? null; } catch (e) {} }
                      if (!playbackUrl) return;
                      await playerStore.createOrLoad(item, playbackUrl, true);
                      if (setCurrentSongId) setCurrentSongId(item);
                      setIsPlaying(true);
                    } catch (e) { console.warn('queue play/pause failed', e); }
                  }} style={localStyles.playIconContainer}>
                    <Feather name={isActive ? 'pause' : ( (playerStore.currentSongId === item && (playerStore.sound ? true : false)) ? 'pause' : 'play')} size={18} color="#fff" />
                  </Pressable>
                ) : (
                  <Pressable onLongPress={drag} style={localStyles.reorderHandleTouchable}>
                    <View style={localStyles.reorderHandle}><View style={localStyles.reorderBar} /><View style={[localStyles.reorderBar, { marginTop: 3 }]} /><View style={[localStyles.reorderBar, { marginTop: 3 }]} /></View>
                  </Pressable>
                )}
              </View>
            </View>
          </View>
        );
      }}
    />
    </>
  );
}

const localStyles = StyleSheet.create({
  queueItem: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.03)' },
  row: { flexDirection: 'row', alignItems: 'center' },
  coverThumb: { width: 48, height: 48, borderRadius: 6, marginRight: 12, backgroundColor: 'rgba(255,255,255,0.02)' },
  meta: { flex: 1 },
  songTitle: { fontSize: 14, color: '#fff', fontWeight: '600' },
  currentTitle: { color: COLORS.secondary },
  artistText: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  rightControl: { width: 48, alignItems: 'center', justifyContent: 'center' },
  reorderHandleTouchable: { padding: 8, alignItems: 'center', justifyContent: 'center' },
  reorderHandle: { padding: 6, alignItems: 'center', justifyContent: 'center' },
  reorderBar: { width: 18, height: 2, backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 1 },
  playIconContainer: { padding: 6, alignItems: 'center', justifyContent: 'center' },
  currentRow: { backgroundColor: 'transparent' },
  currentRowInner: { alignItems: 'center' }
});
