import crypto from "crypto";

export type AuditLogEntry = {
  id: number;
  action: string;
  actorType: string;
  actorId: string;
  entityType: string;
  entityId: string;
  previousHash: string;
  hash: string;
  details: any;
  createdAt: string;
};

export type MutationLogEntry = {
  id: string;
  tableName: string;
  recordId: string;
  operation: "INSERT" | "UPDATE" | "DELETE";
  actorType: string;
  actorId: string;
  oldData?: any;
  newData?: any;
  createdAt: string;
};

// Global in-memory fallback ledger across Next.js API routes in the same Node process
declare global {
  // eslint-disable-next-line no-var
  var __aegis_audit_logs: AuditLogEntry[] | undefined;
  // eslint-disable-next-line no-var
  var __aegis_mutation_logs: MutationLogEntry[] | undefined;
  // eslint-disable-next-line no-var
  var __aegis_latest_permissions: { voice: boolean; ai: boolean; comm: boolean; status: string } | undefined;
}

if (!globalThis.__aegis_audit_logs) {
  globalThis.__aegis_audit_logs = [];
}
if (!globalThis.__aegis_mutation_logs) {
  globalThis.__aegis_mutation_logs = [];
}

export function setLatestServerPermissions(perms: { voice: boolean; ai: boolean; comm: boolean; status: string }) {
  globalThis.__aegis_latest_permissions = perms;
}

export function getLatestServerPermissions() {
  return globalThis.__aegis_latest_permissions;
}

const auditLogs = globalThis.__aegis_audit_logs;
const mutationLogs = globalThis.__aegis_mutation_logs;

function computeHash(prevHash: string, action: string, details: any, actorType: string, actorId: string): string {
  const payload = prevHash + action + actorType + actorId + JSON.stringify(details);
  return crypto.createHash("sha256").update(payload).digest("hex");
}

export function recordAuditAndMutation({
  action,
  entityId,
  actorType = "identity_subject",
  actorId = "user-1",
  details = {},
  operation = "INSERT",
  oldData = null,
  newData = null,
}: {
  action: string;
  entityId: string;
  actorType?: string;
  actorId?: string;
  details?: any;
  operation?: "INSERT" | "UPDATE" | "DELETE";
  oldData?: any;
  newData?: any;
}) {
  const prevHash =
    auditLogs.length > 0
      ? auditLogs[auditLogs.length - 1].hash
      : "0".repeat(64);

  const hash = computeHash(prevHash, action, details, actorType, actorId);
  const now = new Date().toISOString();

  const auditEntry: AuditLogEntry = {
    id: auditLogs.length + 1,
    action,
    actorType,
    actorId,
    entityType: "ConsentRecord",
    entityId,
    previousHash: prevHash,
    hash,
    details,
    createdAt: now,
  };

  const mutationEntry: MutationLogEntry = {
    id: crypto.randomUUID(),
    tableName: "ConsentRecords",
    recordId: entityId,
    operation,
    actorType,
    actorId,
    oldData,
    newData,
    createdAt: now,
  };

  auditLogs.push(auditEntry);
  mutationLogs.unshift(mutationEntry); // newest first

  return { auditEntry, mutationEntry };
}

export function getAuditLedger(): AuditLogEntry[] {
  return auditLogs;
}

export function getMutationLedger(): MutationLogEntry[] {
  return mutationLogs;
}
