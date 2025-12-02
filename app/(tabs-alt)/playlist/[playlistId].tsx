import React from "react";
import PlaylistDetailScreen from "@/components/playlist/playlistDetail/PlaylistDetailScreen";
import { useLocalSearchParams } from "expo-router";

export default function PlaylistDetailPage() {
  const { playlistId, madeForYouSubtitle } = useLocalSearchParams<{ 
    playlistId: string;
    madeForYouSubtitle?: string;
  }>();
  console.log("\nPlaylistDetailPage, el id es: ", playlistId);
  console.log("Made For You subtitle:", madeForYouSubtitle);

  return <PlaylistDetailScreen playlistId={playlistId} madeForYouSubtitle={madeForYouSubtitle} />;
}