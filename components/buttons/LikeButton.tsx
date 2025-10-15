import React, { useState, useEffect } from "react";
import { TouchableOpacity } from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { usePlaylists } from "@/context/playlist-context";
import SimpleToast from "@/components/toasts/SimpleToast";

type Props = {
  songId: string;
  size?: number;
  color?: string;
};

export default function LikeButton({ songId, size = 24, color = "white" }: Props) {
  const { isSongLiked, likeSong, unlikeSong, refreshLikedSongs } = usePlaylists();
  const [optimisticLiked, setOptimisticLiked] = useState(isSongLiked(songId));
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ visible: false, message: "" });

  useEffect(() => {
    setOptimisticLiked(isSongLiked(songId));
  }, [songId, isSongLiked(songId)]);

  const handleLike = async () => {
    if (loading) return;
    setLoading(true);
    const prev = optimisticLiked;
    setOptimisticLiked(!prev);

    try {
      if (prev) {
        await unlikeSong(songId);
      } else {
        await likeSong(songId);
      }
      await refreshLikedSongs();
    } catch (e) {
      setOptimisticLiked(prev); // Revertir si falla
      setToast({ visible: true, message: "Error al actualizar Me gusta" });
      setTimeout(() => setToast({ visible: false, message: "" }), 2000);
    } finally {
      setLoading(false);
    }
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
      <SimpleToast visible={toast.visible} message={toast.message} />
    </>
  );
}