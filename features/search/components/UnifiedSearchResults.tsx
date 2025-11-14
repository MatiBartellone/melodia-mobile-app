import React from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { SearchItem, SearchType } from '../types';
import { useTheme } from '@react-navigation/native';
import { FontAwesome } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { formatDuration } from '@/utils/formatDuration';
import { COLORS } from '@/constants/colors';

const TYPE_ICONS: Record<SearchType, string> = {
  all: 'search',
  song: 'music',
  album: 'album',
  artist: 'user',
  playlist: 'list',
  listener: 'user',
  user: 'user',
  genre: 'tag',
  catalog: 'search',
};

type SearchResultsProps = {
  results: SearchItem[];
  topResult?: SearchItem | null;
  loading: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  onItemPress: (item: SearchItem) => void;
  query: string;
};

export const UnifiedSearchResults = ({
  results,
  topResult,
  loading,
  hasMore,
  onLoadMore,
  onItemPress,
  query,
}: SearchResultsProps) => {
  const theme = useTheme();
  const { colors } = theme;

  const renderItem = ({ item }: { item: SearchItem }) => {
    // Solo las canciones programadas (no anticipadas) deben estar deshabilitadas
    const isDisabled = item.type === 'song' && item.metadata?.statusLabel === 'Programada';
    const canPlay = item.metadata?.canPlay !== false;
    
    return (
      <TouchableOpacity
        style={[styles.resultItem, isDisabled && styles.disabledItem]}
        onPress={isDisabled ? undefined : () => onItemPress(item)}
        activeOpacity={isDisabled ? 1 : 0.7}
        disabled={isDisabled}
      >
        <View style={styles.itemLeft}>
          {item.image || item.cover_url ? (
            <Image
              source={{ uri: item.image || item.cover_url }}
              placeholder={item.image || item.cover_url}
              style={styles.itemImage}
              contentFit="cover"
              transition={200}
            />
          ) : (
            <View style={[styles.itemImage, { backgroundColor: colors.card, justifyContent: 'center', alignItems: 'center' }]}>
              <FontAwesome name={TYPE_ICONS[item.type] as any} size={24} color={colors.text} />
            </View>
          )}
          <View style={styles.itemInfo}>
            <View style={styles.titleContainer}>
              <Text style={[styles.itemTitle, { color: colors.text }, isDisabled && styles.disabledText]} numberOfLines={1}>
                {item.title}
              </Text>
              {item.metadata?.statusLabel && (
                <View style={[
                  styles.statusBadge,
                  item.metadata.statusLabel === 'Anticipada' ? styles.anticipatedBadge : styles.scheduledBadge
                ]}>
                  <Text style={styles.statusText}>{item.metadata.statusLabel}</Text>
                </View>
              )}
            </View>
            <View style={styles.itemSubtitleContainer}>
              <Text style={[styles.itemSubtitle, { color: colors.text }, isDisabled && styles.disabledText]} numberOfLines={1}>
                {item.subtitle || item.type}
              </Text>
              {item.duration_ms && (
                <Text style={[styles.itemDuration, { color: colors.text }, isDisabled && styles.disabledText]}>
                  {formatDuration(item.duration_ms)}
                </Text>
              )}
            </View>
          </View>
        </View>
        <FontAwesome 
          name="chevron-right" 
          size={16} 
          color={colors.text} 
          style={[{ opacity: 0.5 }, isDisabled && { opacity: 0.3 }]} 
        />
      </TouchableOpacity>
    );
  };

  const renderFooter = () => {
    if (!loading) return null;
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  };

  const renderEmptyState = () => {
    if (loading) return null;
    
    return (
      <View style={styles.emptyContainer}>
        <FontAwesome name="search" size={48} color={colors.text} style={{ opacity: 0.5 }} />
        <Text style={[styles.emptyText, { color: colors.text }]}>
          {query ? 'No se encontraron resultados' : 'Busca canciones, álbumes, artistas y más'}
        </Text>
      </View>
    );
  };

  return (
    <FlatList
      data={results}
      renderItem={renderItem}
      keyExtractor={(item, index) => `${item.id}-${index}`}
      contentContainerStyle={styles.listContent}
      ListHeaderComponent={
        topResult ? (
          <View style={styles.topResultContainer}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Mejor resultado</Text>
            <TouchableOpacity
              style={[styles.topResultCard, { backgroundColor: colors.card }]}
              onPress={() => onItemPress(topResult)}
              activeOpacity={0.8}
            >
              {topResult.image || topResult.cover_url ? (
                <Image
                  source={{ uri: topResult.image || topResult.cover_url }}
                  placeholder={topResult.image || topResult.cover_url}
                  style={styles.topResultImage}
                  contentFit="cover"
                  transition={200}
                />
              ) : (
                <View style={[styles.topResultImage, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
                  <FontAwesome name={TYPE_ICONS[topResult.type] as any} size={48} color={colors.text} />
                </View>
              )}
              <View style={styles.topResultInfo}>
                <Text style={[styles.topResultTitle, { color: colors.text }]} numberOfLines={1}>
                  {topResult.title}
                </Text>
                <Text style={[styles.topResultSubtitle, { color: colors.text }]} numberOfLines={1}>
                  {topResult.subtitle || topResult.type}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        ) : null
      }
      ListEmptyComponent={renderEmptyState()}
      ListFooterComponent={renderFooter()}
      onEndReached={hasMore ? onLoadMore : null}
      onEndReachedThreshold={0.5}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    />
  );
};

const styles = StyleSheet.create({
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    marginTop: 8,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  itemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemImage: {
    width: 48,
    height: 48,
    borderRadius: 4,
    marginRight: 12,
    overflow: 'hidden',
  },
  itemInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  itemSubtitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemSubtitle: {
    fontSize: 14,
    opacity: 0.7,
    flex: 1,
  },
  itemDuration: {
    fontSize: 12,
    opacity: 0.7,
    marginLeft: 8,
  },
  loadingContainer: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    textAlign: 'center',
    opacity: 0.7,
  },
  topResultContainer: {
    marginBottom: 24,
  },
  topResultCard: {
    flexDirection: 'row',
    borderRadius: 8,
    overflow: 'hidden',
    alignItems: 'center',
    padding: 12,
  },
  topResultImage: {
    width: 80,
    height: 80,
    borderRadius: 4,
    marginRight: 16,
  },
  topResultInfo: {
    flex: 1,
  },
  topResultTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  topResultSubtitle: {
    fontSize: 14,
    opacity: 0.8,
  },
  
  // Status badge styles
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  scheduledBadge: {
    backgroundColor: '#555',
  },
  anticipatedBadge: {
    backgroundColor: COLORS.primary ?? '#1DB954', // Verde de Spotify/Melodia
  },
  statusText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  
  // Disabled item styles
  disabledItem: {
    opacity: 0.6,
  },
  disabledText: {
    color: '#555',
  },
});
