import React from "react";
import PlaylistDetailScreen from "@/components/playlist/playlistDetail/PlaylistDetailScreen";
import { useLocalSearchParams } from "expo-router";

export default function PlaylistDetailPage() {
  const { playlistId } = useLocalSearchParams<{ playlistId: string }>();
  return <PlaylistDetailScreen playlistId={playlistId} />;
}