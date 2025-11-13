// Tipos para el sistema de auditoría basados en el auth-service

export enum AuditEventType {
  NAME_CHANGE = 'name_change',
  STATUS_CHANGE = 'status_change',
  REGION_CHANGE = 'region_change',
  BLOCK = 'block',
  UNBLOCK = 'unblock',
  SCHEDULE = 'schedule',
  DEFAULT = 'default',
}

export enum AuditScope {
  GLOBAL = 'global',
  REGION = 'region',
}

export enum ContentType {
  SONG = 'song',
  COLLECTION = 'collection',
  USER = 'user',
}

export enum ReasonCode {
  DEFAULT = 'default',
  POLICY_VIOLATION = 'policy_violation',
  COPYRIGHT_INFRINGEMENT = 'copyright_infringement',
  INAPPROPRIATE_CONTENT = 'inappropriate_content',
  SPAM = 'spam',
  USER_REQUEST = 'user_request',
  ADMIN_REQUEST = 'admin_request',
  LICENSING_ISSUE = 'licensing_issue',
  LICENSE_EXPIRED = 'license_expired',
  LICENSE_RESOLVED = 'license_resolved',
  APPEAL_APPROVED = 'appeal_approved',
  APPEAL_REJECTED = 'appeal_rejected',
  TECHNICAL_ISSUE = 'technical_issue',
  CONTENT_UPDATE = 'content_update',
  ROUTINE_MAINTENANCE = 'routine_maintenance',
  SECURITY_CONCERN = 'security_concern',
  SCHEDULED_PUBLICATION = 'scheduled_publication',
}

export interface AuditLogCreate {
  content_id: string;
  content_type: ContentType;
  event_type: AuditEventType;
  event_description?: string;
  scope: AuditScope;
  changes_description?: string;
  reason_code?: ReasonCode;
  reason_description?: string;
}

export interface AuditLogResponse {
  id: string;
  content_id: string;
  content_type: ContentType;
  event_type: AuditEventType;
  event_description?: string;
  user_id: string;
  user_name?: string;
  scope: AuditScope;
  changes_description?: string;
  reason_code?: ReasonCode;
  reason_description?: string;
  timestamp: string; // ISO string
}