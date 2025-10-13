import React from 'react';
import { View, Image, StyleSheet, Pressable, ActivityIndicator, Animated, Easing } from 'react-native';
import { FlatList } from 'react-native';
import AppText from '@/components/AppText';
import playbackService from '@/services/playbackService';
import { useUser } from '@/context/user-context';
import fetchSongMetadata from './playerUtils';
import playerStore from './playerStore';
import * as Haptics from 'expo-haptics';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '@/constants/colors';

type Props = {
  // head (currently playing) is shown above and not draggable
  headId: string | null;
  // tail is an array of upcoming item ids (draggable among themselves)
  tail: string[];
  songs: any[];
  // onReorder removed: reordering is no longer supported
  setIsPlaying: (v: boolean) => void;
  setCurrentSongId?: (id: string | null) => void;
  setPanEnabled?: (v: boolean) => void;
  isExpanded?: boolean;
};

export default function QueueDraggableList({ headId, tail, songs, setIsPlaying, setCurrentSongId, setPanEnabled, isExpanded = false }: Props) {
  const { user } = useUser();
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

    // initialize local play state from the actual player status so icons
    // reflect paused/playing immediately on mount
    (async () => {
      try {
        const s = await playerStore.getStatusAsync();
        if (!mounted) return;
        setLocalIsPlaying(!!(s as any)?.isPlaying);
      } catch (e) {}
    })();
    return () => { mounted = false; try { statusRem(); } catch (e) {} try { metaRem(); } catch (e) {} };
  }, []);

  const [localIsPlaying, setLocalIsPlaying] = React.useState<boolean>(playerStore.getLastIsPlaying());
  const [dummy, setDummy] = React.useState<number>(0);
  const songsById = React.useMemo(() => {
    const m: Record<string, any> = {};
    for (const s of songs || []) if (s && s.id) m[String(s.id)] = s;
    return m;
  }, [songs]);
  // Track inner list scroll position so we only enable parent pan when
  // the inner list is at top (so upward drags scroll the list, downward
  // drags at top collapse the sheet).
  const [scrollOffset, setScrollOffset] = React.useState<number>(0);
  const [loadingIds, setLoadingIds] = React.useState<Record<string, boolean>>({});

  const setLoading = (id: string, v: boolean) => setLoadingIds((s) => ({ ...(s || {}), [id]: v }));

  // Small sound indicator similar to Spotify: three flat dots when paused,
  // animated vertical bars when playing. Size is aligned to the title fontSize (14).
  const SoundIndicator: React.FC<{ isPlaying: boolean }> = ({ isPlaying }) => {
    const HEIGHT = 14; // match songTitle fontSize
    const MIN_BAR = 2;
    const MAX_BAR = HEIGHT;
    const bar1 = React.useRef(new Animated.Value(isPlaying ? MAX_BAR : MIN_BAR)).current;
    const bar2 = React.useRef(new Animated.Value(isPlaying ? MAX_BAR * 0.6 : MIN_BAR)).current;
    const bar3 = React.useRef(new Animated.Value(isPlaying ? MAX_BAR * 0.85 : MIN_BAR)).current;

    React.useEffect(() => {
      let running = true;
      let loopAnim: Animated.CompositeAnimation | null = null;
      if (isPlaying) {
        // create three independent animated sequences with slight offsets
        const a1 = Animated.sequence([
          Animated.timing(bar1, { toValue: MAX_BAR * 0.4, duration: 300, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
          Animated.timing(bar1, { toValue: MAX_BAR, duration: 300, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
          Animated.timing(bar1, { toValue: MAX_BAR * 0.65, duration: 300, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
        ]);
        const a2 = Animated.sequence([
          Animated.timing(bar2, { toValue: MAX_BAR * 0.8, duration: 250, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
          Animated.timing(bar2, { toValue: MAX_BAR * 0.3, duration: 250, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
          Animated.timing(bar2, { toValue: MAX_BAR * 0.6, duration: 250, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
        ]);
        const a3 = Animated.sequence([
          Animated.timing(bar3, { toValue: MAX_BAR * 0.5, duration: 280, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
          Animated.timing(bar3, { toValue: MAX_BAR * 0.95, duration: 280, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
          Animated.timing(bar3, { toValue: MAX_BAR * 0.45, duration: 280, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
        ]);

        loopAnim = Animated.loop(Animated.parallel([a1, Animated.delay(80), a2, Animated.delay(60), a3]));
        try { loopAnim.start(); } catch (e) {}
      } else {
        // stop any running animations and set bars to flat small height
        try { bar1.stopAnimation(); bar2.stopAnimation(); bar3.stopAnimation(); } catch (e) {}
        Animated.timing(bar1, { toValue: MIN_BAR, duration: 120, useNativeDriver: false }).start();
        Animated.timing(bar2, { toValue: MIN_BAR, duration: 120, useNativeDriver: false }).start();
        Animated.timing(bar3, { toValue: MIN_BAR, duration: 120, useNativeDriver: false }).start();
      }
      return () => {
        running = false;
        try { loopAnim && loopAnim.stop(); } catch (e) {}
      };
    }, [isPlaying, bar1, bar2, bar3]);

    const barStyle = (animValue: Animated.Value) => ({
      width: 3,
      marginHorizontal: 2,
      backgroundColor: COLORS.secondary,
      borderRadius: 2,
      height: animValue,
      alignSelf: 'flex-end',
    } as any);

    // render paused (flat dots) vs playing (animated vertical bars)
    if (!isPlaying) {
      return (
        <View style={localStyles.soundContainer}>
          <View style={localStyles.soundDot} />
          <View style={localStyles.soundDot} />
          <View style={localStyles.soundDot} />
        </View>
      );
    }

    return (
      <View style={localStyles.soundContainer}>
        <Animated.View style={barStyle(bar1 as any)} />
        <Animated.View style={barStyle(bar2 as any)} />
        <Animated.View style={barStyle(bar3 as any)} />
      </View>
    );
  };

  // Extracted handler for head item's play/pause button to keep JSX concise
  const handleHeadPlayPress = async (e: any, item: string | null) => {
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

      // otherwise try to load and play. Fast path: try playback service window first
      setLoading(item ?? '', true);
      let playbackUrl: string | null = null;
      try {
        const window = (user && user.id) ? await playbackService.current(user.id, 10, 10) : null;
        const found = window?.items?.find((it: any) => it.item_id === item);
        playbackUrl = found?.playback ?? null;
      } catch (e) {
        // ignore
      }

      if (playbackUrl) {
        try {
                await playerStore.createOrLoad(item!, playbackUrl, true, true);
                try { const s = await playerStore.getStatusAsync(); if (!(s as any)?.isPlaying) await playerStore.play(); } catch (ee) {}
                if (!playerStore.sound) {
                  // fallback if createOrLoad didn't produce a sound
                  const ok = await playerStore.playSongById(item!);
                  if (!ok) throw new Error('fallback playSongById failed');
                }
          if (setCurrentSongId) setCurrentSongId(item);
          setIsPlaying(true);
          return;
        } catch (e) {
          console.warn('head: createOrLoad with catalog playback failed', e);
          playbackUrl = null;
        }
      }

      // fallback: try playback service window
      try {
        let pos: number | undefined = undefined;
        try { const s: any = await playerStore.getStatusAsync(); if (s && s.positionMillis != null) pos = s.positionMillis; } catch (ee) {}
  if (user && user.id) await playbackService.setCurrent(user.id, { song_id: item!, position_ms: pos ?? null });
      } catch (e) {}
      try {
        const window = (user && user.id) ? await playbackService.current(user.id, 10, 10) : null;
        const found = window?.items?.find((it: any) => it.item_id === item);
        playbackUrl = found?.playback ?? null;
      } catch (e) {}

      if (playbackUrl) {
        try {
                await playerStore.createOrLoad(item!, playbackUrl, true, true);
                try { const s = await playerStore.getStatusAsync(); if (!(s as any)?.isPlaying) await playerStore.play(); } catch (ee) {}
                if (!playerStore.sound) {
                  const ok = await playerStore.playSongById(item!);
                  if (!ok) throw new Error('fallback playSongById failed');
                }
          if (setCurrentSongId) setCurrentSongId(item);
          setIsPlaying(true);
          return;
        } catch (e) {
          console.warn('head: createOrLoad with playbackService current failed', e);
        }
      }

      // last resort: use playSongById
      try {
        const ok = await playerStore.playSongById(item!);
        if (ok) {
          if (setCurrentSongId) setCurrentSongId(item);
          setIsPlaying(true);
          return;
        }
      } catch (e) {
        console.warn('head fallback playSongById failed', e);
      }
    } catch (e) { console.warn('head play/pause failed', e); } finally { try { setLoading(item ?? '', false); } catch (e) {} }
  };
  // Helper to render a single queue row (used for head)
  const renderRow = (item: string | null, index: number | null, isCurrentRow: boolean) => {
    const s = item ? (songsById[item] ?? songs[index ?? 0] ?? null) : null;
    const sAny: any = s ?? {};
    const displayTitle: string = sAny?.title ?? sAny?.name ?? (item ?? '—');
    const artistsArr = sAny?.artists_names ?? sAny?.artists ?? [];
    const displayArtists: string = Array.isArray(artistsArr) ? artistsArr.join(', ') : (artistsArr || '');
  const coverUrl = sAny?.cover_url ?? sAny?.image_url ?? null;
  const isLoading = !!(item && loadingIds[String(item)]);

    return (
      <Pressable onPress={async () => {
        if (!item) return;
        // If this is the head (current) row, ignore taps on the row itself.
        // Play/pause for the head is handled by the small control button on the right.
        if (isCurrentRow) return;
        // If this row represents the currently-displayed head item, and the
        // playerStore has that song as the loaded one, do nothing — tapping
        // the head row should not re-trigger loading/playing the same song.
        try {
          if (isCurrentRow && playerStore.currentSongId === item) return;
        } catch (e) {}
        // If this item is the currently loaded sound and it's already playing,
        // do not re-trigger the play/load flow when the row is tapped.
        try {
          const status = await playerStore.getStatusAsync();
          if (playerStore.sound && playerStore.currentSongId === item && !!(status as any)?.isPlaying) {
            // Already playing this song; nothing to do on row tap.
            return;
          }
        } catch (e) {
          // ignore errors from status check and continue with optimistic flow
        }

        // optimistic UI: set metadata (if available), mark loading and set current/playing
        try {
          const s = songsById[item];
          if (s) {
            try { playerStore.setMetadata({ title: s.title ?? s.name ?? null, artist: Array.isArray(s.artists_names) ? s.artists_names.join(', ') : (s.artists && s.artists[0]) ?? null, coverUrl: s.cover_url ?? s.image_url ?? null }); } catch (e) {}
          }
          // update parent UI and optimistic playing state, but DO NOT set
          // playerStore.currentSongId yet — wait until the sound is loaded
          // to avoid reusing the existing sound instance accidentally.
          if (setCurrentSongId) setCurrentSongId(item);
          try { playerStore.setPlayingState(true); } catch (e) {}
          try { setIsPlaying(true); } catch (e) {}
          // small haptic to indicate the click
          try { Haptics.selectionAsync(); } catch (e) {}
          setLoading(item, true);
        } catch (e) {}
        // background: try a non-mutating presigned URL from catalog (fast path),
        // then fall back to the playback service window or load fallback.
        (async () => {
          try {
            let playbackUrl: string | null = null;
            try {
              const window = (user && user.id) ? await playbackService.current(user.id, 10, 10) : null;
              const found = window?.items?.find((it: any) => it.item_id === item);
              playbackUrl = found?.playback ?? null;
            } catch (e) {
              // server may not have a window; continue
            }

            if (playbackUrl) {
              try {
                try { await playerStore.unload(); } catch (e) {}
                await playerStore.createOrLoad(item, playbackUrl, true, true);
                // playerStore.currentSongId will be set after a successful load by the store; avoid premature assignment here
                // ensure playback started; some platforms need an explicit play call
                try { const s = await playerStore.getStatusAsync(); if (!(s as any)?.isPlaying) await playerStore.play(); } catch (ee) {}
                try { setIsPlaying(true); } catch (e) {}
                try {
                  const md = await fetchSongMetadata(item);
                  if (md) playerStore.setMetadata({ title: md?.title ?? null, artist: md?.artist ?? null, coverUrl: md?.coverUrl ?? null });
                } catch (e) {}
                if (setCurrentSongId) setCurrentSongId(item);
                // best-effort: tell playback service to set current (server-side)
                try {
                  let pos: number | undefined = undefined;
                  try { const s: any = await playerStore.getStatusAsync(); if (s && s.positionMillis != null) pos = s.positionMillis; } catch (ee) {}
                  if (user && user.id) await playbackService.setCurrent(user.id, { song_id: item, position_ms: pos ?? null });
                } catch (e) {}
                return;
              } catch (e) {
                console.warn('createOrLoad with catalog playback url failed', e);
                playbackUrl = null;
              }
            }

            // if catalog didn't yield a URL, try the playback service current window
            try {
              let pos: number | undefined = undefined;
          try { const s: any = await playerStore.getStatusAsync(); if (s && s.positionMillis != null) pos = s.positionMillis; } catch (ee) {}
        if (user && user.id) await playbackService.setCurrent(user.id, { song_id: item, position_ms: pos ?? null });
            } catch (e) {}
              try {
                const window = (user && user.id) ? await playbackService.current(user.id, 10, 10) : null;
                const found = window?.items?.find((it: any) => it.item_id === item);
                playbackUrl = found?.playback ?? null;
              } catch (e) {
                // ignore
              }

            if (playbackUrl) {
              try {
                try { await playerStore.unload(); } catch (e) {}
                await playerStore.createOrLoad(item!, playbackUrl, true, true);
                // don't assign currentSongId here; let playerStore manage it after load
                try { const s = await playerStore.getStatusAsync(); if (!(s as any)?.isPlaying) await playerStore.play(); } catch (ee) {}
                if (!playerStore.sound) {
                  return;
                }
              } catch (e) {
                console.warn('createOrLoad with playbackService current failed', e);
                playbackUrl = null;
              }
            }

            // last-resort: ask playerStore to load via playbackService.load (this mutates server queue)
            try {
              const ok = await playerStore.playSongById(item);
              if (ok) {
                if (setCurrentSongId) setCurrentSongId(item);
                try { setIsPlaying(true); } catch (e) {}
                return;
              }
            } catch (e) {
              console.warn('fallback playSongById failed', e);
            }
          } catch (e) {
            console.warn('play click flow failed', e);
          } finally {
            try { setLoading(item, false); } catch (e) {}
          }
        })();
      }}>
      <View style={[localStyles.queueItem, isCurrentRow ? localStyles.currentRow : null]} key={item ?? `head_${index}`}>
        <View style={[localStyles.row, isCurrentRow ? localStyles.currentRowInner : null]}>
          {coverUrl ? (
            <Image source={{ uri: coverUrl }} style={localStyles.coverThumb} />
          ) : (
            <View style={[localStyles.coverThumb, { backgroundColor: 'rgba(255,255,255,0.02)' }]} />
          )}
          <View style={localStyles.meta}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {isCurrentRow ? <SoundIndicator isPlaying={playerStore.getLastIsPlaying() || localIsPlaying} /> : null}
              <AppText weight={'book'} style={[localStyles.songTitle, isCurrentRow ? localStyles.currentTitle : {}]} numberOfLines={1}>{displayTitle}</AppText>
            </View>
            <AppText style={localStyles.artistText} numberOfLines={1}>{displayArtists}</AppText>
          </View>

          <View style={localStyles.rightControl}>
              <Pressable onPress={async (e) => {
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

                // otherwise try to load and play. Fast path: try playback service window first
                setLoading(item ?? '', true);
                let playbackUrl: string | null = null;
                try {
                  const window = (user && user.id) ? await playbackService.current(user.id, 10, 10) : null;
                  const found = window?.items?.find((it: any) => it.item_id === item);
                  playbackUrl = found?.playback ?? null;
                } catch (e) {
                  // ignore
                }

                if (playbackUrl) {
                  try {
                    await playerStore.createOrLoad(item!, playbackUrl, true, true);
                    if (!playerStore.sound) {
                      // fallback if createOrLoad didn't produce a sound
                      const ok = await playerStore.playSongById(item!);
                      if (!ok) throw new Error('fallback playSongById failed');
                    }
                    if (setCurrentSongId) setCurrentSongId(item);
                    setIsPlaying(true);
                    return;
                  } catch (e) {
                    console.warn('head: createOrLoad with catalog playback failed', e);
                    playbackUrl = null;
                  }
                }

                // fallback: try playback service window
                try {
                  let pos: number | undefined = undefined;
                  try { const s: any = await playerStore.getStatusAsync(); if (s && s.positionMillis != null) pos = s.positionMillis; } catch (ee) {}
                  if (user && user.id) await playbackService.setCurrent(user.id, { song_id: item!, position_ms: pos ?? null });
                } catch (e) {}
                try {
                  const window = (user && user.id) ? await playbackService.current(user.id, 10, 10) : null;
                  const found = window?.items?.find((it: any) => it.item_id === item);
                  playbackUrl = found?.playback ?? null;
                } catch (e) {}

                if (playbackUrl) {
                  try {
                    await playerStore.createOrLoad(item!, playbackUrl, true, true);
                    if (!playerStore.sound) {
                      const ok = await playerStore.playSongById(item!);
                      if (!ok) throw new Error('fallback playSongById failed');
                    }
                    if (setCurrentSongId) setCurrentSongId(item);
                    setIsPlaying(true);
                    return;
                  } catch (e) {
                    console.warn('head: createOrLoad with playbackService current failed', e);
                  }
                }

                // last resort: use playSongById
                try {
                  const ok = await playerStore.playSongById(item!);
                  if (ok) {
                    if (setCurrentSongId) setCurrentSongId(item);
                    setIsPlaying(true);
                    return;
                  }
                } catch (e) {
                  console.warn('head fallback playSongById failed', e);
                }
              } catch (e) { console.warn('head play/pause failed', e); } finally { try { setLoading(item ?? '', false); } catch (e) {} }
            }} style={localStyles.playIconContainer}>
                {/* show pause if currently playing */}
                {isLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Feather name={(playerStore.currentSongId === item && (playerStore.getLastIsPlaying() || localIsPlaying)) ? 'pause' : 'play'} size={18} color="#fff" />
                )}
            </Pressable>
          </View>
        </View>
      </View>
        </Pressable>
      );
  };

  // render item for the tail list
  const renderTailItem = ({ item, index }: any) => {
    const s = songsById[item] ?? songs[index] ?? null;
    const sAny: any = s ?? {};
    const displayTitle: string = sAny?.title ?? sAny?.name ?? item;
    const artistsArr = sAny?.artists_names ?? sAny?.artists ?? [];
    const displayArtists: string = Array.isArray(artistsArr) ? artistsArr.join(', ') : (artistsArr || '');
    const coverUrl = sAny?.cover_url ?? sAny?.image_url ?? null;
    // item is part of tail; it's never the current/playing track in this list
    const isCurrent = false;

    return (
      <Pressable onPress={() => handleTailPress(item)}>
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
              <Pressable onPress={async (e:any) => {
                try { e?.stopPropagation?.(); } catch (er) {}
                try {
                  if (playerStore.sound && playerStore.currentSongId === item) {
                    const status = await playerStore.getStatusAsync();
                    const playing = !!(status as any)?.isPlaying;
                    if (playing) { await playerStore.pause(); setIsPlaying(false); } else { await playerStore.play(); setIsPlaying(true); }
                    return;
                  }
                  let playbackUrl: string | null = null;
                  try { const window = (user && user.id) ? await playbackService.current(user.id, 10, 10) : null; const found = window?.items?.find((it: any) => it.item_id === item); if (found) playbackUrl = found.playback ?? null; } catch (e) {}
                  if (!playbackUrl) { try { const window = (user && user.id) ? await playbackService.current(user.id, 10, 10) : null; const found = window?.items?.find((it: any) => it.item_id === item); playbackUrl = found?.playback ?? null; } catch (e) {} }
                  if (!playbackUrl) return;
                  await playerStore.createOrLoad(item, playbackUrl, true, true);
                  if (setCurrentSongId) setCurrentSongId(item);
                  setIsPlaying(true);
                } catch (e) { console.warn('queue play/pause failed', e); }
              }} style={localStyles.playIconContainer}>
                <Feather name={(playerStore.currentSongId === item && (playerStore.sound ? true : false)) ? 'pause' : 'play'} size={18} color="#fff" />
              </Pressable>
            ) : (
              // No reorder handle anymore; keep a small placeholder so layout stays the same
              <View style={localStyles.reorderHandleTouchable} />
            )}
          </View>
        </View>
      </View>
      </Pressable>
    );
  };

  // extracted tail press handler to keep JSX clean
  const handleTailPress = async (item: string | null) => {
    if (!item) return;

    if (setCurrentSongId) setCurrentSongId(item);
    try { playerStore.setPlayingState(true); } catch (e) {}
    try { setIsPlaying(true); } catch (e) {}
    try { Haptics.selectionAsync(); } catch (e) {}
    try { setLoading(item, true); } catch (e) {}

    try {
      // Fast path: try catalog presigned URL
      let playbackUrl: string | null = null;
      try {
        const window = (user && user.id) ? await playbackService.current(user.id, 10, 10) : null;
        const found = window?.items?.find((it: any) => it.item_id === item);
        playbackUrl = found?.playback ?? null;
      } catch (e) {
        // ignore
      }

      if (playbackUrl) {
        try {
          try { await playerStore.unload(); } catch (e) {}
          await playerStore.createOrLoad(item, playbackUrl, true, true);
          try { const s = await playerStore.getStatusAsync(); if (!(s as any)?.isPlaying) await playerStore.play(); } catch (ee) {}
          setIsPlaying(true);
          try {
            const md = await fetchSongMetadata(item).catch(() => null);
            if (md) playerStore.setMetadata({ title: md?.title ?? null, artist: md?.artist ?? null, coverUrl: md?.coverUrl ?? null });
          } catch (e) {}
          if (setCurrentSongId) setCurrentSongId(item);
          try {
            let pos: number | undefined = undefined;
            try { const s: any = await playerStore.getStatusAsync(); if (s && s.positionMillis != null) pos = s.positionMillis; } catch (ee) {}
            if (user && user.id) await playbackService.setCurrent(user.id, { song_id: item, position_ms: pos ?? null });
          } catch (e) {}
          return;
        } catch (e) {
          console.warn('tail: createOrLoad with catalog playback failed', e);
          playbackUrl = null;
        }
      }

      // fallback: ask server for a playback URL (non-mutating current window)
      try {
        let pos: number | undefined = undefined;
        try { const s: any = await playerStore.getStatusAsync(); if (s && s.positionMillis != null) pos = s.positionMillis; } catch (ee) {}
        if (user && user.id) await playbackService.setCurrent(user.id, { song_id: item, position_ms: pos ?? null });
      } catch (e) {}

      try {
        const window = (user && user.id) ? await playbackService.current(user.id, 10, 10) : null;
        const found = window?.items?.find((it: any) => it.item_id === item);
        playbackUrl = found?.playback ?? null;
      } catch (e) {}

      if (playbackUrl) {
        try {
          try { await playerStore.unload(); } catch (e) {}
          await playerStore.createOrLoad(item!, playbackUrl, true, true);
          try { const s = await playerStore.getStatusAsync(); if (!(s as any)?.isPlaying) await playerStore.play(); } catch (ee) {}
          setIsPlaying(true);
          try {
            const md = await fetchSongMetadata(item).catch(() => null);
            if (md) playerStore.setMetadata({ title: md?.title ?? null, artist: md?.artist ?? null, coverUrl: md?.coverUrl ?? null });
          } catch (e) {}
          if (setCurrentSongId) setCurrentSongId(item);
          return;
        } catch (e) {
          console.warn('tail: createOrLoad with playbackService current failed', e);
        }
      }

      // last-resort fallback: load via playbackService through playerStore
      try {
        const ok = await playerStore.playSongById(item);
        if (ok) {
          if (setCurrentSongId) setCurrentSongId(item);
          setIsPlaying(true);
          return;
        }
      } catch (e) {
        console.warn('tail: playSongById fallback failed', e);
      }

    } catch (e) {
      console.warn('tail press flow failed', e);
    } finally {
      try { setLoading(item, false); } catch (e) {}
    }
  };

  return (
    <>
      {/* Head (current song) */}
      {headId ? renderRow(headId, null, true) : null}

    <FlatList
  data={tail}
  scrollEnabled={!!isExpanded}
  nestedScrollEnabled={true}
  // ensure last items can scroll above any bottom overlays (player bar / safe area)
  contentContainerStyle={{ paddingBottom: 220 }}
  keyExtractor={(id: string, index: number) => {
    // Guard against undefined/null ids — fallback to index-based key
    try {
      if (id == null || id === '') return `idx_${index}`;
      return String(id);
    } catch (e) {
      return `idx_${index}`;
    }
  }}
  renderItem={renderTailItem}
      // track scroll to coordinate gestures with parent sheet
      onScroll={(e: any) => {
        try {
          const y = e?.nativeEvent?.contentOffset?.y ?? 0;
          // dev log: confirm inner list scroll events
          // console.debug('QueueDraggableList onScroll', { y });
          setScrollOffset(y);
        } catch (e) {}
      }}
      onScrollBeginDrag={() => {
        // when the user starts scrolling, ensure parent pan is disabled so
        // the inner list receives the gesture
        try { setPanEnabled && setPanEnabled(false); } catch (e) {}
      }}
      onScrollEndDrag={() => {
        // when scroll ends and we're at top, re-enable parent pan so
        // downward drags can collapse the sheet
        try { if (scrollOffset <= 0) setPanEnabled && setPanEnabled(true); } catch (e) {}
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
  ,
  soundContainer: { flexDirection: 'row', alignItems: 'flex-end', marginRight: 8 },
  soundDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: COLORS.secondary, marginHorizontal: 2 }
});
