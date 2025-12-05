import React from "react";
import PlaylistDetailScreen from "@/components/playlist/playlistDetail/PlaylistDetailScreen";
import { useLocalSearchParams, useFocusEffect } from "expo-router";

export default function PlaylistDetailPage() {
  const { playlistId } = useLocalSearchParams<{ playlistId: string }>();
  const [refreshTrigger, setRefreshTrigger] = React.useState(0);

  useFocusEffect(
    React.useCallback(() => {
      // Incrementar el trigger para forzar la recarga
      setRefreshTrigger((prev) => prev + 1);
    }, [])
  );

  return <PlaylistDetailScreen playlistId={playlistId} refreshTrigger={refreshTrigger} />;
}