import fetchWithAuth from "@/utils/fetchWithAuth";
import { 
  AuditLogCreate, 
  AuditLogResponse, 
  ContentType, 
  AuditEventType, 
  AuditScope, 
  ReasonCode 
} from "@/types/audit";

const AUDIT_BASE_URL = process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/auth";

class AuditService {
  
  /**
   * Crear un log de auditoría
   */
  async createAuditLog(auditData: AuditLogCreate): Promise<AuditLogResponse> {
    const response = await fetchWithAuth(`${AUDIT_BASE_URL}/audit-log`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(auditData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Error creating audit log:', errorText);
      throw new Error(`Failed to create audit log: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Log para programación de contenido
   */
  async logContentScheduling(
    contentId: string,
    contentType: 'song' | 'collection' | 'user',
    scheduledDate: string,
    scope: 'global' | 'region' = 'global',
    reason?: {
      code?: string;
      description?: string;
    }
  ): Promise<AuditLogResponse> {
    return this.createAuditLog({
      content_id: contentId,
      content_type: contentType as ContentType,
      event_type: AuditEventType.SCHEDULE,
      event_description: `Contenido programado para publicación - ${contentType}`,
      scope: scope as AuditScope,
      changes_description: `Programado para: ${scheduledDate}`,
      reason_code: (reason?.code as ReasonCode) || ReasonCode.SCHEDULED_PUBLICATION,
      reason_description: reason?.description || `Publicación programada para ${scheduledDate}`,
    });
  }

  /**
   * Log para cambio de estado
   */
  async logStatusChange(
    contentId: string,
    contentType: 'song' | 'collection' | 'user',
    scope: 'global' | 'region',
    oldStatus: string,
    newStatus: string,
    reason?: {
      code?: string;
      description?: string;
    }
  ): Promise<AuditLogResponse> {
    return this.createAuditLog({
      content_id: contentId,
      content_type: contentType as ContentType,
      event_type: AuditEventType.STATUS_CHANGE,
      event_description: `Estado cambió de ${oldStatus} a ${newStatus}`,
      scope: scope as AuditScope,
      changes_description: `Estado anterior: ${oldStatus}, nuevo estado: ${newStatus}`,
      reason_code: (reason?.code as ReasonCode) || ReasonCode.DEFAULT,
      reason_description: reason?.description,
    });
  }
}

export const auditService = new AuditService();