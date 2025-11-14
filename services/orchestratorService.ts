import fetchWithAuth from "@/utils/fetchWithAuth";
import { auditService } from "./auditService";

const ORCHESTRATOR_BASE =
  process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/orchestrator";
const CATALOG_SERVICE_URL =
  process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/catalog";

export interface EnqueuedTaskRequest {
  endpoint: string;
  method: string;
  headers?: Record<string, string>;
  payload?: Record<string, any>;
  max_attempts?: number;
  timeout?: number;
}

export interface ScheduledTaskRequest extends EnqueuedTaskRequest {
  execute_at: string;
}

export interface EnqueuedTaskResponse {
  message: string;
  task: {
    id: string;
    endpoint: string;
    method: string;
    status: string;
    created_at: string;
  };
}

export interface ScheduledTaskResponse {
  message: string;
  task: {
    id: string;
    endpoint: string;
    method: string;
    execute_at: string;
    status: string;
    created_at: string;
  };
}

const handleResponse = async (response: Response) => {
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Error in orchestrator service");
  }
  return response.json();
};

class OrchestratorService {
  /**
   * Enqueue a task to be executed as soon as possible
   */
  async enqueueTask(payload: EnqueuedTaskRequest): Promise<any> {
    const response = await fetch(`${ORCHESTRATOR_BASE}/enqueue`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  }

  /**
   * Schedule a task to be executed at a specific date/time
   */
  async scheduleTask(
    task: ScheduledTaskRequest
  ): Promise<ScheduledTaskResponse> {
    const response = await fetchWithAuth(`${ORCHESTRATOR_BASE}/schedule`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(task),
    });

    return handleResponse(response);
  }

  /**
   * Schedule collection publication to be executed at a specific date/time
   */
  async scheduleCollectionPublication(
    collectionId: string,
    executeAt: Date
  ): Promise<ScheduledTaskResponse> {
    try {
      // El orchestrator programa el TRY-PUBLISH para que se ejecute en la fecha programada
      // try-publish verifica si es el momento correcto basándose en scheduled_date
      const endpoint = `${CATALOG_SERVICE_URL}/collection/${encodeURIComponent(
        collectionId
      )}/try-publish`;

      // Obtener el token de autenticación desde authService
      const { authService } = await import("@/services/authService");
      const token = await authService.getAccessToken();

      const taskRequest: ScheduledTaskRequest = {
        endpoint,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        payload: {
          publish_date: executeAt.toISOString(), // Enviamos la fecha actual para la comparación
        },
        execute_at: executeAt.toISOString(),
        max_attempts: 3,
        timeout: 30,
      };

      // Programar la tarea en el orchestrator
      const result = await this.scheduleTask(taskRequest);

      // Crear log de auditoría para el registro de programación
      try {
        await auditService.logContentScheduling(
          collectionId,
          "collection",
          executeAt.toISOString(),
          "global",
          {
            code: "scheduled_publication",
            description: `Colección programada para publicación automática el ${executeAt.toLocaleString()}`,
          }
        );
        console.log(
          "Audit log created for collection scheduling:",
          collectionId
        );
      } catch (auditError) {
        // No fallar la operación principal si falla el audit log
        console.error(
          "Failed to create audit log for collection scheduling:",
          auditError
        );
      }

      return result;
    } catch (error) {
      console.error("Error scheduling collection publication:", error);
      throw error;
    }
  }
}

export const orchestratorService = new OrchestratorService();
