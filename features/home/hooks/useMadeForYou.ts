import { useState, useEffect } from "react";
import { HomeSection, HomeCard } from "../types";
import { recommendationsService } from "@/services/recommendationsService";
import { useUser } from '@/context/user-context';

export const useMadeForYou = () => {
  const { user } = useUser();
  const [section, setSection] = useState<HomeSection | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMadeForYou = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // Solo obtener datos de recommendations (ya incluye playlist_id del servicio de playlists)
      const recommendationsData = await recommendationsService.getMadeForYou();
      
      const cards: HomeCard[] = [];
      
      // Agregar Discover Weekly si existe
      if (recommendationsData.discover_weekly) {
        const dw = recommendationsData.discover_weekly;
        cards.push({
          id: dw.playlist_id || dw.id,
          collection_id: dw.playlist_id || dw.id,
          title: dw.title,
          subtitle: dw.subtitle,
          imageUrl: dw.cover_url, // Ya tiene la imagen fija de Cloudinary
          songsIds: dw.song_ids,
          isMadeForYou: true,
          madeForYouType: "discover_weekly",
        } as HomeCard);
      }
      
      // Agregar Daily Mixes
      if (recommendationsData.daily_mixes?.length > 0) {
        for (const mix of recommendationsData.daily_mixes) {
          cards.push({
            id: mix.playlist_id || mix.id,
            collection_id: mix.playlist_id || mix.id,
            title: mix.title,
            subtitle: mix.subtitle, // Ya contiene los artistas representativos
            imageUrl: mix.cover_url,
            songsIds: mix.song_ids,
            isMadeForYou: true,
            madeForYouType: "daily_mix",
          } as HomeCard);
        }
      }
      
      if (cards.length > 0) {
        setSection({
          title: `Hecho para ${user?.username || "ti"}`,
          cards,
        });
      } else {
        setSection(null);
      }
    } catch (err) {
      console.error("Error loading Made For You:", err);
      setError(err instanceof Error ? err.message : "Error desconocido");
      setSection(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMadeForYou();
  }, [user?.username]);

  const refresh = () => {
    loadMadeForYou();
  };

  return {
    section,
    isLoading,
    error,
    refresh,
  };
};
