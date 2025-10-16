import React, { useState, useEffect } from "react";
import { TouchableOpacity } from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { usePlaylists } from "@/context/playlist-context";

type Props = {
  songId: string;
  size?: number;
  color?: string;
  onPress?: () => void;
};

export default function LikeButton({ songId, size = 24, color = "white" ,onPress}: Props) {
  const { isLikedSong, refresh } = usePlaylists();
  const [optimisticLiked, setOptimisticLiked] = useState(isLikedSong(songId));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setOptimisticLiked(isLikedSong(songId));
  }, [songId, isLikedSong(songId)]);

  const handleLike = async () => {
    if (loading) return;
    setLoading(true);
    const prev = optimisticLiked;
    setOptimisticLiked(!prev);
    try {
      onPress?.();
    } catch (error) {
      setOptimisticLiked(prev);
      throw error;
    }
    await refresh();
    setLoading(false);
  };

  return (
    <>
      <TouchableOpacity onPress={handleLike} disabled={loading}>
        <FontAwesome
          name={optimisticLiked ? "heart" : "heart-o"}
          size={size}
          color={color}
        />
      </TouchableOpacity>
    </>
  );
}