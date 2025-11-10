import fetchWithAuth from "@/utils/fetchWithAuth";

const ORCHESTRATOR_BASE = process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/orchestrator";
const CATALOG_SERVICE_URL = process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/catalog";

export interface ScheduledTaskRequest {
  endpoint: string;
  method: string;
  headers?: Record<string, string>;
  payload?: Record<string, any>;
  execute_at: string; // ISO datetime string
  max_attempts?: number;
  timeout?: number;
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

class OrchestratorService {
  
  /**
   * Schedule a task to be executed at a specific date/time
   */
  async scheduleTask(task: ScheduledTaskRequest): Promise<ScheduledTaskResponse> {
    const response = await fetchWithAuth(`${ORCHESTRATOR_BASE}/schedule`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(task),
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to schedule task: ${response.statusText} - ${errorText}`);
    }
    
    const result = await response.json();
    return result;
  }

  /**
   * Schedule collection publication to be executed at a specific date/time
   */
  async scheduleCollectionPublication(
    collectionId: string,
    executeAt: Date
  ): Promise<ScheduledTaskResponse> {
    // El orchestrator programa el TRY-PUBLISH para que se ejecute en la fecha programada
    // try-publish verifica si es el momento correcto basándose en scheduled_date
    const endpoint = `${CATALOG_SERVICE_URL}/collection/${encodeURIComponent(collectionId)}/try-publish`;
    
    const taskRequest: ScheduledTaskRequest = {
      endpoint,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      payload: {
        publish_date: executeAt.toISOString() // Enviamos la fecha actual para la comparación
      },
      execute_at: executeAt.toISOString(),
      max_attempts: 3,
      timeout: 30,
    };

    return this.scheduleTask(taskRequest);
  }
}

export const orchestratorService = new OrchestratorService();