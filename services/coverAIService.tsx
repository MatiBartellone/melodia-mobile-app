import fetchWithAuth from "@/utils/fetchWithAuth";
import * as SecureStore from "expo-secure-store";

let COVER_AI_SERVICE_URL =
  process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/orchestrator" || "http://localhost:8007";

const getAccessToken = async (): Promise<string | null> =>
  await SecureStore.getItemAsync("access_token");

interface GenerateCoverResponse {
  cover_id: string;
  message: string;
  is_new: boolean;
}

interface GenerateCoverRequest {
  song_id: string;
  voice_model: string;
}

interface OrchestratorRequest {
  path: string;
  method: string;
  payload: GenerateCoverRequest;
}

interface OrchestratorResponse {
  message: string;
  result: {
    status_code: number;
    content: GenerateCoverResponse;
    service_used: string;
    total_attempts: number;
  };
}

class CoverAIService {
  /**
   * Genera un cover de una canción con la voz seleccionada
   * @param voiceId - ID del artista/personaje (freddy_mercury, homero_simpson, michael_jackson, gustavo_cerati)
   * @param songId - ID de la canción original
   * @returns Respuesta con el cover_id, mensaje e indicador is_new
   */
  async generateCover(
    voiceId: string,
    songId: string
  ): Promise<GenerateCoverResponse> {
    
    const orchestratorRequest: OrchestratorRequest = {
      path: "/api/v1/covers",
      method: "POST",
      payload: {
        song_id: songId,
        voice_model: voiceId,
      },
    };

    const response = await fetchWithAuth(
      `${COVER_AI_SERVICE_URL}/cover`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(orchestratorRequest),
      }
    );

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.detail || error.message || "Error al generar el cover");
    }

    const orchestratorResponse: OrchestratorResponse = await response.json();
    
    // Extraigo la respuesta real del cover service desde result.content
    return orchestratorResponse.result.content;
  }

  /**
   * Obtiene el estado de un cover
   * @param coverId - ID del cover
   */
  async getCoverStatus(coverId: string): Promise<any> {
    const token = await getAccessToken();
    const response = await fetchWithAuth(
      `${COVER_AI_SERVICE_URL}/api/v1/covers/${coverId}/status`,
      {
        method: "GET",
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
        },
      }
    );

    if (!response.ok) {
      throw new Error("Error al obtener el estado del cover");
    }

    return await response.json();
  }

  /**
   * Lista los covers generados por el usuario
   */
  async listUserCovers(): Promise<any[]> {
    const token = await getAccessToken();
    const response = await fetchWithAuth(
      `${COVER_AI_SERVICE_URL}/api/v1/covers/user`,
      {
        method: "GET",
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
        },
      }
    );

    if (!response.ok) {
      throw new Error("Error al listar los covers");
    }

    return await response.json();
  }
}

const coverAIService = new CoverAIService();
export default coverAIService;
