"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Button,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Text,
  TextInput,
  Textarea,
  Title,
} from "@mantine/core";
import {
  IconAlertCircle,
  IconAlertTriangle,
  IconCheck,
  IconClock,
  IconHistory,
  IconPencil,
  IconPlus,
  IconShieldCheck,
  IconTrash,
} from "@tabler/icons-react";
import {
  LuBan,
  LuCircleAlert,
  LuCircleCheck,
  LuCircleX,
  LuDollarSign,
  LuShieldCheck,
  LuShieldOff,
} from "react-icons/lu";
import AppShellLayout from "../components/AppShellLayout";
import { StatusLabel } from "../components/StatusLabel";
import { useAppStore } from "../store/useAppStore";

const UUID_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/;

type AssetRightsPolicyRecord = {
  id: string;
  subjectId: string;
  allowResale: boolean;
  allowTransfer: boolean;
  allowCommercialUse: boolean;
  royaltyRequired: boolean;
  status: "active" | "revoked" | string;
  policyVersion?: number;
  notes?: string | null;
  effectiveAt?: string | null;
  revokedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
};

type PolicyCheckResponse = {
  allowed: boolean;
  reason?: string;
  royaltyRequired: boolean | null;
  policyId: string | null;
};

type ActionExecuteResponse = {
  executed: boolean;
  action: string;
  subjectId: string;
  royaltyRequired: boolean | null;
  policyId: string | null;
};

type CheckResultState = {
  allowed: boolean;
  reason: string;
  royaltyRequired: boolean | null;
  policyId: string | null;
  error?: boolean;
};

type EnforcementResultState = {
  action: "resale" | "transfer";
  allowed: boolean;
  summary: string;
  royaltyRequired: boolean | null;
  policyId: string | null;
};

type AuditLogEntry = {
  id: string | number;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  actorType?: string | null;
  details?: Record<string, unknown> | null;
  createdAt: string;
};

type ApiError = Error & {
  status?: number;
  payload?: unknown;
};

type AssetRightsAction =
  | "create"
  | "update"
  | "revoke"
  | "check_resale"
  | "check_transfer"
  | "enforce_resale"
  | "enforce_transfer";

function getStoredAuth() {
  const state = useAppStore.getState();
  const hasWindow = typeof window !== "undefined";
  const sessionToken = hasWindow ? sessionStorage.getItem("accessToken") : null;
  const localToken = hasWindow ? localStorage.getItem("accessToken") : null;
  const token = state.token || sessionToken || localToken || null;

  const sessionSubjectId = hasWindow ? sessionStorage.getItem("subjectId") : null;
  const localSubjectId = hasWindow ? localStorage.getItem("subjectId") : null;
  const subjectId =
    state.subjectId ||
    (sessionToken ? sessionSubjectId || localSubjectId : localSubjectId || sessionSubjectId) ||
    "";
  return { token, subjectId };
}

function formatRoyaltyLabel(royaltyRequired: unknown) {
  if (royaltyRequired === true) return "Royalty required: Yes";
  if (royaltyRequired === false) return "Royalty required: No";
  return "Royalty required: N/A";
}

function getErrMessage(error: unknown) {
  return error instanceof Error ? error.message : "Request failed";
}

function formatDateTime(value?: string | null) {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleString();
}

/** Helper for authenticated API calls */
async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const { token } = getStoredAuth();
  const headers = new Headers(init?.headers);
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const resp = await fetch(url, {
    credentials: "include",
    ...init,
    headers,
  });
  if (!resp.ok) {
    const errBody = await resp.json().catch(() => ({}));
    const err: ApiError = new Error(errBody?.message ?? errBody?.error ?? `Request failed ${resp.status}`);
    err.status = resp.status;
    err.payload = errBody;
    throw err;
  }
  return resp.json();
}

export default function AssetRightsPage() {
  const storeSubjectId = useAppStore((state) => state.subjectId);
  const setStoreSubjectId = useAppStore((state) => state.setSubjectId);

  const [subjectId, setSubjectId] = useState("");
  const validUuid = UUID_REGEX.test(subjectId);

  const [policy, setPolicy] = useState<AssetRightsPolicyRecord | null>(null);
  const [allowResale, setAllowResale] = useState(false);
  const [allowTransfer, setAllowTransfer] = useState(false);
  const [allowCommercialUse, setAllowCommercialUse] = useState(false);
  const [royaltyRequired, setRoyaltyRequired] = useState(true);
  const [notes, setNotes] = useState("");
  const [loadingActions, setLoadingActions] = useState<Partial<Record<AssetRightsAction, boolean>>>({});
  const pendingActionsRef = useRef<Partial<Record<AssetRightsAction, boolean>>>({});
  const [msg, setMsg] = useState<string | null>(null);

  const startAction = (actionKey: AssetRightsAction) => {
    if (pendingActionsRef.current[actionKey]) return false;
    pendingActionsRef.current[actionKey] = true;
    setLoadingActions((prev) => ({ ...prev, [actionKey]: true }));
    return true;
  };

  const finishAction = (actionKey: AssetRightsAction) => {
    pendingActionsRef.current[actionKey] = false;
    setLoadingActions((prev) => ({ ...prev, [actionKey]: false }));
  };
  const [msgType, setMsgType] = useState<"success" | "info" | "error">("success");

  const [resaleCheckResult, setResaleCheckResult] = useState<CheckResultState | null>(null);
  const [transferCheckResult, setTransferCheckResult] = useState<CheckResultState | null>(null);
  const [enforcementResult, setEnforcementResult] = useState<EnforcementResultState | null>(null);

  const [auditEntries, setAuditEntries] = useState<AuditLogEntry[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);

  const loadPolicyAudit = useCallback(async (targetPolicyId?: string, targetSubjectId?: string) => {
    setAuditLoading(true);
    setAuditError(null);
    try {
      const { token } = getStoredAuth();
      if (!token) {
        setAuditEntries([]);
        return;
      }
      const response = await fetch("/api/audit-log", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error(`Audit log returned ${response.status}`);
      }
      const data: unknown = await response.json();
      if (
        !data ||
        typeof data !== "object" ||
        (data as { source?: unknown }).source !== "backend" ||
        !Array.isArray((data as { logs?: unknown }).logs)
      ) {
        setAuditEntries([]);
        return;
      }

      const logs = (data as { logs: AuditLogEntry[] }).logs;
      const filtered = logs.filter((entry) => {
        if (entry.entityType !== "AssetRightsPolicy" && !entry.action?.startsWith("asset_rights.")) {
          return false;
        }
        const detailsSubjectId =
          entry.details && typeof entry.details.subjectId === "string" ? entry.details.subjectId : null;
        if (targetPolicyId && entry.entityId === targetPolicyId) return true;
        if (targetSubjectId && detailsSubjectId === targetSubjectId) return true;
        return false;
      });
      setAuditEntries(filtered.slice().reverse().slice(0, 10));
    } catch (error: unknown) {
      setAuditEntries([]);
      setAuditError(getErrMessage(error));
    } finally {
      setAuditLoading(false);
    }
  }, []);

  // Keep Subject UUID synced automatically when Zustand updates
  useEffect(() => {
    if (!storeSubjectId) return;
    const timer = window.setTimeout(() => {
      setSubjectId((current) => (current ? current : storeSubjectId));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [storeSubjectId]);

  // Load current user policy on mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const { token, subjectId: initialStoredSubjectId } = getStoredAuth();
      let resolvedSubjectId = initialStoredSubjectId;
      if (resolvedSubjectId) {
        setSubjectId(resolvedSubjectId);
      }

      void (async () => {
        try {
          const data = await apiFetch<AssetRightsPolicyRecord>("/api/asset-rights/me");
          setPolicy(data);
          if (data?.subjectId && UUID_REGEX.test(data.subjectId)) {
            resolvedSubjectId = data.subjectId;
            setSubjectId(data.subjectId);
            if (!useAppStore.getState().subjectId) {
              setStoreSubjectId(data.subjectId);
            }
          }
          setAllowResale(data?.allowResale ?? false);
          setAllowTransfer(data?.allowTransfer ?? false);
          setAllowCommercialUse(data?.allowCommercialUse ?? false);
          setRoyaltyRequired(data?.royaltyRequired ?? true);
          setNotes(data?.notes ?? "");
          setMsg("Current policy loaded");
          setMsgType("success");
          void loadPolicyAudit(data?.id, resolvedSubjectId);
        } catch (e: unknown) {
          const apiErr = e as ApiError;
          const errMessage = getErrMessage(e);

          if (apiErr.status === 404) {
            if (!resolvedSubjectId && token) {
              try {
                const consentData = await apiFetch<{ subjectId?: unknown }>("/api/consent");
                if (typeof consentData?.subjectId === "string" && UUID_REGEX.test(consentData.subjectId)) {
                  resolvedSubjectId = consentData.subjectId;
                  setSubjectId(consentData.subjectId);
                  setStoreSubjectId(consentData.subjectId);
                }
              } catch {
                // Keep empty subjectId so user is prompted to complete enrollment
              }
            }

            if (errMessage.toLowerCase().includes("no identity subject")) {
              setMsg("No identity subject is linked to this account. Please sign in and complete identity enrollment.");
              setMsgType("error");
            } else if (!resolvedSubjectId || !UUID_REGEX.test(resolvedSubjectId)) {
              setMsg("No Subject UUID found. Please sign in and complete identity enrollment.");
              setMsgType("error");
            } else {
              setMsg("No asset rights policy exists yet. Create your first policy.");
              setMsgType("info");
            }
          } else if (apiErr.status === 401) {
            setMsg("Please sign in and complete identity enrollment to view or create your policy.");
            setMsgType("error");
          } else {
            setMsg(errMessage);
            setMsgType("error");
          }

          if (resolvedSubjectId) {
            void loadPolicyAudit(undefined, resolvedSubjectId);
          }
        }
      })();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadPolicyAudit, setStoreSubjectId]);

  const createPolicy = async () => {
    if (!validUuid) {
      setMsg("No valid Subject UUID found. Please sign in and complete identity enrollment first.");
      setMsgType("error");
      return;
    }
    if (!startAction("create")) return;
    try {
      const payload = {
        subjectId,
        allowResale,
        allowTransfer,
        allowCommercialUse,
        royaltyRequired,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      };
      const data = await apiFetch<AssetRightsPolicyRecord>("/api/asset-rights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      setPolicy(data);
      setAllowResale(data?.allowResale ?? false);
      setAllowTransfer(data?.allowTransfer ?? false);
      setAllowCommercialUse(data?.allowCommercialUse ?? false);
      setRoyaltyRequired(data?.royaltyRequired ?? true);
      setNotes(data?.notes ?? "");
      setMsg(`Policy created successfully (Royalty required: ${data?.royaltyRequired ? "Yes" : "No"}).`);
      setMsgType("success");
      void loadPolicyAudit(data?.id, data?.subjectId || subjectId);
    } catch (e: unknown) {
      setMsg(getErrMessage(e));
      setMsgType("error");
    } finally {
      finishAction("create");
    }
  };

  const updatePolicy = async () => {
    if (!policy?.id) {
      setMsg("Load a policy first before updating.");
      setMsgType("error");
      return;
    }
    if (!startAction("update")) return;
    try {
      const payload = {
        allowResale,
        allowTransfer,
        allowCommercialUse,
        royaltyRequired,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      };
      const data = await apiFetch<AssetRightsPolicyRecord>(`/api/asset-rights/${policy.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      setPolicy(data);
      setAllowResale(data?.allowResale ?? false);
      setAllowTransfer(data?.allowTransfer ?? false);
      setAllowCommercialUse(data?.allowCommercialUse ?? false);
      setRoyaltyRequired(data?.royaltyRequired ?? true);
      setNotes(data?.notes ?? "");
      setMsg(`Policy updated – version ${data.policyVersion ?? 1} (Royalty required: ${data?.royaltyRequired ? "Yes" : "No"})`);
      setMsgType("success");
      void loadPolicyAudit(data?.id, data?.subjectId || subjectId);
    } catch (e: unknown) {
      setMsg(getErrMessage(e));
      setMsgType("error");
    } finally {
      finishAction("update");
    }
  };

  const revokePolicy = async () => {
    if (!policy?.id) {
      setMsg("Load a policy first before revoking.");
      setMsgType("error");
      return;
    }
    if (!confirm("Are you sure you want to REVOKE this policy?")) return;
    if (!startAction("revoke")) return;
    try {
      const data = await apiFetch<AssetRightsPolicyRecord>(`/api/asset-rights/${policy.id}/revoke`, {
        method: "PATCH",
      });
      setPolicy(data);
      setMsg("Policy revoked.");
      setMsgType("success");
      void loadPolicyAudit(data?.id, data?.subjectId || subjectId);
    } catch (e: unknown) {
      setMsg(getErrMessage(e));
      setMsgType("error");
    } finally {
      finishAction("revoke");
    }
  };

  const checkPermission = async (action: "resale" | "transfer") => {
    if (!validUuid) {
      setMsg("Enter a valid Subject UUID to test.");
      setMsgType("error");
      return;
    }
    const actionKey: AssetRightsAction = action === "resale" ? "check_resale" : "check_transfer";
    if (!startAction(actionKey)) return;
    const setCheckState = action === "resale" ? setResaleCheckResult : setTransferCheckResult;
    try {
      const resp = await apiFetch<PolicyCheckResponse>("/api/asset-rights/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId, action }),
      });
      const royaltyText = formatRoyaltyLabel(resp.royaltyRequired);
      const isAllowed = resp.allowed === true;
      setCheckState({
        allowed: isAllowed,
        reason: resp.reason || (isAllowed ? "Action permitted by active policy." : "Action denied by policy."),
        royaltyRequired: resp.royaltyRequired,
        policyId: resp.policyId,
      });
      if (isAllowed) {
        setMsg(`ALLOWED: ${action.toUpperCase()} allowed (${royaltyText}) – ${resp.reason || ""}`);
        setMsgType("success");
      } else {
        setMsg(`DENIED: ${action.toUpperCase()} denied (${royaltyText}) – ${resp.reason || ""}`);
        setMsgType("error");
      }
      void loadPolicyAudit(resp.policyId || policy?.id, subjectId);
    } catch (e: unknown) {
      const errMessage = getErrMessage(e);
      setCheckState({
        allowed: false,
        reason: errMessage,
        royaltyRequired: null,
        policyId: null,
        error: true,
      });
      setMsg(`DENIED: ${action.toUpperCase()} denied – ${errMessage}`);
      setMsgType("error");
    } finally {
      finishAction(actionKey);
    }
  };

  const enforceAction = async (action: "resale" | "transfer") => {
    if (!validUuid) {
      setMsg("Enter a valid Subject UUID first.");
      setMsgType("error");
      return;
    }
    const actionKey: AssetRightsAction = action === "resale" ? "enforce_resale" : "enforce_transfer";
    if (!startAction(actionKey)) return;
    try {
      const endpoint = `/api/asset-rights/${subjectId}/${action}`;
      const resp = await apiFetch<ActionExecuteResponse>(endpoint, { method: "POST" });
      const royaltyText = formatRoyaltyLabel(resp.royaltyRequired);
      if (resp.executed === true) {
        const summary = `ALLOWED: ${action.toUpperCase()} authorized and logged (${royaltyText}, Policy ${resp.policyId ?? "N/A"}). No external payment or transfer transaction is executed.`;
        setEnforcementResult({
          action,
          allowed: true,
          summary,
          royaltyRequired: resp.royaltyRequired,
          policyId: resp.policyId,
        });
        setMsg(summary);
        setMsgType("success");
      } else {
        const summary = `DENIED: ${action.toUpperCase()} not authorized (${royaltyText}).`;
        setEnforcementResult({
          action,
          allowed: false,
          summary,
          royaltyRequired: resp.royaltyRequired,
          policyId: resp.policyId,
        });
        setMsg(summary);
        setMsgType("error");
      }
      void loadPolicyAudit(resp.policyId || policy?.id, subjectId);
    } catch (e: unknown) {
      const errMessage = getErrMessage(e);
      const summary = `DENIED: ${action.toUpperCase()} blocked – ${errMessage}`;
      setEnforcementResult({
        action,
        allowed: false,
        summary,
        royaltyRequired: null,
        policyId: policy?.id ?? null,
      });
      setMsg(summary);
      setMsgType("error");
      void loadPolicyAudit(policy?.id, subjectId);
    } finally {
      finishAction(actionKey);
    }
  };

  const statusLabel = useMemo(() => {
    if (!policy) return "No policy";
    return policy.status === "revoked" ? "Revoked" : "Active";
  }, [policy]);

  const statusColor = !policy ? "dimmed" : policy.status === "revoked" ? "red.7" : "success.7";
  const versionLabel = policy ? `v${policy.policyVersion ?? 1}` : "—";
  const royaltyLabel = policy ? (policy.royaltyRequired ? "Required" : "Not required") : "—";

  return (
    <AppShellLayout>
      {/* Page Header */}
      <Stack gap={6}>
        <Group gap="md">
          <StatusLabel icon={LuShieldCheck} label="Module 10" color="brand.7" tooltip="Asset Rights & Resale Governance" />
          {policy && (
            <StatusLabel
              icon={policy.status === "revoked" ? LuShieldOff : LuCircleCheck}
              label={statusLabel}
              color={policy.status === "revoked" ? "red.7" : "success.7"}
              tooltip={policy.status === "revoked" ? "Policy is revoked" : "Policy is active"}
            />
          )}
        </Group>
        <Title order={1} size={26}>Asset Rights &amp; Resale Policy</Title>
        <Text c="dimmed">
          Manage identity asset resale, commercial transfer, and royalty permissions enforced across downstream requests.
        </Text>
      </Stack>

      {msg && (
        <Alert
          color={msgType === "success" ? "success" : msgType === "info" ? "brand" : "red"}
          icon={
            msgType === "success" ? (
              <IconCheck size={16} />
            ) : msgType === "info" ? (
              <IconShieldCheck size={16} />
            ) : (
              <IconAlertCircle size={16} />
            )
          }
        >
          {msg}
        </Alert>
      )}

      {/* Summary Cards */}
      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
        <Paper p="md">
          <Group justify="space-between" align="center">
            <Text size="xs" c="dimmed" fw={600}>Policy Status</Text>
            <IconShieldCheck size={16} color="var(--mantine-color-brand-7)" />
          </Group>
          <Title order={2} mt="xs" c={statusColor}>{statusLabel}</Title>
          <Text size="xs" c="dimmed" mt={4} ff={policy ? "monospace" : undefined} truncate>
            {policy ? `Policy ${policy.id}` : "No active policy loaded"}
          </Text>
        </Paper>

        <Paper p="md">
          <Group justify="space-between" align="center">
            <Text size="xs" c="dimmed" fw={600}>Policy Version</Text>
            <IconHistory size={16} color="var(--mantine-color-brand-7)" />
          </Group>
          <Title order={2} mt="xs">{versionLabel}</Title>
          <Text size="xs" c="dimmed" mt={4}>
            {policy ? `Created ${formatDateTime(policy.createdAt)}` : "Not created yet"}
          </Text>
        </Paper>

        <Paper p="md">
          <Group justify="space-between" align="center">
            <Text size="xs" c="dimmed" fw={600}>Royalty Requirement</Text>
            <IconClock size={16} color="var(--mantine-color-brand-7)" />
          </Group>
          <Title
            order={2}
            mt="xs"
            c={!policy ? "dimmed" : policy.royaltyRequired ? "brand.7" : "dark.8"}
          >
            {royaltyLabel}
          </Title>
          <Text size="xs" c="dimmed" mt={4}>
            {policy
              ? policy.royaltyRequired
                ? "Royalties flagged on permitted actions"
                : "Royalty flag disabled on policy"
              : "Awaiting policy configuration"}
          </Text>
        </Paper>
      </SimpleGrid>

      {/* Identity Subject Section */}
      <Paper p="md">
        <Stack gap="sm">
          <Group justify="space-between" align="flex-start" wrap="wrap">
            <Stack gap={2}>
              <Title order={3} size={18}>Identity Subject</Title>
              <Text size="sm" c="dimmed">
                Specify the identity subject UUID to manage or verify policy rules. Actions require ownership of this subject.
              </Text>
            </Stack>
            <StatusLabel
              icon={validUuid ? LuCircleCheck : LuCircleAlert}
              label={validUuid ? "Valid UUID" : "Invalid UUID"}
              color={validUuid ? "success.7" : "red.7"}
              tooltip={validUuid ? "Subject UUID format is valid" : "Enter a valid UUID v4"}
            />
          </Group>
          <TextInput
            label="Subject UUID"
            placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            value={subjectId}
            onChange={(event) => setSubjectId(event.currentTarget.value.trim())}
            ff="monospace"
            error={
              !subjectId
                ? "No Subject UUID found. Please sign in and complete identity enrollment."
                : !validUuid
                  ? "Enter a valid RFC-4122 UUID."
                  : undefined
            }
          />
        </Stack>
      </Paper>

      {/* Policy Configuration & Current Record */}
      <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="md" style={{ alignItems: "start" }}>
        <Paper p="md">
          <Stack gap="md">
            <Stack gap={2}>
              <Title order={3} size={18}>Policy Configuration</Title>
              <Text size="sm" c="dimmed">
                Toggle explicit resale, transfer, and royalty rights before creating or updating the policy.
              </Text>
            </Stack>

            <Stack gap="sm">
              <Paper p="sm" bg="gray.0" withBorder={false}>
                <Group justify="space-between" wrap="nowrap">
                  <Stack gap={2}>
                    <Text size="sm" fw={600}>Allow Resale</Text>
                    <Text size="xs" c="dimmed">Permit commercial resale of derived voice or identity assets.</Text>
                  </Stack>
                  <Switch
                    aria-label="Allow Resale"
                    checked={allowResale}
                    onChange={(event) => setAllowResale(event.currentTarget.checked)}
                    color="brand"
                  />
                </Group>
              </Paper>

              <Paper p="sm" bg="gray.0" withBorder={false}>
                <Group justify="space-between" wrap="nowrap">
                  <Stack gap={2}>
                    <Text size="sm" fw={600}>Allow Commercial Use</Text>
                    <Text size="xs" c="dimmed">Permit commercial requests under this active policy.</Text>
                  </Stack>
                  <Switch
                    aria-label="Allow Commercial Use"
                    checked={allowCommercialUse}
                    onChange={(event) => setAllowCommercialUse(event.currentTarget.checked)}
                    color="brand"
                  />
                </Group>
              </Paper>

              <Paper p="sm" bg="gray.0" withBorder={false}>
                <Group justify="space-between" wrap="nowrap">
                  <Stack gap={2}>
                    <Text size="sm" fw={600}>Allow Transfer</Text>
                    <Text size="xs" c="dimmed">Permit transferring the identity clone or asset to another application.</Text>
                  </Stack>
                  <Switch
                    aria-label="Allow Transfer"
                    checked={allowTransfer}
                    onChange={(event) => setAllowTransfer(event.currentTarget.checked)}
                    color="brand"
                  />
                </Group>
              </Paper>

              <Paper p="sm" bg="gray.0" withBorder={false}>
                <Group justify="space-between" wrap="nowrap">
                  <Stack gap={2}>
                    <Text size="sm" fw={600}>Royalty Required</Text>
                    <Text size="xs" c="dimmed">Flag downstream permitted actions as requiring royalty settlement.</Text>
                  </Stack>
                  <Switch
                    aria-label="Royalty Required"
                    checked={royaltyRequired}
                    onChange={(event) => setRoyaltyRequired(event.currentTarget.checked)}
                    color="brand"
                  />
                </Group>
              </Paper>
            </Stack>

            <Textarea
              label="Notes"
              placeholder="Optional licensing terms or policy notes"
              value={notes}
              onChange={(event) => setNotes(event.currentTarget.value)}
              minRows={3}
            />

            <Group gap="sm">
              <Button
                leftSection={<IconPlus size={16} />}
                onClick={createPolicy}
                loading={Boolean(loadingActions.create)}
                disabled={!validUuid}
              >
                Create Policy
              </Button>
              <Button
                variant="default"
                leftSection={<IconPencil size={16} />}
                onClick={updatePolicy}
                loading={Boolean(loadingActions.update)}
                disabled={!policy?.id}
              >
                Update Policy
              </Button>
            </Group>

            <Divider />

            <Paper p="sm" bg="red.0" withBorder={false}>
              <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                <Stack gap={2}>
                  <Group gap={6} c="red.8">
                    <IconAlertTriangle size={15} />
                    <Text size="sm" fw={600} c="inherit">Danger Zone — Revoke Policy</Text>
                  </Group>
                  <Text size="xs" c="red.8">
                    Revoking immediately marks the policy revoked and blocks future resale or transfer authorization.
                  </Text>
                </Stack>
                <Button
                  color="red"
                  variant="light"
                  leftSection={<IconTrash size={16} />}
                  onClick={revokePolicy}
                  loading={Boolean(loadingActions.revoke)}
                  disabled={!policy?.id || policy.status === "revoked"}
                >
                  Revoke Policy
                </Button>
              </Group>
            </Paper>
          </Stack>
        </Paper>

        {/* Active Policy Details */}
        <Paper p="md">
          <Stack gap="sm">
            <Stack gap={2}>
              <Title order={3} size={18}>Active Policy Record</Title>
              <Text size="sm" c="dimmed">Live values returned from the backend asset rights registry.</Text>
            </Stack>

            {policy ? (
              <Table withRowBorders verticalSpacing="xs">
                <Table.Tbody>
                  <Table.Tr>
                    <Table.Td fw={600}>Policy ID</Table.Td>
                    <Table.Td ff="monospace" fz="xs">{policy.id}</Table.Td>
                  </Table.Tr>
                  <Table.Tr>
                    <Table.Td fw={600}>Subject ID</Table.Td>
                    <Table.Td ff="monospace" fz="xs">{policy.subjectId}</Table.Td>
                  </Table.Tr>
                  <Table.Tr>
                    <Table.Td fw={600}>Resale</Table.Td>
                    <Table.Td>
                      <StatusLabel
                        icon={policy.allowResale ? LuCircleCheck : LuCircleX}
                        label={policy.allowResale ? "Allowed" : "Denied"}
                        color={policy.allowResale ? "success.7" : "gray.6"}
                      />
                    </Table.Td>
                  </Table.Tr>
                  <Table.Tr>
                    <Table.Td fw={600}>Transfer</Table.Td>
                    <Table.Td>
                      <StatusLabel
                        icon={policy.allowTransfer ? LuCircleCheck : LuCircleX}
                        label={policy.allowTransfer ? "Allowed" : "Denied"}
                        color={policy.allowTransfer ? "success.7" : "gray.6"}
                      />
                    </Table.Td>
                  </Table.Tr>
                  <Table.Tr>
                    <Table.Td fw={600}>Royalty Required</Table.Td>
                    <Table.Td>
                      <StatusLabel
                        icon={policy.royaltyRequired ? LuDollarSign : LuCircleX}
                        label={policy.royaltyRequired ? "Yes" : "No"}
                        color={policy.royaltyRequired ? "brand.7" : "gray.6"}
                      />
                    </Table.Td>
                  </Table.Tr>
                  <Table.Tr>
                    <Table.Td fw={600}>Status</Table.Td>
                    <Table.Td>
                      <StatusLabel
                        icon={policy.status === "revoked" ? LuBan : LuCircleCheck}
                        label={policy.status === "revoked" ? "Revoked" : "Active"}
                        color={policy.status === "revoked" ? "red.7" : "success.7"}
                      />
                    </Table.Td>
                  </Table.Tr>
                  <Table.Tr>
                    <Table.Td fw={600}>Version</Table.Td>
                    <Table.Td>{policy.policyVersion ?? 1}</Table.Td>
                  </Table.Tr>
                  <Table.Tr>
                    <Table.Td fw={600}>Created</Table.Td>
                    <Table.Td>{formatDateTime(policy.createdAt)}</Table.Td>
                  </Table.Tr>
                </Table.Tbody>
              </Table>
            ) : (
              <Text size="sm" c="dimmed" py="md">
                No active policy is currently loaded for this account. Configure the switches on the left and click Create Policy.
              </Text>
            )}
          </Stack>
        </Paper>
      </SimpleGrid>

      {/* Permission Testing & Enforcement Testing */}
      <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="md" style={{ alignItems: "start" }}>
        {/* Permission Testing */}
        <Paper p="md">
          <Stack gap="md">
            <Stack gap={2}>
              <Title order={3} size={18}>Permission Testing</Title>
              <Text size="sm" c="dimmed">
                Query the rule check without executing an action to verify whether resale or transfer is allowed.
              </Text>
            </Stack>

            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
              <Paper p="sm" bg="gray.0" withBorder={false}>
                <Stack gap="xs">
                  <Group justify="space-between">
                    <Text size="sm" fw={600}>Resale check</Text>
                    {resaleCheckResult && (
                      <StatusLabel
                        icon={resaleCheckResult.allowed ? LuCircleCheck : LuCircleX}
                        label={resaleCheckResult.allowed ? "ALLOWED" : "DENIED"}
                        color={resaleCheckResult.allowed ? "success.7" : "red.7"}
                      />
                    )}
                  </Group>
                  <Button
                    variant="light"
                    color="brand"
                    onClick={() => checkPermission("resale")}
                    loading={Boolean(loadingActions.check_resale)}
                    fullWidth
                  >
                    Check Resale
                  </Button>
                  {resaleCheckResult && (
                    <Stack gap={2}>
                      <Text size="xs" c={resaleCheckResult.allowed ? "success.8" : "red.8"}>
                        {resaleCheckResult.reason}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {formatRoyaltyLabel(resaleCheckResult.royaltyRequired)}
                      </Text>
                    </Stack>
                  )}
                </Stack>
              </Paper>

              <Paper p="sm" bg="gray.0" withBorder={false}>
                <Stack gap="xs">
                  <Group justify="space-between">
                    <Text size="sm" fw={600}>Transfer check</Text>
                    {transferCheckResult && (
                      <StatusLabel
                        icon={transferCheckResult.allowed ? LuCircleCheck : LuCircleX}
                        label={transferCheckResult.allowed ? "ALLOWED" : "DENIED"}
                        color={transferCheckResult.allowed ? "success.7" : "red.7"}
                      />
                    )}
                  </Group>
                  <Button
                    variant="light"
                    color="brand"
                    onClick={() => checkPermission("transfer")}
                    loading={Boolean(loadingActions.check_transfer)}
                    fullWidth
                  >
                    Check Transfer
                  </Button>
                  {transferCheckResult && (
                    <Stack gap={2}>
                      <Text size="xs" c={transferCheckResult.allowed ? "success.8" : "red.8"}>
                        {transferCheckResult.reason}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {formatRoyaltyLabel(transferCheckResult.royaltyRequired)}
                      </Text>
                    </Stack>
                  )}
                </Stack>
              </Paper>
            </SimpleGrid>
          </Stack>
        </Paper>

        {/* Enforcement Testing */}
        <Paper p="md">
          <Stack gap="md">
            <Stack gap={2}>
              <Title order={3} size={18}>Enforcement Testing</Title>
              <Text size="sm" c="dimmed">
                Run the enforcement gate directly. Permitted calls are authorized and logged; disallowed calls return HTTP 403.
              </Text>
            </Stack>

            <Group gap="sm" grow>
              <Button
                color="success"
                variant="light"
                onClick={() => enforceAction("resale")}
                loading={Boolean(loadingActions.enforce_resale)}
              >
                Test Resale
              </Button>
              <Button
                color="brand"
                variant="light"
                onClick={() => enforceAction("transfer")}
                loading={Boolean(loadingActions.enforce_transfer)}
              >
                Test Transfer
              </Button>
            </Group>

            {enforcementResult ? (
              <Alert
                color={enforcementResult.allowed ? "success" : "red"}
                icon={enforcementResult.allowed ? <IconCheck size={16} /> : <IconAlertCircle size={16} />}
                title={`${enforcementResult.action.toUpperCase()} — ${enforcementResult.allowed ? "ALLOWED" : "BLOCKED"}`}
              >
                <Stack gap={4}>
                  <Text size="xs">{enforcementResult.summary}</Text>
                  <Text size="xs" c="dimmed">
                    {formatRoyaltyLabel(enforcementResult.royaltyRequired)}
                  </Text>
                </Stack>
              </Alert>
            ) : (
              <Text size="xs" c="dimmed">
                No enforcement test executed in this session yet.
              </Text>
            )}
          </Stack>
        </Paper>
      </SimpleGrid>

      {/* Policy Activity / Audit Section */}
      <Paper p="md">
        <Stack gap="md">
          <Group justify="space-between" align="center" wrap="wrap">
            <Stack gap={2}>
              <Title order={3} size={18}>Policy Activity &amp; Audit</Title>
              <Text size="sm" c="dimmed">
                Real policy lifecycle timestamps and backend audit log entries recorded for this policy.
              </Text>
            </Stack>
            <Button
              variant="default"
              size="xs"
              onClick={() => void loadPolicyAudit(policy?.id, subjectId)}
              loading={auditLoading}
            >
              Refresh Activity
            </Button>
          </Group>

          {policy && (
            <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
              <Paper p="sm" bg="gray.0" withBorder={false}>
                <Text size="xs" c="dimmed" fw={600}>Effective At</Text>
                <Text size="sm" mt={2}>{formatDateTime(policy.effectiveAt || policy.createdAt)}</Text>
              </Paper>
              <Paper p="sm" bg="gray.0" withBorder={false}>
                <Text size="xs" c="dimmed" fw={600}>Last Updated</Text>
                <Text size="sm" mt={2}>{formatDateTime(policy.updatedAt)}</Text>
              </Paper>
              <Paper p="sm" bg="gray.0" withBorder={false}>
                <Text size="xs" c="dimmed" fw={600}>Revoked At</Text>
                <Text size="sm" mt={2}>{formatDateTime(policy.revokedAt)}</Text>
              </Paper>
            </SimpleGrid>
          )}

          {auditError && (
            <Alert color="red" icon={<IconAlertCircle size={16} />}>
              Unable to load backend audit entries: {auditError}
            </Alert>
          )}

          {auditLoading ? (
            <Text size="sm" c="dimmed">Loading policy audit trail…</Text>
          ) : auditEntries.length > 0 ? (
            <Table.ScrollContainer minWidth={560}>
              <Table withRowBorders verticalSpacing="xs">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Event</Table.Th>
                    <Table.Th>Actor</Table.Th>
                    <Table.Th>Details</Table.Th>
                    <Table.Th>Timestamp</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {auditEntries.map((entry) => (
                    <Table.Tr key={String(entry.id)}>
                      <Table.Td fw={600} fz="xs">{entry.action}</Table.Td>
                      <Table.Td fz="xs">{entry.actorType || "system"}</Table.Td>
                      <Table.Td fz="xs" ff="monospace">
                        {entry.details ? JSON.stringify(entry.details) : "—"}
                      </Table.Td>
                      <Table.Td fz="xs">{formatDateTime(entry.createdAt)}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          ) : (
            <Text size="sm" c="dimmed">
              No backend audit entries recorded for this policy or subject yet.
            </Text>
          )}
        </Stack>
      </Paper>
    </AppShellLayout>
  );
}
