import React from 'react';
import { View, StyleSheet } from 'react-native';
import { ActivityIndicator } from 'react-native-paper';
import { RecentUserEvent } from '@/types/activity';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { Ionicons } from '@expo/vector-icons';
import AppText from '../AppText';
import { COLORS } from '@/constants/colors';

interface RecentActivityProps {
  events: RecentUserEvent[];
  loading: boolean;
  error: string | null;
}

const getEventIcon = (type: string) => {
  switch (type) {
    case 'like_song':
      return 'heart';
    case 'save_song':
      return 'musical-notes';
    case 'follow_user':
      return 'person-add';
    default:
      return 'time';
  }
};

const getEventMessage = (event: RecentUserEvent) => {
  const timeAgo = formatDistanceToNow(new Date(event.timestamp), { 
    addSuffix: true, 
    locale: es 
  });
  
  switch (event.event_type) {
    case 'like_song':
      return `Te gustó una canción • ${timeAgo}`;
    case 'save_song':
      return `Guardaste una canción • ${timeAgo}`;
    case 'follow_user':
      return `Comenzaste a seguir a un artista • ${timeAgo}`;
    default:
      return `Nueva actividad • ${timeAgo}`;
  }
};

// Componente de esqueleto para la carga
const ActivitySkeleton = () => {
  return (
    <View style={styles.container}>
      <View style={[styles.skeletonText, { width: 120, marginBottom: 16 }]} />
      {[1, 2, 3].map((_, index) => (
        <View key={`skeleton-${index}`} style={styles.skeletonItem}>
          <View style={styles.skeletonIcon} />
          <View style={{ flex: 1 }}>
            <View style={[styles.skeletonText, styles.skeletonTextShort, { marginBottom: 4 }]} />
            <View style={[styles.skeletonText, styles.skeletonTextLong, { width: '40%' }]} />
          </View>
        </View>
      ))}
    </View>
  );
};

export default function RecentActivity({ events, loading, error }: RecentActivityProps) {
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (error) {
    // Mostrar esqueleto de carga en caso de error
    return <ActivitySkeleton />;
  }

  if (events.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="time-outline" size={48} color={COLORS.textSecondary} />
        <AppText style={styles.emptyText}>Aún no hay actividad reciente</AppText>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AppText style={styles.sectionTitle}>Actividad Reciente</AppText>
      <View style={styles.eventsList}>
        {events.map((event, index) => (
          <View key={`${event.event_type}-${event.timestamp}-${index}`} style={styles.eventItem}>
            <View style={styles.iconContainer}>
              <Ionicons 
                name={getEventIcon(event.event_type) as any} 
                size={20} 
                color={COLORS.primary} 
              />
            </View>
            <AppText style={styles.eventText}>
              {getEventMessage(event)}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: COLORS.textPrimary,
  },
  eventsList: {
    gap: 12,
  },
  eventItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: COLORS.cardBackground,
    borderRadius: 8,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(29, 185, 84, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  eventText: {
    flex: 1,
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  loadingContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeletonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  skeletonIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    marginRight: 12,
  },
  skeletonText: {
    height: 16,
    borderRadius: 4,
    backgroundColor: COLORS.surface,
    marginBottom: 4,
  },
  skeletonTextShort: {
    width: '70%',
  },
  skeletonTextLong: {
    width: '50%',
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    marginTop: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});
