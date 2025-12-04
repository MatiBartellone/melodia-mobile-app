import fetchWithAuth from "@/utils/fetchWithAuth";
import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";

let COVER_AI_SERVICE_URL =
  process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/cover" || "http://localhost:8001";

const getAccessToken = async (): Promise<string | null> =>
  await SecureStore.getItemAsync("access_token");

interface GenerateCoverResponse {
  cover_id: string;
  message: string;
  is_new: boolean;
}

interface GenerateCoverRequest {
  voice_id: string;
  song_id: string;
}

class CoverAIService {
  /**
   * Genera un cover de una canción con la voz seleccionada
   * @param voiceId - ID del artista/personaje (freddy_mercury, homero_simpson, michael_jackson, gustavo_cerati)
   * @param songId - ID de la canción original
   */
  async generateCover(
    voiceId: string,
    songId: string
  ): Promise<GenerateCoverResponse> {
    // Mock temporal
    const mockResponse: GenerateCoverResponse = {
      cover_id: `69173dff7b3f3d0a24d36a75`,
      message: Math.random() > 0.5 
        ? "Cover ya existe" 
        : "El cover se está creando en segundo plano. Estará listo en unos minutos",
      is_new: Math.random() > 0.5,
    };

    // Simular delay de red
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    return mockResponse;
  }
}

const coverAIService = new CoverAIService();
export default coverAIService;
