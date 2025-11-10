import playbackService, { HistoryFilters, HistoryItem  } from '@/services/playbackService';
import { useState, useCallback } from 'react';
import { usePlayerManager } from './usePlayerManager';
import usersService from '@/services/usersService';

export default function useHistory() {
    const [songs, setSongs] = useState<HistoryItem[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<Error | null>(null);
    const [hasMore, setHasMore] = useState(true);
    const playerManager = usePlayerManager();

    const resetHistoryState = useCallback(() => {
        setSongs([]);
        setIsLoading(false);
        setError(null);
        setHasMore(true);
    }, []);

    const loadInitialHistory = useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await playbackService.getPlaybackHistory();
            setSongs(data);
            setHasMore(data.length > 0);
        } catch (error) {
            setError(new Error(String(error)));
            console.error("Error loading initial history:", error);
        }
        setIsLoading(false);
    }, []);

    const loadHistory = useCallback(async (filters: HistoryFilters) => {
        setIsLoading(true);
        try {
            const data = await playbackService.getPlaybackHistory(filters);
            setSongs(data);
            setHasMore(data.length > 0);
        } catch (error) {
            setError(new Error(String(error)));
            console.error("Error loading history:", error);
        }
        setIsLoading(false);
    }, []);

    const loadMore = useCallback(async (filters: HistoryFilters) => {
        if (!hasMore) return;
        const currentCount = songs.length;
        try {
            const data = await playbackService.getPlaybackHistory({ ...filters, skip: currentCount });
            setSongs(prevSongs => [...prevSongs, ...data]);
            setHasMore(data.length > 0);
        } catch (error) {
            setError(new Error(String(error)));
            console.error("Error loading more history:", error);
        }
    }, [songs.length, hasMore]);

    const pressReproduceSongHistory = useCallback(async (item: HistoryItem, ms: number) => {
        try  {
            if (!playerManager.isReady || !playerManager.playerManager) {
                console.warn("PlayerManager not ready");
                console.warn("No se puede reproducir la canción, PlayerManager no está listo");
                return;
            }
            console.log("Reproduciendo canción desde el historial con posición:", ms);
            await playerManager.loadQueue([item.song.song_id], 0);
            await playerManager.setCurrent(0, ms);
            await playerManager.play();
        } catch (error) {
            console.error("Error reproduciendo canción desde el historial:", error);
        }
    }, []);

    const deleteHistory = useCallback(async () => {
        try {
            await playbackService.deletePlaybackHistory();
            setSongs([]);
        } catch (error) {
            setError(new Error(String(error)));
            console.error("Error deleting playback history:", error);
        }
    }, []);

    const patchUserPreferenceHistory = useCallback(async () => {
        try {
            await usersService.patchUserPreferenceHistory();
        } catch (error) {
            console.error("Error patching user preference history:", error);
        }
    }, []);

    return { songs, isLoading, loadInitialHistory, loadHistory, loadMore, error, pressReproduceSongHistory, deleteHistory, resetHistoryState, hasMore, patchUserPreferenceHistory };
}