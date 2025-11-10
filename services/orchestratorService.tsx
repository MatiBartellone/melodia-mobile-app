const ORCH_BASE = process.env.EXPO_PUBLIC_ORCHESTRATOR_SERVICE_URL;

type EnqueuePayload = {
  endpoint: string;
  method: string;
  headers?: Record<string, string>;
  payload?: Record<string, any>;
  max_attempts: number;
  timeout: number;
};

type SchedulePayload = EnqueuePayload & {
  execute_at: string;
};

const handleResponse = async (response: Response) => {
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Error in orchestrator service");
  }
  return response.json();
};

export const enqueueTask = async (payload: EnqueuePayload): Promise<any> => {
  const response = await fetch(`${ORCH_BASE}/enqueue`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(response);
};

export const scheduleTask = async (payload: SchedulePayload): Promise<any> => {
  const response = await fetch(`${ORCH_BASE}/schedule`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(response);
};