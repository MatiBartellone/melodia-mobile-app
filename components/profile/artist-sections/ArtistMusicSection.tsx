import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { Feather, Octicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { Share } from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import ArtistSummaryCard from "./ArtistSummaryCard";
import { catalogService } from "@/services/catalogService";
import usersService from "@/services/usersService";
import { recommendationsService } from "@/services/recommendationsService";
import type { Song } from "@/types/song";
import type { Collection } from "@/types/collection";
import { playlistService } from "@/services/playlistService";
import { router } from "expo-router";
import { usePlayerManager } from "@/hooks/usePlayerManager";
import { usePlaylists } from "@/context/playlist-context";
import { isSongBlocked } from "@/utils/songValidation";
import { orchestratorService } from "@/services/orchestratorService";
import SimpleToast from "@/components/toasts/SimpleToast";
import { useUser } from "@/context/user-context";
import EqualizerBars from "@/components/ui/EqualizerBars";
import SongOptionsModal from "@/components/modals/SongOptionsModal";
import SongSkeleton from "@/components/skeletons/SongSkeleton";
import AlbumSkeleton from "@/components/skeletons/AlbumSkeleton";

function formatDuration(ms: number) {
  if (!ms || isNaN(ms)) return "0:00";
  const totalSeconds = Math.floor(ms / 1000);
  const min = Math.floor(totalSeconds / 60);
  const sec = (totalSeconds % 60).toString().padStart(2, "0");
  return `${min}:${sec}`;
}

interface ModalState {
  playlistsVisible: boolean;
  createPlaylistVisible: boolean;
  shareVisible: boolean;
  selectedSong: Song | null;
}

export interface ArtistMusicSectionProps {
  user: any;
  isOwnProfile?: boolean;
  onSeeMorePress?: () => void;
  popularSongs?: Song[];
  playCountMap?: Record<string, number>;
  artistRanking?: number | undefined;
  onFollowPress?: () => void;
  currentSongId?: string | null;
  isPlaying?: boolean;
  modalState: ModalState;
  setModalState: React.Dispatch<React.SetStateAction<ModalState>>;
  isLoadingSongs?: boolean;
}

export function ArtistMusicSection(props: ArtistMusicSectionProps) {
  const {
    user,
    isOwnProfile = false,
    onSeeMorePress,
    popularSongs: popularSongsProp,
    artistRanking,
    onFollowPress,
    currentSongId,
    isPlaying = false,
    modalState,
    setModalState,
    isLoadingSongs = false,
  } = props;
  const { user: currentUser } = useUser();
  const [isPopularExpanded, setIsPopularExpanded] = useState(false);
  const { addLikedSong, removeLikedSong, isLikedSong, refreshLikedSongs } =
    usePlaylists();
  const [likedSongsByArtist, setLikedSongsByArtist] = useState<Song[]>([]);
  const [isOptionsModalVisible, setIsOptionsModalVisible] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [toastMessage, setToastMessage] = useState("");
  const [showToast, setShowToast] = useState(false);
  
  const MELODIA_WEB_URL = process.env.EXPO_PUBLIC_MELODIA_WEB_URL || "https://melodia-is2.vercel.app";
  const MELODIA_SONG_REDIRECTION_WEB_URL = MELODIA_WEB_URL + "/open/collection/";
  const METRICS_URL = process.env.EXPO_PUBLIC_API_GATEWAY_URL + '/metrics';
  const [popularSongs, setPopularSongs] = useState<Song[]>(
    popularSongsProp || []
  );
  const [discography, setDiscography] = useState<Collection[]>([]);
  const [collabs, setCollabs] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [artistPick, setArtistPick] = useState<Collection | null>(null);
  const [artistPickMsg, setArtistPickMsg] = useState<string | null>(null);
  const [similarArtists, setSimilarArtists] = useState<any[]>([]);
  const [loadingSimilarArtists, setLoadingSimilarArtists] = useState(true);
  const player = usePlayerManager();

  useEffect(() => {
    setPopularSongs(popularSongsProp || []);
  }, [popularSongsProp]);

  const sortByPublishedDesc = (arr: Collection[]) =>
    [...arr].sort((a, b) => {
      const ta = Date.parse(a.published_at ?? "") || 0;
      const tb = Date.parse(b.published_at ?? "") || 0;
      return tb - ta;
    });

  const fetchAllData = useCallback(async () => {
    setLoading(true);

    try {
      // Lanzar todos los requests en paralelo
      const [collectionsResult, likedSongs, pickData] = await Promise.all([
        (async () => {
          const result = await catalogService.getCollectionsByArtist(
            user.id,
            "Publicado|Programado"
          );
          return result || [];
        })(),
        (async () => {
          const result = await playlistService.getLikedSongsByArtist(user.id);
          return result;
        })(),
        (async () => {
          const result = await catalogService.getArtistPick(user.id);
          return result;
        })(),
      ]);

      const own: Collection[] = [];
      const collabsList: Collection[] = [];

      for (const col of collectionsResult) {
        if (Array.isArray(col.artists_ids) && col.artists_ids[0] === user.id) {
          own.push(col);
        } else {
          collabsList.push(col);
        }
      }

      // Separar programadas y publicadas
      const scheduledSorted = sortByPublishedDesc(
        own.filter((c) => c.state?.toLowerCase() === "programado")
      );
      const publishedSorted = sortByPublishedDesc(
        own.filter((c) => c.state?.toLowerCase() === "publicado")
      );

      // Mezclar programadas primero
      setDiscography([...scheduledSorted, ...publishedSorted]);
      setCollabs(sortByPublishedDesc(collabsList));
      setLikedSongsByArtist(likedSongs);

      if (pickData?.collection_id) {
        try {
          const collection = await catalogService.getCollectionById(
            pickData.collection_id
          );
          setArtistPick(collection);
          setArtistPickMsg(pickData.message ?? null);
        } catch (err) {
          setArtistPick(null);
          setArtistPickMsg(null);
        }
      } else {
        setArtistPick(null);
        setArtistPickMsg(null);
      }
    } catch (error) {
      setDiscography([]);
      setCollabs([]);
      setLikedSongsByArtist([]);
      setArtistPick(null);
      setArtistPickMsg(null);
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const fetchSimilarArtists = useCallback(async () => {
    setLoadingSimilarArtists(true);
    try {
      // Obtener IDs de artistas similares
      const similarArtistsData = await catalogService.getAristsSimilarByArtist(user.id);
      console.log('DEBUG - Similar Artists Response:', JSON.stringify(similarArtistsData, null, 2));
      
      if (!similarArtistsData || similarArtistsData.length === 0) {
        setSimilarArtists([]);
        setLoadingSimilarArtists(false);
        return;
      }

      // Crear skeletons inicialmente
      const skeletons = similarArtistsData.map((item: any) => ({
        id: item.id,
        similarity: item.similarity,
        loading: true,
        name: undefined,
        profilePhoto: undefined,
      }));
      setSimilarArtists(skeletons);

      // Obtener datos de cada artista
      const artistsWithData = await Promise.all(
        similarArtistsData.map(async (item: any) => {
          try {
            const userData = await usersService.fetchUserById(item.artist_id);
            return {
              id: item.artist_id,
              similarity: item.similarity,
              loading: false,
              name: userData.username || userData.displayName || 'Artista',
              profilePhoto: userData.profilePhoto,
              error: false,
            };
          } catch (error) {
            console.error(`Error fetching artist ${item.artist_id}:`, error);
            // Retornar null para filtrar después
            return null;
          }
        })
      );

      // Filtrar artistas que no se pudieron cargar
      const validArtists = artistsWithData.filter((artist) => artist !== null);
      setSimilarArtists(validArtists);
    } catch (error) {
      console.error('Error fetching similar artists:', error);
      setSimilarArtists([]);
    } finally {
      setLoadingSimilarArtists(false);
    }
  }, [user.id]);

  useEffect(() => {
    fetchSimilarArtists();
  }, [fetchSimilarArtists]);

  const latestPublishedId = discography.find(
    (c) => c.state?.toLowerCase() === "publicado"
  )?.id;

  const openOptionsModal = (song: Song) => {
    setModalState(prev => ({ ...prev, selectedSong: song }));
    setIsOptionsModalVisible(true);
  };

  const closeOptionsModal = () => {
    setIsOptionsModalVisible(false);
    setModalState(prev => ({ ...prev, selectedSong: null }));
  };

  const handleLikeToggle = async (song: Song) => {
    try {
      if (isLikedSong(song.id)) {
        removeLikedSong(song.id);
      } else {
        addLikedSong(song.id, user);
      }

      // Forzar la actualización del estado global.
      await refreshLikedSongs();

      const likedSongs = await playlistService.getLikedSongsByArtist(user.id);
      setLikedSongsByArtist(likedSongs);
    } catch (error) {
      console.error("Error updating like status:", error);
    }
  };

  const handleShareSongCopyLink = async () => {
    if (!modalState.selectedSong) return;
    const link = MELODIA_SONG_REDIRECTION_WEB_URL + modalState.selectedSong.collection_id;
    await Clipboard.setStringAsync(link);
    setToastMessage("Enlace copiado al portapapeles");
    setShowToast(true);
  };

  const handleShareSongOnExternalApp = async () => {
    if (!modalState.selectedSong || !currentUser) return;
    const link = MELODIA_SONG_REDIRECTION_WEB_URL + modalState.selectedSong.collection_id;
    const songTitle = modalState.selectedSong.title || "Canción en Melodía";
    
    try {
      const result = await Share.share({
        message: `Escuchá esta canción: ${songTitle}\n${link}`,
        title: songTitle
      });

      if (result.action === Share.sharedAction) {
        setToastMessage("Compartida recientemente");
        setShowToast(true);
        
        const taskPayload = {
          endpoint: `${METRICS_URL}/share-song`,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          payload: {
            user_id: currentUser.id,
            song_id: modalState.selectedSong.id,
            region: currentUser.country || 'AR',
          },
          max_attempts: 3,
          timeout: 30,
        };
        await orchestratorService.enqueueTask(taskPayload);
      }
    } catch (error: any) {
      await Clipboard.setStringAsync(link);
      setToastMessage("Enlace copiado al portapapeles");
      setShowToast(true);
    }
  };

  const handleShareSong = () => {
    if (!modalState.selectedSong) return;
    closeOptionsModal();
    setTimeout(() => setModalState(prev => ({ ...prev, shareVisible: true })), 300);
  };

  const handleShareWithFriend = (friendId: string) => {
    console.log("Compartir canción con amigo ID:", friendId);
    setToastMessage("Funcionalidad de compartir con amigos próximamente");
    setShowToast(true);
  };

  const handleAddToPlaylist = () => {
    if (!modalState.selectedSong) return;
    closeOptionsModal();
    setTimeout(() => setModalState(prev => ({ ...prev, playlistsVisible: true })), 300);
  };

  const handleLikeToggleFromModal = async () => {
    if (!modalState.selectedSong) return;
    closeOptionsModal();
    await handleLikeToggle(modalState.selectedSong);
  };

  const handleAddToQueue = async () => {
    if (!modalState.selectedSong) return;
    closeOptionsModal();
    try {
      await player.addToQueue(modalState.selectedSong.id, `artista ${user.username || ''}`.trim());
      setToastMessage("Canción agregada a la cola");
      setShowToast(true);
    } catch (e) {
      console.warn("Add to queue failed", e);
      setToastMessage("Error al agregar a la cola");
      setShowToast(true);
    }
  };

  const handleGoToAlbum = () => {
    if (!modalState.selectedSong?.collection_id) return;
    closeOptionsModal();
    router.push({
      pathname: "/(tabs)/collection/[collection_id]",
      params: { collection_id: modalState.selectedSong.collection_id },
    });
  };


  const handleGoToRadio = async () => {
    if (!modalState.selectedSong) return;
    
    try {
      closeOptionsModal();
      
      const source = `radio de ${modalState.selectedSong.title}`;
      const currentState = player.getState();
      const isAlreadyPlaying = currentState?.currentSongId === modalState.selectedSong.id && currentState?.isPlaying;
      
      // 1. Generar la radio en background
      const radioData = await recommendationsService.createSongRadio(modalState.selectedSong.id, 50);
      
      // 2. Configurar la cola dependiendo del estado actual
      if (isAlreadyPlaying) {
        // Si ya está sonando, solo actualizar la cola sin interrumpir
        await player.clearQueueFromCurrent();
        
        for (const songId of radioData.song_ids) {
          await player.addToQueue(songId, source);
        }
        
        // Actualizar el contexto DESPUÉS de cargar la cola para evitar que el backend lo sobrescriba
        player.updateSource(source);
      } else {
        // Si no está sonando, cargar y reproducir
        await player.loadQueue([modalState.selectedSong.id], 0, source);
        await player.play();
        
        // Luego agregar el resto de la radio
        if (radioData.song_ids.length > 0) {
          await player.clearQueueFromCurrent();
          
          for (const songId of radioData.song_ids) {
            await player.addToQueue(songId, source);
          }
        }
      }
      
    } catch (error: any) {
      console.error("Error creating song radio:", error);
      setToastMessage(error.message || "Error al crear la radio");
      setShowToast(true);
    }
  };

  const handleCreatePlaylist = async (newPlaylistName: string) => {
    try {
      const newPlaylist = await playlistService.createPlaylist(newPlaylistName);
      // If we had addPlaylist from context, we'd call it here
      setNewPlaylistName("");
      setToastMessage("Playlist creada exitosamente");
      setShowToast(true);
    } catch (error: any) {
      console.error("Error creando playlist:", error);
      setToastMessage(error.message || "Error al crear playlist");
      setShowToast(true);
    } finally {
      setModalState(prev => ({ ...prev, createPlaylistVisible: false }));
    }
  };



  // Reproducir una canción al hacer click
  const handlePlaySong = async (song: Song) => {
    try {
      if (player.isReady) {
        await player.playSongById(song.id, `artista ${user.username || ''}`.trim());
      } else {
        console.warn("ArtistMusicSection: PlayerManager not ready");
      }
    } catch (err) {
      console.warn("Play song failed", err);
    }
  };

  // Render de cada canción
  const renderSongItem = (
    song: Song | any,
    index: number,
    showIndex: boolean = true,
    isLastVisible: boolean = false
  ) => {
    const isBlocked = isSongBlocked(song, currentUser.country);
    const isCurrentSong = currentSongId === song.id;
    
    return (
      <TouchableOpacity
        key={song.id || index}
        onPress={() => !isBlocked && handlePlaySong(song)}
        style={[
          styles.songItem, 
          isLastVisible && styles.songItemFading,
          isBlocked && styles.songItemBlocked
        ]}
        disabled={isBlocked}
      >
        {showIndex && (
          <View style={styles.songIndexContainer}>
            {isCurrentSong ? (
              <EqualizerBars 
                isPlaying={isPlaying} 
                color={COLORS.secondary} 
                size={16} 
              />
            ) : (
              <AppText style={[styles.songIndex, isBlocked && styles.textBlocked]}>
                {index + 1}
              </AppText>
            )}
          </View>
        )}
        <View style={styles.songCover}>
          {song.cover_url ? (
            <Image 
              source={{ uri: song.cover_url }} 
              style={[styles.coverImage, isBlocked && styles.imageBlocked]} 
            />
          ) : (
            <View style={[styles.placeholderCover, isBlocked && styles.placeholderBlocked]} />
          )}
        </View>
        <View style={styles.songInfo}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <AppText 
              weight="medium" 
              style={[
                styles.songTitle, 
                isBlocked && styles.textBlocked,
                isCurrentSong && styles.songTitlePlaying,
                { flexShrink: 1 } // Allow text to shrink if needed
              ]}
              numberOfLines={1}
            >
              {song.title}
            </AppText>
            {song.has_video && (
              <MaterialCommunityIcons name="video" size={16} color={COLORS.secondary} style={{ marginLeft: 6 }} />
            )}
          </View>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            {props.playCountMap && props.playCountMap[song.id] !== undefined && (
              <AppText style={[styles.songPlays, isBlocked && styles.textBlocked]}>
                {props.playCountMap[song.id].toLocaleString()} reproducciones
              </AppText>
            )}
            {/* Separador punto si hay ambos */}
            {props.playCountMap &&
              props.playCountMap[song.id] !== undefined &&
              song.duration_ms && (
                <AppText style={[styles.songPlays, isBlocked && styles.textBlocked]}> · </AppText>
              )}
            {song.duration_ms && (
              <AppText style={[styles.songPlays, isBlocked && styles.textBlocked]}>
                {formatDuration(song.duration_ms)}
              </AppText>
            )}
          </View>
        </View>
        {isLikedSong(song.id) && (
          <Octicons
            name="check-circle-fill"
            size={20}
            color={isBlocked ? "#555" : COLORS.textPrimary}
            style={{ marginRight: 8 }}
          />
        )}
        <TouchableOpacity
          style={styles.moreButton}
          onPress={() => !isBlocked && openOptionsModal(song)}
          disabled={isBlocked}
        >
          <Feather 
            name="more-vertical" 
            size={20} 
            color={isBlocked ? "#555" : COLORS.textSecondary} 
          />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const artistPickSection = () => {
    setArtistPick(null);
    setArtistPickMsg(null);
    router.push(`/artist/${user.id}/artist-pick`);
  };

  const togglePopularSongs = () => {
    setIsPopularExpanded(!isPopularExpanded);
  };

  const getVisiblePopularSongs = () => {
    if (isPopularExpanded) {
      return popularSongs.slice(0, 10);
    }
    return popularSongs.slice(0, 5);
  };

  const renderLikedSongsSection = () => (
    <TouchableOpacity
      style={styles.likedSongsContainer}
      onPress={() =>
        router.push({
          pathname: "/artist/[artist_id]/liked-songs",
          params: {
            artist_id: user.id,
            user: JSON.stringify(user),
            likedSongs: JSON.stringify(likedSongsByArtist),
          },
        })
      }
    >
      <View style={styles.likedSongsContent}>
        <View style={styles.likedSongsAvatarContainer}>
          <View style={styles.likedSongsAvatar}>
            {user.profilePhoto ? (
              <Image
                source={{ uri: user.profilePhoto }}
                style={styles.likedSongsAvatarImage}
              />
            ) : (
              <View style={styles.likedSongsAvatarPlaceholder} />
            )}
          </View>
          <View style={styles.heartIcon}>
            <Feather name="heart" size={12} color="#fff" />
          </View>
        </View>

        <View style={styles.likedSongsInfo}>
          <AppText weight="medium" style={styles.likedSongsTitle}>
            Tus me gusta
          </AppText>
          <AppText style={styles.likedSongsSubtitle}>
            {likedSongsByArtist.length} canciones · {user.username}
          </AppText>
        </View>

        <View style={styles.likedSongsArrow}>
          <Feather
            name="chevron-right"
            size={24}
            color={COLORS.textSecondary}
          />
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderAlbumItem = (album: Collection, index: number) => {
    const isScheduled = album.state?.toLowerCase() === "programado";
    let launchLabel = "";
    if (isScheduled && album.scheduled_date) {
      const dt = new Date(album.scheduled_date);
      const day = dt.getDate().toString().padStart(2, "0");
      const month = dt.toLocaleString("es-ES", { month: "short" });
      launchLabel = `Lanzamiento ${day} ${
        month.charAt(0).toUpperCase() + month.slice(1)
      }`;
    }

    return (
      <TouchableOpacity
        key={album.id}
        style={styles.albumItem}
        onPress={() =>
          router.push({
            pathname: "/(tabs)/collection/[collection_id]",
            params: {
              collection_id: album.id,
              from: `/(tabs-alt)/user/${user.id}`,
              is_scheduled:
                album.state?.toLowerCase() === "programado" ? "true" : "false",
            },
          })
        }
      >
        <View style={styles.albumCover}>
          {album.cover_url ? (
            <Image
              source={{ uri: album.cover_url }}
              style={styles.coverImage}
            />
          ) : (
            <View style={styles.placeholderCover} />
          )}
        </View>
        <View style={styles.albumInfo}>
          {/* Badge solo en el primer álbum */}
          {!isScheduled && album.id === latestPublishedId && (
            <View style={styles.badge}>
              <AppText style={styles.badgeText}>Último lanzamiento</AppText>
            </View>
          )}
          {/* Badge de lanzamiento programado */}
          {isScheduled && (
            <View style={styles.scheduledBadgeRow}>
              <Feather
                name="calendar"
                size={16}
                color={COLORS.textSecondary}
                style={{ marginRight: 4 }}
              />
              <AppText style={styles.badgeText}>{launchLabel}</AppText>
            </View>
          )}
          <AppText weight="medium" style={styles.albumTitle}>
            {album.title}
          </AppText>
          <View style={styles.albumDetailsRow}>
            <AppText style={styles.albumType}>
              {album.type.charAt(0).toUpperCase() + album.type.slice(1)}
            </AppText>
            <AppText style={styles.albumYear}>
              ·{" "}
              {new Date(
                album.published_at ?? album.scheduled_date ?? ""
              ).getFullYear()}
            </AppText>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const getVisibleDiscography = () => {
    return discography.slice(0, 4);
  };

  const renderAppearsOnItem = (album: any) => (
    <TouchableOpacity
      key={album.id}
      style={styles.appearsOnItem}
      onPress={() =>
        router.push({
          pathname: "/(tabs)/collection/[collection_id]",
          params: {
            collection_id: album.id,
            is_scheduled:
              album.state.toLowerCase() === "programado" ? "true" : "false",
            from: `/(tabs-alt)/user/${user.id}`,
          },
        })
      }
    >
      <View style={styles.appearsOnCover}>
        {album.cover_url ? (
          <Image
            source={{ uri: album.cover_url }}
            style={styles.appearsOnCoverImage}
          />
        ) : (
          <View style={styles.appearsOnCoverPlaceholder} />
        )}
      </View>
      <AppText weight="bold" style={styles.appearsOnTitle} numberOfLines={2}>
        {album.title}
      </AppText>
      <AppText
        style={{ fontSize: 14, color: COLORS.textSecondary, marginBottom: 4 }}
        numberOfLines={2}
      >
        {album.type} ·
        {album.published_at
          ? ` ${new Date(album.published_at).getFullYear()}`
          : ""}
      </AppText>
      <AppText style={styles.appearsOnArtist} numberOfLines={1}>
        {album.artists_names[0]}
      </AppText>
    </TouchableOpacity>
  );

  const renderSimilarArtistItem = (artist: any) => {
    if (artist.loading) {
      // Skeleton mientras se carga
      return (
        <View key={artist.id} style={styles.similarArtistItem}>
          <View style={[styles.similarArtistAvatar, { backgroundColor: COLORS.surface }]}>
            <ActivityIndicator size="small" color={COLORS.textSecondary} />
          </View>
          <View style={{ width: 100, height: 16, backgroundColor: COLORS.surface, borderRadius: 4, marginTop: 8 }} />
        </View>
      );
    }

    const initial = artist.name?.charAt(0).toUpperCase() || '?';

    return (
      <TouchableOpacity 
        key={artist.id} 
        style={styles.similarArtistItem}
        onPress={() => router.push(`/(tabs-alt)/user/${artist.id}`)}
      >
        <View style={styles.similarArtistAvatar}>
          {artist.profilePhoto ? (
            <Image
              source={{ uri: artist.profilePhoto }}
              style={styles.similarArtistAvatarImage}
            />
          ) : (
            <View style={styles.similarArtistAvatarPlaceholder}>
              <AppText weight="bold" style={styles.similarArtistInitial}>
                {initial}
              </AppText>
            </View>
          )}
        </View>
        <AppText
          weight="medium"
          style={styles.similarArtistName}
          numberOfLines={1}
        >
          {artist.name}
        </AppText>
      </TouchableOpacity>
    );
  };

  const hasMorePopularSongs = popularSongs.length > 5;

  return (
    <View style={styles.container}>
      {/* Popular */}
      {(popularSongs.length > 0 || isLoadingSongs) && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText weight="bold" style={styles.sectionTitle}>
              Populares
            </AppText>
          </View>

          {isLoadingSongs ? (
            // Render 5 skeletons
            Array.from({ length: 5 }).map((_, index) => (
              <SongSkeleton key={`skeleton-${index}`} />
            ))
          ) : (
            getVisiblePopularSongs().map((song, index) => {
              const isLastVisible =
                !isPopularExpanded && index === 4 && hasMorePopularSongs;
              return renderSongItem(song, index, true, isLastVisible);
            })
          )}

          {hasMorePopularSongs && (
            <TouchableOpacity
              style={styles.toggleButton}
              onPress={togglePopularSongs}
            >
              <AppText style={styles.toggleButtonText}>
                {isPopularExpanded ? "Ver menos" : "Ver más"}
              </AppText>
            </TouchableOpacity>
          )}
        </View>
      )}
      {/* Liked Songs */}
      {likedSongsByArtist.length > 0 && (
        <View style={styles.section}>{renderLikedSongsSection()}</View>
      )}
      {/* Artist Pick */}
      {artistPick && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText weight="bold" style={styles.artistPickTitle}>
              Selección del artista
            </AppText>
            {isOwnProfile && (
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <TouchableOpacity
                  style={styles.artistPickUpdateButton}
                  onPress={() => artistPickSection()}
                >
                  <Feather name="edit" size={18} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.artistPickDeleteButton}
                  onPress={async () => {
                    try {
                      await catalogService.deleteArtistPick(user.id);
                      setArtistPick(null);
                      setArtistPickMsg(null);
                    } catch (err) {
                      console.error("Error deleting artist pick:", err);
                    }
                  }}
                >
                  <Feather name="x" size={18} color="#fff" />
                </TouchableOpacity>
              </View>
            )}
          </View>

          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/(tabs)/collection/[collection_id]",
                params: {
                  collection_id: artistPick.id,
                  from: `/(tabs-alt)/user/${user.id}`,
                  is_scheduled: artistPick.state.toLowerCase() === "programado" ? "true" : "false",
                },
              })
            }
          >
            <View style={styles.artistPickRow}>
              {/* Cover de la colección */}
              <View style={styles.artistPickCover}>
                {artistPick.cover_url ? (
                  <Image
                    source={{ uri: artistPick.cover_url }}
                    style={styles.coverImage}
                  />
                ) : (
                  <View style={styles.placeholderCover} />
                )}
              </View>
              {/* Icono del artista y mensaje */}
              <View style={styles.artistPickInfo}>
                <View style={styles.artistPickMessageRow}>
                  <View
                    style={[
                      styles.artistPickMessageBox,
                      {
                        backgroundColor: artistPickMsg ? "#fff" : "transparent",
                      },
                    ]}
                  >
                    <View style={styles.artistPickAvatarInline}>
                      {user.profilePhoto ? (
                        <Image
                          source={{ uri: user.profilePhoto }}
                          style={styles.artistPickAvatarImage}
                        />
                      ) : (
                        <View style={styles.artistPickAvatarPlaceholder} />
                      )}
                    </View>
                    <AppText
                      style={[
                        styles.artistPickMessage,
                        {
                          color: artistPickMsg
                            ? COLORS.background
                            : COLORS.textPrimary,
                        },
                      ]}
                    >
                      {artistPickMsg
                        ? artistPickMsg
                        : `Publicado por ${user.username}`}
                    </AppText>
                  </View>
                </View>
                {/* Nombre de la colección */}
                <AppText
                  weight="medium"
                  style={styles.artistPickCollectionTitle}
                >
                  {artistPick.title}
                </AppText>
                {/* Tipo, año y último lanzamiento (si corresponde) */}
                <View style={styles.artistPickDetailsRow}>
                  <AppText style={styles.artistPickType}>
                    {artistPick.type.charAt(0).toUpperCase() +
                      artistPick.type.slice(1)}
                  </AppText>
                  <AppText style={styles.artistPickYear}>
                    · {new Date(artistPick.created_at).getFullYear()}
                  </AppText>
                  {discography.length > 0 && (
                    <AppText style={styles.artistPickYear}>
                      <AppText weight="medium">
                        {artistPick.state?.toLowerCase() === "programado"
                          ? " · En camino"
                          : artistPick.id === latestPublishedId
                          ? " · Último lanzamiento"
                          : ""}
                      </AppText>
                    </AppText>
                  )}
                </View>
              </View>
            </View>
          </TouchableOpacity>
        </View>
      )}
      {/* Discography */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <AppText weight="bold" style={styles.sectionTitle}>
            Discografía
          </AppText>
          {isOwnProfile && discography.length > 0 && !artistPick && (
            <TouchableOpacity
              style={styles.chooseFeaturedButton}
              onPress={() => artistPickSection()}
            >
              <AppText style={styles.chooseFeaturedButtonText}>
                Elegir destacado
              </AppText>
            </TouchableOpacity>
          )}
        </View>

        {loading ? (
          // Render 3 skeletons
          Array.from({ length: 3 }).map((_, index) => (
            <AlbumSkeleton key={`album-skeleton-${index}`} />
          ))
        ) : (
          <>
            {discography.length === 0 && (
              <View style={styles.emptyContainer}>
                <View style={styles.emptyContent}>
                  <AppText style={styles.emptyTitle}>
                    {isOwnProfile
                      ? "Aún no tienes canciones ni álbumes publicados"
                      : "Este artista aún no tiene canciones ni álbumes publicados"}
                  </AppText>
                  <AppText style={styles.emptySubtitle}>
                    {isOwnProfile
                      ? "Crea contenido para que tus fans puedan disfrutar de tu música"
                      : "Vuelve más tarde para ver si hay nuevo contenido disponible"}
                  </AppText>
                  {isOwnProfile && (
                    <TouchableOpacity
                      style={styles.addInfoButton}
                      onPress={() => {
                        router.push("/(tabs)/create");
                      }}
                    >
                      <AppText style={styles.addInfoButtonText}>
                        Crear contenido
                      </AppText>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}

            {getVisibleDiscography().map((album, idx) =>
              renderAlbumItem(album, idx)
            )}

            {discography.length > 0 && (
              <TouchableOpacity
                style={styles.discographyButton}
                onPress={() =>
                  router.push({
                    pathname: "/artist/[artist_id]/discography",
                    params: {
                      artist_id: user.id,
                      publishedDiscography: JSON.stringify(
                        discography.filter(
                          (c) => c.state?.toLowerCase() === "publicado"
                        )
                      ),
                      isOwnProfile: isOwnProfile ? "true" : "false",
                    },
                  })
                }
              >
                <AppText style={styles.discographyButtonText}>
                  Ver discografía
                </AppText>
              </TouchableOpacity>
            )}
          </>
        )}
      </View>
      {/* About */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <AppText weight="bold" style={styles.sectionTitle}>
            Información
          </AppText>
        </View>
        <ArtistSummaryCard
            user={user}
            isOwnProfile={isOwnProfile}
            onSeeMorePress={onSeeMorePress}
            artistRanking={artistRanking ?? undefined}
            onFollowPress={onFollowPress ?? (() => {})}
          />
      </View>
      {/* Appears On */}
      {(collabs.length > 0 || loading) && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText weight="bold" style={styles.sectionTitle}>
              Aparece en
            </AppText>
          </View>

          {loading ? (
            <View style={{ flexDirection: 'row' }}>
              {Array.from({ length: 3 }).map((_, index) => (
                <View key={`collab-skeleton-${index}`} style={{ marginRight: 16 }}>
                  <View style={{ width: 140, height: 140, backgroundColor: '#2A2A2A', borderRadius: 8, marginBottom: 8 }} />
                  <View style={{ width: 100, height: 16, backgroundColor: '#2A2A2A', borderRadius: 4, marginBottom: 4 }} />
                  <View style={{ width: 80, height: 12, backgroundColor: '#2A2A2A', borderRadius: 4 }} />
                </View>
              ))}
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.appearsOnScrollContainer}
              style={styles.appearsOnScroll}
            >
              {collabs.map(renderAppearsOnItem)}
            </ScrollView>
          )}
        </View>
      )}
      {/* Similar Artists */}
      {(similarArtists.length > 0 || loadingSimilarArtists) && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText weight="bold" style={styles.sectionTitle}>
              Artistas similares
            </AppText>
          </View>

          {loadingSimilarArtists && similarArtists.length === 0 ? (
            <ActivityIndicator size="small" color={COLORS.secondary} style={{ marginVertical: 20 }} />
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.similarArtistsScrollContainer}
              style={styles.similarArtistsScroll}
            >
              {similarArtists.map(renderSimilarArtistItem)}
            </ScrollView>
          )}
        </View>
      )}
      
      <SongOptionsModal
        visible={isOptionsModalVisible}
        onClose={closeOptionsModal}
        song={modalState.selectedSong}
        showGoToArtist={false}
        onShare={handleShareSong}
        onLike={handleLikeToggleFromModal}
        onAddToPlaylist={handleAddToPlaylist}
        onAddToQueue={handleAddToQueue}
        onGoToAlbum={handleGoToAlbum}
        onGoToRadio={handleGoToRadio}
        isLiked={modalState.selectedSong ? isLikedSong(modalState.selectedSong.id) : false}
      />
      
      <SimpleToast message={toastMessage} visible={showToast} bottom={150} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingBottom: 100,
  },
  section: {
    marginBottom: 32,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 22,
    color: COLORS.textPrimary,
  },
  showAllText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },

  // Song items
  songItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },
  songItemFading: {
    opacity: 0.5,
  },
  songIndexContainer: {
    width: 24,
    marginRight: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  songIndex: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  songCover: {
    width: 48,
    height: 48,
    marginRight: 12,
  },
  coverImage: {
    width: "100%",
    height: "100%",
    borderRadius: 4,
  },
  placeholderCover: {
    width: "100%",
    height: "100%",
    backgroundColor: COLORS.surface,
    borderRadius: 4,
  },
  songInfo: {
    flex: 1,
  },
  songTitle: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  songTitlePlaying: {
    color: COLORS.secondary,
  },
  songArtist: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  songPlays: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  moreButton: {
    padding: 8,
  },
  toggleButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 20,
    backgroundColor: "transparent",
    alignSelf: "center",
    marginTop: 0,
  },
  toggleButtonText: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },

  // Liked Songs
  likedSongsContainer: {
    marginHorizontal: 0,
  },
  likedSongsContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  likedSongsAvatarContainer: {
    position: "relative",
    marginRight: 12,
  },
  likedSongsAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: "hidden",
  },
  likedSongsAvatarImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  likedSongsAvatarPlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: COLORS.textSecondary,
  },
  heartIcon: {
    position: "absolute",
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.secondary,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: COLORS.background,
  },
  likedSongsInfo: {
    flex: 1,
  },
  likedSongsTitle: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  likedSongsSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  likedSongsArrow: {
    padding: 4,
  },

  // Artist Pick
  artistPickContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: 16,
  },
  artistPickDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 8,
  },

  // Album items - Discografía
  chooseFeaturedButton: {
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#fff",
    paddingVertical: 6,
    paddingHorizontal: 14,
    marginLeft: 8,
    alignSelf: "center",
  },
  chooseFeaturedButtonText: {
    color: "#fff",
    fontSize: 13,
    letterSpacing: 0.2,
  },
  albumItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },
  albumCover: {
    width: 80,
    height: 80,
    marginRight: 12,
  },
  albumInfo: {
    flex: 1,
  },
  albumTitle: {
    fontSize: 18,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  albumDetailsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  albumType: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginRight: 3,
  },
  albumYear: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  scheduledBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 2,
  },

  // Botón Ver discografía
  discographyButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 20,
    backgroundColor: "transparent",
    alignSelf: "center",
    marginTop: 12,
  },
  discographyButtonText: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },

  // About
  aboutText: {
    fontSize: 16,
    color: COLORS.textPrimary,
    lineHeight: 24,
  },

  // Appears On - Carrusel
  appearsOnScroll: {
    marginHorizontal: -16, // Compensar padding de section
  },
  appearsOnScrollContainer: {
    paddingHorizontal: 16,
    paddingRight: 32, // Padding extra al final
  },
  appearsOnItem: {
    width: 140,
    marginRight: 16,
  },
  appearsOnCover: {
    width: 140,
    height: 140,
    marginBottom: 8,
  },
  appearsOnCoverImage: {
    width: "100%",
    height: "100%",
    borderRadius: 8,
  },
  appearsOnCoverPlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: COLORS.surface,
    borderRadius: 8,
  },
  appearsOnTitle: {
    fontSize: 14,
    color: COLORS.textPrimary,
    marginBottom: 4,
    lineHeight: 18,
  },
  appearsOnArtist: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },

  // Similar Artists
  similarArtistsScroll: {
    marginHorizontal: -16,
  },
  similarArtistsScrollContainer: {
    paddingHorizontal: 8,
    paddingRight: 32, // Padding extra al final
  },
  similarArtistItem: {
    width: 160,
    alignItems: "center",
  },
  similarArtistAvatar: {
    width: 140,
    height: 140,
    borderRadius: 80,
    marginBottom: 12,
    overflow: "hidden",
  },
  similarArtistAvatarImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  similarArtistAvatarPlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: COLORS.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  similarArtistInitial: {
    fontSize: 48,
    color: COLORS.textPrimary,
  },
  similarArtistName: {
    fontSize: 16,
    color: COLORS.textPrimary,
    textAlign: "center",
    lineHeight: 20,
  },

  // Modal opciones
  divider: {
    height: 1,
    backgroundColor: COLORS.surface,
    marginVertical: 16,
  },
  modalContent: {
    padding: 16,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  modalCover: {
    width: 60,
    height: 60,
    borderRadius: 4,
    marginRight: 12,
  },
  modalInfo: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  modalArtist: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  modalOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  modalOptionText: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginLeft: 12, // Espacio entre el icono y el texto
  },

  emptyContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    marginHorizontal: 0,
    marginBottom: 24,
    padding: 24,
  },
  emptyContent: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 120,
  },
  emptyTitle: {
    fontSize: 18,
    color: COLORS.textPrimary,
    textAlign: "center",
    marginBottom: 8,
    fontWeight: "600",
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  addInfoButton: {
    marginTop: 10,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: COLORS.secondary,
    borderRadius: 20,
  },
  addInfoButtonText: {
    fontSize: 14,
    color: "#fff",
    fontWeight: "600",
  },
  artistPickButton: {
    marginTop: 12,
    alignSelf: "center",
    backgroundColor: COLORS.secondary,
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  artistPickButtonText: {
    color: "#fff",
    fontSize: 16,
  },
  artistPickTitle: {
    fontSize: 22,
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  artistPickRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  artistPickCover: {
    width: 80,
    height: 80,
    marginRight: 14,
  },
  artistPickInfo: {
    flex: 1,
    justifyContent: "flex-start",
  },
  artistPickMessageRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  artistPickAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    overflow: "hidden",
    marginRight: 8,
    backgroundColor: COLORS.surface,
  },
  artistPickAvatarImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },

  artistPickAvatarPlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: COLORS.textSecondary,
  },
  artistPickMessageBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 14,
    minHeight: 28,
    height: 28,
    paddingRight: 8,
    // El alto y radio igual al avatar
    // No padding vertical para que no haya espacio extra
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
  },
  artistPickAvatarInline: {
    width: 28,
    height: 28,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: COLORS.surface,
    marginRight: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  artistPickMessage: {
    fontSize: 14,
    color: COLORS.background,
    flexShrink: 1,
    alignSelf: "center",
  },
  artistPickCollectionTitle: {
    fontSize: 18,
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  artistPickDetailsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  artistPickType: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginRight: 3,
  },
  artistPickYear: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  artistPickUpdateButton: {
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  artistPickUpdateButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },
  artistPickDeleteButton: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 4,
    alignSelf: "center",
    marginBottom: 14,
  },

  // Último lanzamiento
  badge: {
    paddingVertical: 4,
    alignSelf: "flex-start",
    marginBottom: 2,
  },
  badgeText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  
  // Blocked song styles
  songItemBlocked: {
    opacity: 0.5,
  },
  textBlocked: {
    color: "#555",
  },
  imageBlocked: {
    opacity: 0.5,
  },
  placeholderBlocked: {
    backgroundColor: "#222",
  },
});
