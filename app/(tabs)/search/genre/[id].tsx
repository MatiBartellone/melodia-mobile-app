import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Image, Dimensions, ActivityIndicator, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import AppText from '@/components/AppText';
import { COLORS } from '@/constants/colors';
import { catalogService } from '@/services/catalogService';
import { Skeleton } from 'moti/skeleton';

import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');
const COLUMN_COUNT = 3;
const GAP = 12;
const ITEM_WIDTH = (width - 40 - (COLUMN_COUNT - 1) * GAP) / COLUMN_COUNT;

export default function GenreCollectionsScreen() {
    const { id, name, colors } = useLocalSearchParams<{ id: string; name: string; colors: string }>();
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const gradientColors = colors ? [colors.split(',')[0], COLORS.background] : [COLORS.background, COLORS.background];

    const [collections, setCollections] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);

    useEffect(() => {
        loadCollections();
    }, [id]);

    const loadCollections = async () => {
        if (!id) return;
        try {
            setLoading(true);
            const data = await catalogService.getCollectionsByGenre(id, 1, 20);
            setCollections(data.items || []);
            setHasMore((data.items?.length || 0) >= 20);
            setPage(2);
        } catch (error) {
            console.error("Error loading genre collections:", error);
        } finally {
            setLoading(false);
        }
    };

    const loadMore = async () => {
        if (loadingMore || !hasMore) return;
        try {
            setLoadingMore(true);
            const data = await catalogService.getCollectionsByGenre(id!, page, 20);
            const newItems = data.items || [];

            if (newItems.length === 0) {
                setHasMore(false);
            } else {
                setCollections(prev => [...prev, ...newItems]);
                setPage(prev => prev + 1);
                if (newItems.length < 20) setHasMore(false);
            }
        } catch (error) {
            console.error("Error loading more collections:", error);
        } finally {
            setLoadingMore(false);
        }
    };

    const handleCollectionPress = (collectionId: string) => {
        router.push({
            pathname: "/(tabs)/collection/[collection_id]",
            params: { collection_id: collectionId }
        });
    };

    const renderItem = ({ item }: { item: any }) => (
        <TouchableOpacity
            style={styles.itemContainer}
            onPress={() => handleCollectionPress(item.id)}
            activeOpacity={0.7}
        >
            <Image
                source={{ uri: item.cover_url || 'https://via.placeholder.com/150' }}
                style={styles.coverImage}
            />
            <AppText style={styles.itemTitle} numberOfLines={1}>{item.title}</AppText>
            <AppText style={styles.itemSubtitle} numberOfLines={1}>
                {item.artists_names?.join(', ') || item.artist || 'Unknown Artist'}
            </AppText>
        </TouchableOpacity>
    );

    const renderSkeleton = () => (
        <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingBottom: 100 }}
            showsVerticalScrollIndicator={false}
        >
            <View style={styles.grid}>
                {[...Array(12)].map((_, index) => (
                    <View key={`skeleton-${index}`} style={styles.itemContainer}>
                        <Skeleton colorMode="dark" width={ITEM_WIDTH} height={ITEM_WIDTH} radius={4} backgroundColor="rgba(255,255,255,0.1)" />
                        <View style={{ marginTop: 8 }}>
                            <Skeleton colorMode="dark" width={ITEM_WIDTH} height={14} radius={4} backgroundColor="rgba(255,255,255,0.1)" />
                        </View>
                        <View style={{ marginTop: 4 }}>
                            <Skeleton colorMode="dark" width={ITEM_WIDTH * 0.7} height={12} radius={4} backgroundColor="rgba(255,255,255,0.1)" />
                        </View>
                    </View>
                ))}
            </View>
        </ScrollView>
    );

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            {/* Header */}
            <LinearGradient
                colors={gradientColors as [string, string]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={styles.header}
            >
                <TouchableOpacity onPress={() => router.replace("/(tabs)/search")} style={styles.backButton}>
                    <Feather name="arrow-left" size={24} color={COLORS.textPrimary} />
                </TouchableOpacity>
                <AppText weight="bold" style={styles.headerTitle}>{name || 'Género'}</AppText>
                <View style={{ width: 40 }} />
            </LinearGradient>

            {loading ? (
                <View style={styles.content}>
                    {renderSkeleton()}
                </View>
            ) : (
                <FlatList
                    data={collections}
                    renderItem={renderItem}
                    keyExtractor={(item) => item.id}
                    numColumns={COLUMN_COUNT}
                    contentContainerStyle={styles.listContent}
                    columnWrapperStyle={styles.columnWrapper}
                    onEndReached={loadMore}
                    onEndReachedThreshold={0.5}
                    ListFooterComponent={
                        loadingMore ? <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 20 }} /> : null
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <AppText style={styles.emptyText}>No se encontraron colecciones para este género.</AppText>
                        </View>
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    backButton: {
        padding: 8,
        marginLeft: -8,
    },
    headerTitle: {
        fontSize: 18,
        color: COLORS.textPrimary,
    },
    content: {
        flex: 1,
        paddingHorizontal: 20,
    },
    listContent: {
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 100, // Extra padding for player bar
    },
    columnWrapper: {
        gap: GAP,
        marginBottom: 20,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: GAP,
        marginTop: 20,
    },
    itemContainer: {
        width: ITEM_WIDTH,
    },
    coverImage: {
        width: ITEM_WIDTH,
        height: ITEM_WIDTH,
        borderRadius: 4,
        marginBottom: 8,
        backgroundColor: '#333',
    },
    itemTitle: {
        fontSize: 14,
        color: COLORS.textPrimary,
        marginBottom: 2,
    },
    itemSubtitle: {
        fontSize: 12,
        color: COLORS.textSecondary,
    },
    emptyContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 100,
    },
    emptyText: {
        color: COLORS.textSecondary,
        fontSize: 16,
    },
});
