import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image, Modal } from 'react-native';
import QueueBottomSheet from './QueueBottomSheet';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { usePlayerManager } from '@/hooks/usePlayerManager';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '@/constants/colors';
import AppText from '@/components/AppText';

interface FullScreenPlayerProps {
  visible: boolean;
  onClose: () => void;
  songTitle: string;
  artistName: string;
  coverUrl: string | null;
  isPlaying: boolean;
  position: number;
  duration: number;
  barWidth: number;
  onTogglePlay: () => void;
  onSeekStart: (x: number, width: number) => void;
  onSeekMove: (x: number, width: number) => void;
  onSeekEnd: (x: number, width: number) => void;
  onBarLayout: (width: number) => void;
  onSkipBack: () => void;
  onSkipForward: () => void;
  formatTime: (ms: number) => string;
}

export default function FullScreenPlayer({
  visible,
  onClose,
  songTitle,
  artistName,
  coverUrl,
  isPlaying,
  position,
  duration,
  barWidth,
  onTogglePlay,
  onSeekStart,
  onSeekMove,
  onSeekEnd,
  onBarLayout,
  onSkipBack,
  onSkipForward,
  formatTime,
}: FullScreenPlayerProps) {
  const insets = useSafeAreaInsets();
  const newPlayer = usePlayerManager();
  const [isLiked, setIsLiked] = React.useState(false);
  const [queueOpen, setQueueOpen] = React.useState(false);

  const progress = duration > 0 ? position / duration : 0;

  const toggleLike = () => {
    setIsLiked(!isLiked);
    // Aquí puedes agregar la lógica para likear/dislikear la canción
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <LinearGradient
        colors={[COLORS.tertiary, COLORS.primary, "#0B0B0B"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.container]}
      >
        {/* Header con controles */}
        <View style={[styles.header]}>
          <TouchableOpacity onPress={onClose} style={styles.headerButton}>
            <Feather name="chevron-down" size={28} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerButton}>
            <Feather name="more-horizontal" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Contenido principal */}
        <View style={styles.content}>
          {/* Cover de la canción */}
          <Image 
            source={coverUrl ? { uri: coverUrl } : require("@/assets/images/melodia-logo-white.png")} 
            style={styles.cover} 
          />

          {/* Información de la canción */}
          <View style={styles.songInfo}>
            <View style={styles.songTextContainer}>
              <AppText style={styles.songTitle} numberOfLines={1}>
                {songTitle}
              </AppText>
              <AppText style={styles.artistName} numberOfLines={1}>
                {artistName}
              </AppText>
            </View>
            <TouchableOpacity onPress={toggleLike} style={styles.likeButton}>
              <Feather 
                name="heart" 
                size={24} 
                color={isLiked ? COLORS.secondary : "#fff"} 
                fill={isLiked ? COLORS.secondary : "transparent"}
              />
            </TouchableOpacity>
          </View>

          {/* Barra de progreso */}
          <View style={styles.progressSection}>
            <View
              style={styles.progressBarContainer}
              onLayout={(e) => onBarLayout(e.nativeEvent.layout.width)}
              onStartShouldSetResponder={() => true}
              onResponderGrant={(evt) => onSeekStart(evt.nativeEvent.locationX, barWidth)}
              onResponderMove={(evt) => onSeekMove(evt.nativeEvent.locationX, barWidth)}
              onResponderRelease={(evt) => onSeekEnd(evt.nativeEvent.locationX, barWidth)}
            >
              <View style={styles.progressBarBackground}>
                <LinearGradient
                  colors={[COLORS.secondary, COLORS.tertiary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.progressBarFill, { width: `${Math.max(0, Math.min(100, progress * 100))}%` }]}
                />
                {/* Thumb/punto indicador */}
                <View style={[styles.progressThumb, { left: `${Math.max(0, Math.min(100, progress * 100))}%` }]} />
              </View>
            </View>
            
            {/* Tiempos */}
            <View style={styles.timeContainer}>
              <AppText style={styles.timeText}>{formatTime(position)}</AppText>
              <AppText style={styles.timeText}>{formatTime(duration)}</AppText>
            </View>
          </View>

          {/* Controles de reproducción */}
          <View style={styles.controls}>
            <TouchableOpacity onPress={async () => { 
              console.log('FullScreenPlayer: prev button pressed');
              try { 
                await newPlayer.prev(); 
                console.log('FullScreenPlayer: prev completed successfully');
              } catch (e) { 
                console.warn('FullScreenPlayer: prev failed:', e); 
              } 
            }} style={styles.controlButton}>
              <Feather name="skip-back" size={32} color="#fff" />
            </TouchableOpacity>
            
            <TouchableOpacity onPress={onTogglePlay} style={styles.playButton}>
              <LinearGradient
                colors={[COLORS.secondary, COLORS.tertiary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.playButtonGradient}
              >
                <Feather 
                  name={isPlaying ? 'pause' : 'play'} 
                  size={32} 
                  color="#fff"
                  style={isPlaying ? {} : { marginLeft: 3 }} // Ajuste visual para el ícono play
                />
              </LinearGradient>
            </TouchableOpacity>
            
            <TouchableOpacity onPress={async () => { 
              console.log('FullScreenPlayer: next button pressed');
              try { 
                await newPlayer.next(); 
                console.log('FullScreenPlayer: next completed successfully');
              } catch (e) { 
                console.warn('FullScreenPlayer: next failed:', e); 
              } 
            }} style={styles.controlButton}>
              <Feather name="skip-forward" size={32} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Queue button bottom-right (hollow oval + two horizontal lines) */}
        <TouchableOpacity style={styles.queueButton} onPress={() => setQueueOpen(true)}>
          <View style={styles.queueIconContainer}>
            <View style={styles.queueOvalHollow} />
            <View style={styles.queueBars}>
              <View style={styles.queueBar} />
              <View style={[styles.queueBar, { marginTop: 4 }]} />
            </View>
          </View>
        </TouchableOpacity>

        <QueueBottomSheet visible={queueOpen} onClose={() => setQueueOpen(false)}>
          {/* Placeholder: later we will render queue items */}
        </QueueBottomSheet>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  cover: {
    width: 320,
    height: 320,
    borderRadius: 16,
    marginBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  songInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 10,
  },
  songTextContainer: {
    flex: 1,
    alignItems: 'flex-start',
  },
  songTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  artistName: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  likeButton: {
    padding: 12,
    marginLeft: 16,
  },
  progressSection: {
    width: '100%',
    marginBottom: 4,
  },
  progressBarContainer: {
    height: 40,
    justifyContent: 'center',
    paddingVertical: 16,
  },
  progressBarBackground: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 3,
    position: 'relative',
    overflow: 'visible',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressThumb: {
    position: 'absolute',
    top: -4,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#fff',
    transform: [{ translateX: -7 }],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  timeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 0,
  },
  timeText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 15,
  },
  controlButton: {
    padding: 8,
    
  },
  playButton: {
    borderRadius: 35,
    overflow: 'hidden',
  },
  playButtonGradient: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueButton: {
    position: 'absolute',
    right: 18,
    bottom: 80,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'transparent', // no circle around icon
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 0,
  },
  // removed old queueIconOuter
  queueIconContainer: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueOvalHollow: {
    position: 'absolute',
    top: 12, // lift the oval a bit
    width: 17,
    height: 7,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: 'transparent',
  },
  queueBars: {
    position: 'absolute',
    bottom: 6,
    width: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueBar: {
    width: 16,
    height: 2,
    backgroundColor: '#fff',
    borderRadius: 2,
  },
});
