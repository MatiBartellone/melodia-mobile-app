import React, { useState, useRef } from "react";
import {
  ScrollView,
  View,
  StyleSheet,
  Animated,
  Dimensions,
  TouchableOpacity,
  Share,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import ArtistProfileView from "./ArtistProfileView";
import ArtistNavBar from "./ArtistNavBar";
import { User } from "@/types/user";
import { Song } from "@/types/song";
import PlaylistsSlidePanel from "@/components/playlist/PlaylistsSlidePanel";
import CreatePlaylistModal from "@/components/playlist/CreatePlaylistModal";
import ShareSlidePanel from "@/components/ShareSlidePanel";
import SimpleToast from "@/components/toasts/SimpleToast";
import { playlistService } from "@/services/playlistService";
import { useUser } from "@/context/user-context";
import { orchestratorService } from "@/services/orchestratorService";

const MELODIA_WEB_URL = process.env.EXPO_PUBLIC_MELODIA_WEB_URL || "https://melodia-is2.vercel.app";
const MELODIA_SONG_REDIRECTION_WEB_URL = MELODIA_WEB_URL + "/open/collection/";
const METRICS_URL = process.env.EXPO_PUBLIC_API_GATEWAY_URL + '/metrics';

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const BANNER_HEIGHT = SCREEN_HEIGHT * 0.30;

interface ArtistUserProfileProps {
  insets: any;
  onBack: () => void;
  onAction: () => void;
  user: User;
  isOwnProfile: boolean;
}

interface ModalState {
  playlistsVisible: boolean;
  createPlaylistVisible: boolean;
  shareVisible: boolean;
  selectedSong: Song | null;
}

export default function ArtistUserProfile({
  insets,
  onBack,
  onAction,
  user,
  isOwnProfile,
}: ArtistUserProfileProps) {
  const { user: currentUser } = useUser();
  const scrollY = useRef(new Animated.Value(0)).current;
  const [activeTab, setActiveTab] = useState('musica');
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [toastMessage, setToastMessage] = useState("");
  const [showToast, setShowToast] = useState(false);
  
  // Estado para manejar los modales/panels a nivel de este componente
  const [modalState, setModalState] = useState<ModalState>({
    playlistsVisible: false,
    createPlaylistVisible: false,
    shareVisible: false,
    selectedSong: null,
  });

  // Handlers específicos del artista
  const handleMoreOptions = () => console.log("Más opciones");
  const handlePlay = () => {
    // La lógica real está implementada en ArtistProfileView (handlePlayPausePress)
    console.log("Play function called - handled by ArtistProfileView");
  };
  const handleShuffle = () => {
    // La lógica real está implementada en ArtistProfileView (handleShufflePress)
    console.log("Shuffle function called - handled by ArtistProfileView");
  };
  
  // Handlers para los modales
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

  const handleShareWithFriend = (friendId: string) => {
    console.log("Compartir canción con amigo ID:", friendId);
    setToastMessage("Funcionalidad de compartir con amigos próximamente");
    setShowToast(true);
  };

  const handleCreatePlaylist = async (name: string) => {
    try {
      const newPlaylist = await playlistService.createPlaylist(name);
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

  // Configuración de animaciones para el header principal
  const headerThreshold = BANNER_HEIGHT + insets.top - 40;
  const headerContainerHeight = insets.top + BANNER_HEIGHT + 100;

  const headerOpacity = scrollY.interpolate({
    inputRange: [headerThreshold - 20, headerThreshold],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const headerTranslateY = scrollY.interpolate({
    inputRange: [headerThreshold - 20, headerThreshold],
    outputRange: [-60, 0],
    extrapolate: "clamp",
  });

  // Configuración específica para el navbar de artista
  const bannerHeight = BANNER_HEIGHT + insets.top;
  const artistInfoHeight = 80;
  const navBarOriginalPosition = bannerHeight + artistInfoHeight;
  const navBarStickyPosition = insets.top + 56;
  const stickyThreshold = navBarOriginalPosition - navBarStickyPosition;

  const navBarStickyOpacity = scrollY.interpolate({
    inputRange: [stickyThreshold - 10, stickyThreshold + 10],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const navBarOriginalOpacity = scrollY.interpolate({
    inputRange: [stickyThreshold - 10, stickyThreshold + 10],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  return (
    <View style={[styles.container, { marginBottom: 60 }]}>
      {/* Header animado principal */}
      <Animated.View
        style={[
          styles.stickyHeader,
          {
            height: insets.top + 56,
            opacity: headerOpacity,
            transform: [{ translateY: headerTranslateY }],
          },
        ]}
      >
        <LinearGradient
          colors={[COLORS.background, COLORS.tertiary]}
          style={[styles.stickyHeaderGradient, { paddingTop: insets.top }]}
        >
          <TouchableOpacity onPress={onBack} style={styles.stickyBackBtn}>
            <Feather name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>

          <AppText weight="bold" style={styles.stickyHeaderTitle}>
            {user.username || "Artista"}
          </AppText>

          <View style={styles.stickyRightSpace} />
        </LinearGradient>
      </Animated.View>

      {/* NavBar sticky para artistas - FUERA del ScrollView */}
      <Animated.View
        style={[
          styles.stickyNavBarContainer,
          {
            top: insets.top + 56, // Justo debajo del header principal
            opacity: navBarStickyOpacity,
          }
        ]}
        pointerEvents="auto"
      >
        <ArtistNavBar 
          activeTab={activeTab}
          onTabChange={setActiveTab}
          isSticky={true}
        />
      </Animated.View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { minHeight: SCREEN_HEIGHT + headerContainerHeight - 100 },
        ]}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
      >
        <ArtistProfileView
          user={user}
          insets={insets}
          onBack={onBack}
          onAction={onAction}
          onMoreOptions={handleMoreOptions}
          onPlay={handlePlay}
          onShuffle={handleShuffle}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          navBarOriginalOpacity={navBarOriginalOpacity}
          isOwnProfile={isOwnProfile}
          modalState={modalState}
          setModalState={setModalState}
        />
      </ScrollView>
      
      {/* Modales/Panels renderizados FUERA del ScrollView para evitar VirtualizedList anidado */}
      <PlaylistsSlidePanel 
        playlistsVisible={modalState.playlistsVisible} 
        onPlaylistsClose={() => {
          setModalState(prev => ({ ...prev, playlistsVisible: false, createPlaylistVisible: false }));
        }}
        setSlidePanelPlaylistCreateVisible={(visible) => setModalState(prev => ({ ...prev, createPlaylistVisible: visible }))}
        onPlaylistPress={async (playlist) => {
          try {
            if (!modalState.selectedSong) return;
            await playlistService.addSongToPlaylist(playlist.id, modalState.selectedSong.id, currentUser);
            setModalState(prev => ({ ...prev, playlistsVisible: false }));
            setToastMessage("Canción agregada a playlist");
            setShowToast(true);
          } catch(e: any) {
            setToastMessage(e.message || "Error al agregar canción a playlist");
            setShowToast(true);
          }
        }}
      />
      
      <ShareSlidePanel
        visible={modalState.shareVisible}
        setSlidePanelVisible={(visible) => setModalState(prev => ({ ...prev, shareVisible: visible }))}
        onCopyLink={handleShareSongCopyLink}
        onShareExternally={handleShareSongOnExternalApp}
        onShareWithFriend={handleShareWithFriend}
        itemPhotoUrl={modalState.selectedSong?.cover_url || null}
      />
      
      <CreatePlaylistModal
        slidePanelVisiblePlaylistCreate={modalState.createPlaylistVisible}
        setSlidePanelVisiblePlaylistCreate={(visible) => setModalState(prev => ({ ...prev, createPlaylistVisible: visible }))}
        newPlaylistName={newPlaylistName}
        setNewPlaylistName={setNewPlaylistName}
        handleCreatePlaylist={handleCreatePlaylist}
      />
      
      <SimpleToast message={toastMessage} visible={showToast} bottom={150} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  stickyHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
  },
  stickyHeaderGradient: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  stickyBackBtn: {
    width: 40,
    height: 40,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  stickyHeaderTitle: {
    flex: 1,
    fontSize: 18,
    color: "#fff",
    textAlign: "center",
  },
  stickyRightSpace: {
    width: 40,
  },
  // NavBar sticky para artistas
  stickyNavBarContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    zIndex: 999, // Debajo del header principal pero arriba del contenido
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.1)",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
});