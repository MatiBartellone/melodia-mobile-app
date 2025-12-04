import notifee, { AndroidImportance, AndroidStyle, EventType } from '@notifee/react-native';
import { Platform, AppState } from 'react-native';
import { PlayerManager, PlayerState, PlayerMetadata } from '@/components/player/core/PlayerManager';

/**
 * MediaNotificationService - Gestiona notificaciones persistentes de control de música
 * Usa Notifee para crear notificaciones nativas con controles funcionales
 * Se integra con el PlayerManager existente sin modificarlo
 */
export class MediaNotificationService {
  private playerManager: PlayerManager | null = null;
  private currentNotificationId: string = 'music-playback-control';
  private isEnabled = false;
  private lastState: PlayerState | null = null;
  private stateUnsubscribe: (() => void) | null = null;
  private metadataUnsubscribe: (() => void) | null = null;
  private updateInterval: ReturnType<typeof setInterval> | null = null;
  private channelId = 'music-playback';

  constructor() {
    this.setupNotificationChannel();
    this.setupNotificationActionHandlers();
  }

  /**
   * Crear canal de Android para notificaciones de música
   */
  private async setupNotificationChannel(): Promise<void> {
    if (Platform.OS === 'android') {
      try {
        await notifee.createChannel({
          id: this.channelId,
          name: 'Reproducción de Música',
          importance: AndroidImportance.LOW,
          sound: undefined,
          vibration: false,
          badge: false,
        });
        console.log('[MediaNotification] Channel created successfully');
      } catch (error) {
        console.warn('[MediaNotification] Failed to create channel:', error);
      }
    }
  }

  /**
   * Configurar manejadores para acciones de notificación (botones)
   */
  private setupNotificationActionHandlers(): void {
    // Listener para cuando el usuario presiona un botón en la notificación
    notifee.onBackgroundEvent(async ({ type, detail }) => {
      if (type === EventType.ACTION_PRESS && detail.pressAction?.id) {
        await this.handleNotificationAction(detail.pressAction.id);
      }
    });

    // También manejar eventos en foreground
    notifee.onForegroundEvent(({ type, detail }) => {
      if (type === EventType.ACTION_PRESS && detail.pressAction?.id) {
        this.handleNotificationAction(detail.pressAction.id);
      }
    });
  }

  /**
   * Manejar las acciones de los botones de la notificación
   */
  private async handleNotificationAction(actionId: string): Promise<void> {
    console.log('[MediaNotification] Action received:', actionId);

    if (!this.playerManager) {
      console.warn('[MediaNotification] No player manager available');
      return;
    }

    try {
      switch (actionId) {
        case 'play':
          await this.playerManager.play();
          break;
        case 'pause':
          await this.playerManager.pause();
          break;
        case 'next':
          await this.playerManager.next();
          break;
        case 'prev':
          await this.playerManager.prev();
          break;
      }
    } catch (error) {
      console.warn('[MediaNotification] Action failed:', actionId, error);
    }
  }

  /**
   * Inicializar el servicio con el PlayerManager
   */
  initialize(playerManager: PlayerManager): void {
    console.log('[MediaNotification] Initializing service');
    
    // Limpiar suscripciones previas
    if (this.stateUnsubscribe) {
      this.stateUnsubscribe();
      this.stateUnsubscribe = null;
    }
    if (this.metadataUnsubscribe) {
      this.metadataUnsubscribe();
      this.metadataUnsubscribe = null;
    }

    this.playerManager = playerManager;

    // Suscribirse a cambios de estado del reproductor
    this.stateUnsubscribe = playerManager.addStateChangeListener((state) => {
      this.handleStateChange(state);
    });

    // Suscribirse a cambios de metadatos
    this.metadataUnsubscribe = playerManager.addMetadataChangeListener((metadata) => {
      this.handleMetadataChange(metadata);
    });

    this.isEnabled = true;
  }

  /**
   * Manejar cambios en el estado del reproductor
   */
  private handleStateChange(state: PlayerState): void {
    this.lastState = state;

    // Mostrar notificación si hay audio cargado
    if (state.isLoaded && state.currentSongId) {
      this.updateNotification();
      
      // Iniciar actualizaciones periódicas cuando está reproduciendo
      if (state.isPlaying) {
        this.startProgressUpdates();
      } else {
        this.stopProgressUpdates();
      }
    } else {
      // Ocultar notificación cuando no hay canción cargada
      this.hideNotification();
      this.stopProgressUpdates();
    }
  }

  /**
   * Manejar cambios en los metadatos
   */
  private handleMetadataChange(metadata: PlayerMetadata): void {
    if (this.lastState && this.lastState.isLoaded) {
      this.updateNotification();
    }
  }

  /**
   * Iniciar actualizaciones periódicas del progreso (cada 5 segundos)
   */
  private startProgressUpdates(): void {
    if (this.updateInterval) return;

    this.updateInterval = setInterval(() => {
      if (this.lastState?.isPlaying) {
        this.updateNotification();
      }
    }, 5000);
  }

  /**
   * Detener actualizaciones periódicas del progreso
   */
  private stopProgressUpdates(): void {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
  }

  /**
   * Actualizar o crear la notificación
   */
  private async updateNotification(): Promise<void> {
    if (!this.isEnabled || !this.lastState || !this.playerManager) return;

    const state = this.lastState;
    const metadata = state.metadata;

    // Formatear tiempo para mostrar
    const currentTime = this.formatTime(state.positionMs);
    const totalTime = this.formatTime(state.durationMs);

    try {
      // Definir acciones (botones) basadas en el estado de reproducción
      const actions = [
        {
          title: 'Anterior',
          pressAction: { id: 'prev' },
          icon: 'ic_media_previous',
        },
        state.isPlaying
          ? {
              title: 'Pausar',
              pressAction: { id: 'pause' },
              icon: 'ic_media_pause',
            }
          : {
              title: 'Reproducir',
              pressAction: { id: 'play' },
              icon: 'ic_media_play',
            },
        {
          title: 'Siguiente',
          pressAction: { id: 'next' },
          icon: 'ic_media_next',
        },
      ];

      await notifee.displayNotification({
        id: this.currentNotificationId,
        title: metadata.title || 'Reproduciendo',
        body: `${metadata.artist || 'Artista desconocido'} • ${currentTime} / ${totalTime}`,
        android: {
          channelId: this.channelId,
          importance: AndroidImportance.LOW,
          ongoing: true, // Hace que sea persistente
          onlyAlertOnce: true, // No alertar cada vez que se actualiza
          smallIcon: 'ic_notification',
          largeIcon: metadata.coverUrl || undefined,
          // Usar BigPictureStyle con el cover
          style: metadata.coverUrl ? {
            type: AndroidStyle.BIGPICTURE,
            picture: metadata.coverUrl,
          } : undefined,
          actions,
          pressAction: {
            id: 'default',
            launchActivity: 'default',
          },
        },
      });

      console.log('[MediaNotification] Notification updated');
    } catch (error) {
      console.warn('[MediaNotification] Failed to update notification:', error);
    }
  }

  /**
   * Ocultar la notificación
   */
  private async hideNotification(): Promise<void> {
    try {
      await notifee.cancelNotification(this.currentNotificationId);
      console.log('[MediaNotification] Notification dismissed');
    } catch (error) {
      console.warn('[MediaNotification] Failed to dismiss notification:', error);
    }
  }

  /**
   * Formatear milisegundos a MM:SS
   */
  private formatTime(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  /**
   * Limpiar y deshabilitar el servicio
   */
  destroy(): void {
    console.log('[MediaNotification] Destroying service');
    
    this.stopProgressUpdates();
    this.hideNotification();

    if (this.stateUnsubscribe) {
      this.stateUnsubscribe();
      this.stateUnsubscribe = null;
    }

    if (this.metadataUnsubscribe) {
      this.metadataUnsubscribe();
      this.metadataUnsubscribe = null;
    }

    this.playerManager = null;
    this.isEnabled = false;
    this.lastState = null;
  }

  /**
   * Mostrar notificación manualmente (útil para testing)
   */
  async show(): Promise<void> {
    if (this.lastState?.isLoaded) {
      await this.updateNotification();
    }
  }

  /**
   * Ocultar notificación manualmente (útil para testing)
   */
  async hide(): Promise<void> {
    await this.hideNotification();
  }
}

// Instancia singleton
export const mediaNotificationService = new MediaNotificationService();
