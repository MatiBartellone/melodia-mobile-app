import { useState, useEffect } from "react";
import metricsService from "@/services/metricsService";
import catalogService from "@/services/catalogService";
import { Song } from "@/types/song";

export function useRecommendations() {
  const [recommendations, setRecommendations] = useState<Song[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRecommendations = async () => {
    setLoading(true);
    setError(null);
    try {
      // Get affinity artists (up to 10 by default)
      const artistIds = await metricsService.getMyArtistsAffinity();
      console.log("Artist IDs for recommendations:", artistIds);

      // Fetch one song per artist
      const songPromises = artistIds.map(async (artistId) => {
        try {
          const song = await catalogService.getSongByArtistId(artistId);
          return song;
        } catch (error) {
          console.warn(`No song found for artist ${artistId}:`, error);
          return null;
        }
      });

      const songs = await Promise.all(songPromises);
      
      // Filter out null values and duplicates
      const validSongs = songs.filter((song): song is Song => song !== null);
      const uniqueSongs = Array.from(
        new Map(validSongs.map(song => [song.id, song])).values()
      );

      console.log("Recommended songs:", uniqueSongs);
      setRecommendations(uniqueSongs);
    } catch (error: any) {
      console.error("Error fetching recommendations:", error);
      setError(error.message || "Error al cargar recomendaciones");
      setRecommendations([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, []);

  return {
    recommendations,
    loading,
    error,
    refetch: fetchRecommendations,
  };
}
