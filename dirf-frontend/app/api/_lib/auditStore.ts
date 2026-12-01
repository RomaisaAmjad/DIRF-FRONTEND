import crypto from "crypto";

export type AuditLogEntry = {
  id: number | string;
  action: string;
  actorType: string;
  actorId: string;
  entityType: string;
  entityId: string;
  previousHash: string;
  hash: string;
  details: Record<string, unknown>;
  createdAt: string;
};

export type MutationLogEntry = {
  id: string;
  tableName: string;
  recordId: string;
  operation: "INSERT" | "UPDATE" | "DELETE";
  actorType: string;
  actorId: string;
  oldData?: Record<string, unknown> | null;
  newData?: Record<string, unknown> | null;
  createdAt: string;
};

// Global in-memory fallback ledger across Next.js API routes in the same Node process
declare global {
  var __aegis_audit_logs: AuditLogEntry[] | undefined;
  var __aegis_mutation_logs: MutationLogEntry[] | undefined;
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

function computeHash(
  prevHash: string,
  action: string,
  details: Record<string, unknown>,
  actorType: string,
  actorId: string,
): string {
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
  details?: Record<string, unknown>;
  operation?: "INSERT" | "UPDATE" | "DELETE";
  oldData?: Record<string, unknown> | null;
  newData?: Record<string, unknown> | null;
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

function isAuditLogEntry(value: unknown): value is AuditLogEntry {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const entry = value as Record<string, unknown>;

  return (
    (typeof entry.id === "number" || typeof entry.id === "string") &&
    typeof entry.action === "string" &&
    typeof entry.actorType === "string" &&
    typeof entry.actorId === "string" &&
    typeof entry.previousHash === "string" &&
    typeof entry.hash === "string" &&
    typeof entry.details === "object" &&
    entry.details !== null &&
    !Array.isArray(entry.details)
  );
}

export function verifyAuditLedger(input: unknown = auditLogs) {
  if (!Array.isArray(input)) {
    return { chainValid: null, brokenEntryId: null, error: "Audit entries are not available for verification." };
  }

  if (!input.every(isAuditLogEntry)) {
    return { chainValid: null, brokenEntryId: null, error: "Audit entries are missing fields required for verification." };
  }

  const entries = input;
  const entriesByPreviousHash = new Map<string, AuditLogEntry>();

  for (const entry of entries) {
    if (entriesByPreviousHash.has(entry.previousHash)) {
      return { chainValid: false, brokenEntryId: entry.id };
    }
    entriesByPreviousHash.set(entry.previousHash, entry);
  }

  let previousHash = "0".repeat(64);
  const visited = new Set<AuditLogEntry>();
  for (let index = 0; index < entries.length; index += 1) {
    const entry = entriesByPreviousHash.get(previousHash);
    if (!entry || visited.has(entry)) {
      return { chainValid: false, brokenEntryId: null };
    }
    visited.add(entry);
    const expectedHash = computeHash(
      previousHash,
      entry.action,
      entry.details,
      entry.actorType,
      entry.actorId,
    );

    if (entry.hash !== expectedHash) {
      return { chainValid: false, brokenEntryId: entry.id };
    }

    previousHash = entry.hash;
  }

  if (
    visited.size !== entries.length ||
    new Set(entries.map((entry) => entry.hash)).size !== entries.length
  ) {
    return { chainValid: false, brokenEntryId: null };
  }

  return { chainValid: true, brokenEntryId: null };
}
