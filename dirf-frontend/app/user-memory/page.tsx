"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ActionIcon,
  Alert,
  Button,
  CopyButton,
  Divider,
  Group,
  Loader,
  Modal,
  Paper,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Textarea,
  TextInput,
  Title,
  Tooltip,
} from "@mantine/core";
import {
  IconAlertCircle,
  IconCheck,
  IconCopy,
  IconDownload,
  IconLock,
  IconRefresh,
  IconShieldCheck,
  IconTrash,
} from "@tabler/icons-react";
import {
  LuBan,
  LuCircleAlert,
  LuCircleCheck,
  LuCircleX,
  LuFileText,
  LuHistory,
  LuMic,
} from "react-icons/lu";
import AppShellLayout from "../components/AppShellLayout";
import PermissionDrawer from "../components/PermissionDrawer";
import { StatusLabel } from "../components/StatusLabel";
import { useAppStore, type ConsentRecordInfo } from "../store/useAppStore";

type DriftHistoryItem = {
  id: string;
  snapshotId: string;
  driftScore: number | null;
  driftLevel: string | null;
  rollingBaseline: number | null;
  windowSize: number | null;
  computedAt: string | null;
  snapshot: {
    similarity: number | null;
    decision: string | null;
    modelName: string | null;
    modelVersion: string | null;
    capturedAt: string | null;
  } | null;
};

type DeletionRequestInfo = {
  id: string;
  subjectId: string;
  userId: string;
  status: string;
  reason: string | null;
  requestedAt: string | null;
  completedAt: string | null;
  summary: Record<string, unknown> | null;
  failureReason: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
};

type UserMemoryOverview = {
  identityProfile: {
    userId: string;
    subjectId: string;
    fullName: string | null;
    email: string | null;
    displayName: string | null;
    externalRef: string | null;
    accountActive: boolean;
    createdAt: string | null;
    dataCapturedAt: string | null;
  };
  consent: {
    hasRecord: boolean;
    consentId: string | null;
    storedStatus: string | null;
    effectiveStatus: "granted" | "expired" | "revoked" | "none" | string;
    consentVersion: string | null;
    grantedAt: string | null;
    expiresAt: string | null;
    revokedAt: string | null;
    permissions: {
      voiceVerification: boolean;
      aiTraining: boolean;
      commercialUse: boolean;
    };
  };
  modalities: {
    voice: {
      enrolled: boolean;
      capturedAt: string | null;
    };
    text: {
      enrolled: boolean;
      updatedAt: string | null;
    };
  };
  behavioralMemory: {
    snapshotCount: number;
    latestDriftLevel: string | null;
    latestDriftScore: number | null;
    latestSimilarity: number | null;
    latestDecision: string | null;
    lastCapturedAt: string | null;
    recentHistory: DriftHistoryItem[];
  };
  provenanceSummary?: {
    tagCount: number;
    latestCapturedAt: string | null;
  };
  latestDeletionRequest: DeletionRequestInfo | null;
};

type DeletionCompletedResult = {
  request: DeletionRequestInfo;
  auditCertificate: {
    auditLogId?: string | number;
    action?: string;
    hash?: string;
    createdAt?: string;
  } | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleString();
}

function maskSubjectId(id: string | null | undefined): string {
  if (!id) return "Not available";
  if (id.length <= 12) return id;
  return `${id.slice(0, 8)}...${id.slice(-4)}`;
}

function consentStatusBadge(status: string | undefined) {
  switch (status) {
    case "granted":
      return { label: "Granted", color: "teal" };
    case "expired":
      return { label: "Expired", color: "orange" };
    case "revoked":
      return { label: "Revoked", color: "red" };
    case "none":
    default:
      return { label: "Not configured", color: "gray" };
  }
}

function consentRecordFrom(value: unknown, subjectId: string): ConsentRecordInfo | null {
  if (!isRecord(value)) return null;
  return {
    id: typeof value.id === "string" ? value.id : undefined,
    subjectId: typeof value.subjectId === "string" ? value.subjectId : subjectId,
    jwtToken: typeof value.jwtToken === "string" ? value.jwtToken : undefined,
    jwtJti: typeof value.jwtJti === "string" ? value.jwtJti : undefined,
    status: typeof value.status === "string" ? value.status : undefined,
    grantedAt: typeof value.grantedAt === "string" ? value.grantedAt : undefined,
    expiresAt: typeof value.expiresAt === "string" ? value.expiresAt : undefined,
    allowVoiceVerification: value.allowVoiceVerification === true,
    allowAiTraining: value.allowAiTraining === true,
    allowCommercialUse: value.allowCommercialUse === true,
  };
}

function parseFilenameFromDisposition(disposition: string | null): string {
  if (!disposition) return "aegis-user-memory-export.json";
  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch {
      return utf8Match[1].trim();
    }
  }
  const plainMatch = /filename="?([^";]+)"?/i.exec(disposition);
  return plainMatch?.[1]?.trim() || "aegis-user-memory-export.json";
}

export default function UserMemoryPage() {
  const router = useRouter();
  const { token, logout, setSubjectId, setConsentRecord, setPermissions } = useAppStore();

  const [overview, setOverview] = useState<UserMemoryOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [exporting, setExporting] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [confirmationPhrase, setConfirmationPhrase] = useState("");
  const [deletionReason, setDeletionReason] = useState("");
  const [submittingDeletion, setSubmittingDeletion] = useState(false);
  const [deletionModalError, setDeletionModalError] = useState<string | null>(null);
  const [deletionResult, setDeletionResult] = useState<DeletionCompletedResult | null>(null);

  const getActiveToken = useCallback(() => {
    if (token) return token;
    if (typeof window === "undefined") return null;
    return localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken");
  }, [token]);

  const syncConsentForDrawer = useCallback(
    async (activeToken: string) => {
      try {
        const res = await fetch("/api/consent", {
          headers: { Authorization: `Bearer ${activeToken}` },
          cache: "no-store",
        });
        if (res.status === 404) {
          setConsentRecord(null);
          setPermissions({ voiceVerification: false, aiTraining: false, commercialUse: false });
          return;
        }
        if (!res.ok) return;
        const data: unknown = await res.json().catch(() => null);
        if (!isRecord(data)) return;
        const sid = typeof data.subjectId === "string" ? data.subjectId : "";
        if (sid) setSubjectId(sid);
        if (data.record === null) {
          setConsentRecord(null);
        } else if (data.record !== undefined) {
          const rec = consentRecordFrom(data.record, sid);
          if (rec) setConsentRecord(rec);
        }
        const latestPermissions = isRecord(data.latestPermissions) ? data.latestPermissions : {};
        setPermissions({
          voiceVerification: latestPermissions.voice === true,
          aiTraining: latestPermissions.ai === true,
          commercialUse: latestPermissions.comm === true,
        });
      } catch {
        // Non-fatal: overview still displays authoritative consent summary.
      }
    },
    [setConsentRecord, setPermissions, setSubjectId],
  );

  const loadUserMemory = useCallback(async () => {
    const activeToken = getActiveToken();
    if (!activeToken) {
      setAuthError("Your session is missing or expired. Please sign in to view your data.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setAuthError(null);
    setLoadError(null);

    try {
      const response = await fetch("/api/user-memory/me", {
        method: "GET",
        headers: { Authorization: `Bearer ${activeToken}` },
        cache: "no-store",
      });

      const payload: unknown = await response.json().catch(() => null);

      if (response.status === 401 || response.status === 403) {
        const msg =
          isRecord(payload) && typeof payload.error === "string"
            ? payload.error
            : "You are not authorized to access this page. Please sign in again.";
        setAuthError(msg);
        setOverview(null);
        return;
      }

      if (!response.ok || !isRecord(payload)) {
        const msg =
          isRecord(payload) && typeof payload.error === "string"
            ? payload.error
            : `Failed to load user memory (${response.status}).`;
        setLoadError(msg);
        return;
      }

      const data = isRecord(payload.data) ? (payload.data as unknown as UserMemoryOverview) : (payload as unknown as UserMemoryOverview);
      setOverview(data);
      if (data.identityProfile?.subjectId) {
        setSubjectId(data.identityProfile.subjectId);
      }
      void syncConsentForDrawer(activeToken);
    } catch (error: unknown) {
      setLoadError(error instanceof Error ? error.message : "Network error while loading user memory.");
    } finally {
      setLoading(false);
    }
  }, [getActiveToken, setSubjectId, syncConsentForDrawer]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadUserMemory();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadUserMemory]);

  useEffect(() => {
    const handleConsentUpdated = () => {
      if (!drawerOpen) {
        void loadUserMemory();
      }
    };
    window.addEventListener("aegis:consent-updated", handleConsentUpdated);
    return () => window.removeEventListener("aegis:consent-updated", handleConsentUpdated);
  }, [drawerOpen, loadUserMemory]);

  const handleExport = async () => {
    const activeToken = getActiveToken();
    if (!activeToken) {
      setAuthError("Your session is missing or expired. Please sign in again.");
      return;
    }

    setExporting(true);
    setExportFeedback(null);

    try {
      const response = await fetch("/api/user-memory/me/export", {
        method: "GET",
        headers: { Authorization: `Bearer ${activeToken}` },
        cache: "no-store",
      });

      if (response.status === 401 || response.status === 403) {
        setAuthError("Your session is no longer valid. Please sign in again.");
        return;
      }

      if (!response.ok) {
        const errPayload: unknown = await response.json().catch(() => null);
        const msg =
          isRecord(errPayload) && typeof errPayload.error === "string"
            ? errPayload.error
            : `Export failed (${response.status}).`;
        setExportFeedback({ type: "error", message: msg });
        return;
      }

      const blob = await response.blob();
      const filename = parseFilenameFromDisposition(response.headers.get("content-disposition"));
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);

      setExportFeedback({ type: "success", message: `Downloaded ${filename}` });
    } catch (error: unknown) {
      setExportFeedback({
        type: "error",
        message: error instanceof Error ? error.message : "Failed to export user data.",
      });
    } finally {
      setExporting(false);
    }
  };

  const handleSubmitDeletion = async () => {
    if (confirmationPhrase !== "DELETE MY DATA") {
      setDeletionModalError('Please type "DELETE MY DATA" exactly to confirm.');
      return;
    }

    const activeToken = getActiveToken();
    if (!activeToken) {
      setDeleteModalOpen(false);
      setAuthError("Your session has expired. Please sign in again.");
      return;
    }

    setSubmittingDeletion(true);
    setDeletionModalError(null);

    try {
      const response = await fetch("/api/user-memory/me/deletion-requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify({
          confirm: true,
          confirmationPhrase,
          ...(deletionReason.trim() ? { reason: deletionReason.trim() } : {}),
        }),
      });

      const payload: unknown = await response.json().catch(() => null);

      if (response.status === 401 || response.status === 403) {
        setDeleteModalOpen(false);
        setAuthError(
          isRecord(payload) && typeof payload.error === "string"
            ? payload.error
            : "Your session is no longer authorized.",
        );
        return;
      }

      if (!response.ok || !isRecord(payload)) {
        const msg =
          isRecord(payload) && typeof payload.error === "string"
            ? payload.error
            : `Deletion request failed (${response.status}).`;
        setDeletionModalError(msg);
        return;
      }

      const resultData = isRecord(payload.data) ? payload.data : payload;
      const reqObj = isRecord(resultData.request)
        ? (resultData.request as unknown as DeletionRequestInfo)
        : (resultData as unknown as DeletionRequestInfo);
      const certObj = isRecord(resultData.auditCertificate)
        ? (resultData.auditCertificate as DeletionCompletedResult["auditCertificate"])
        : null;

      setDeletionResult({ request: reqObj, auditCertificate: certObj });
      setDeleteModalOpen(false);
      setConfirmationPhrase("");
      setDeletionReason("");
    } catch (error: unknown) {
      setDeletionModalError(
        error instanceof Error ? error.message : "Network error while submitting deletion request.",
      );
    } finally {
      setSubmittingDeletion(false);
    }
  };

  const handleSignOut = () => {
    logout();
    router.replace("/login");
  };

  const consentBadge = consentStatusBadge(overview?.consent?.effectiveStatus);

  return (
    <AppShellLayout>
      <Stack gap="lg" p={{ base: "md", sm: "xl" }} maw={1160} mx="auto">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
          <div>
            <Title order={2} fw={700}>
              User Memory &amp; Data Rights
            </Title>
            <Text c="dimmed" size="sm" mt={4}>
              View your stored identity, consent, modalities, and behavioural history, export a copy, or request account deletion.
            </Text>
          </div>
          <Group gap="sm">
            <Button
              variant="default"
              leftSection={<IconRefresh size={16} />}
              onClick={() => void loadUserMemory()}
              disabled={loading || exporting || submittingDeletion || Boolean(deletionResult)}
            >
              Refresh
            </Button>
            <Button
              leftSection={<IconDownload size={16} />}
              loading={exporting}
              disabled={loading || Boolean(authError) || Boolean(deletionResult) || exporting}
              onClick={() => void handleExport()}
            >
              Export My Data
            </Button>
          </Group>
        </Group>

        {exportFeedback && (
          <Alert
            color={exportFeedback.type === "success" ? "teal" : "red"}
            icon={exportFeedback.type === "success" ? <IconCheck size={16} /> : <IconAlertCircle size={16} />}
            withCloseButton
            onClose={() => setExportFeedback(null)}
          >
            {exportFeedback.message}
          </Alert>
        )}

        {deletionResult && (
          <Paper withBorder radius="md" p="lg" bg="teal.0">
            <Stack gap="sm">
              <Group justify="space-between" align="center">
                <Group gap="xs">
                  <IconShieldCheck size={20} color="var(--mantine-color-teal-7)" />
                  <Title order={4}>Data Deletion Completed</Title>
                </Group>
                <StatusLabel icon={LuCircleCheck} label={deletionResult.request.status} color="teal.7" tooltip="Deletion request completed" />
              </Group>
              <Text size="sm">
                Your personal data has been deleted or anonymized. Your account is now deactivated and existing sessions will no longer be accepted.
              </Text>
              <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
                <div>
                  <Text size="xs" c="dimmed">Request ID</Text>
                  <Text size="sm" fw={500} ff="monospace">{deletionResult.request.id}</Text>
                </div>
                <div>
                  <Text size="xs" c="dimmed">Completed At</Text>
                  <Text size="sm" fw={500}>{formatDate(deletionResult.request.completedAt || deletionResult.request.requestedAt)}</Text>
                </div>
                <div>
                  <Text size="xs" c="dimmed">Audit Certificate Hash</Text>
                  <Text size="sm" fw={500} ff="monospace" style={{ wordBreak: "break-all" }}>
                    {deletionResult.auditCertificate?.hash || "Recorded"}
                  </Text>
                </div>
              </SimpleGrid>
              {deletionResult.request.summary && (
                <div>
                  <Text size="xs" c="dimmed" mb={4}>Deletion Summary</Text>
                  <Text size="xs" ff="monospace">
                    {JSON.stringify(deletionResult.request.summary)}
                  </Text>
                </div>
              )}
              <Group mt="xs">
                <Button color="dark" onClick={handleSignOut}>
                  Sign out
                </Button>
              </Group>
            </Stack>
          </Paper>
        )}

        {authError && (
          <Alert color="red" icon={<IconLock size={16} />} title="Authentication Required">
            <Stack gap="sm">
              <Text size="sm">{authError}</Text>
              <Group>
                <Button size="xs" color="red" onClick={handleSignOut}>
                  Go to Login
                </Button>
              </Group>
            </Stack>
          </Alert>
        )}

        {loadError && !authError && (
          <Alert color="red" icon={<IconAlertCircle size={16} />} title="Unable to Load User Memory">
            <Stack gap="sm">
              <Text size="sm">{loadError}</Text>
              <Group>
                <Button size="xs" variant="light" color="red" onClick={() => void loadUserMemory()}>
                  Try again
                </Button>
              </Group>
            </Stack>
          </Alert>
        )}

        {loading && !overview && !authError && (
          <Paper withBorder radius="md" p="xl">
            <Group justify="center" gap="sm">
              <Loader size="sm" />
              <Text size="sm" c="dimmed">Loading your memory overview...</Text>
            </Group>
          </Paper>
        )}

        {!loading && overview && !deletionResult && (
          <>
            {overview.latestDeletionRequest && (
              <Alert
                color={overview.latestDeletionRequest.status === "failed" ? "red" : "blue"}
                icon={<IconAlertCircle size={16} />}
                title={`Latest Deletion Request: ${overview.latestDeletionRequest.status}`}
              >
                <Text size="sm">
                  Request ID: <Text span ff="monospace">{overview.latestDeletionRequest.id}</Text> · Requested:{" "}
                  {formatDate(overview.latestDeletionRequest.requestedAt)}
                  {overview.latestDeletionRequest.failureReason
                    ? ` · Reason: ${overview.latestDeletionRequest.failureReason}`
                    : ""}
                </Text>
              </Alert>
            )}

            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
              {/* Identity Profile */}
              <Paper withBorder radius="md" p="lg" bg="white">
                <Stack gap="sm">
                  <Group justify="space-between">
                    <Title order={4}>Identity Profile</Title>
                    <StatusLabel
                      icon={overview.identityProfile.accountActive ? LuCircleCheck : LuBan}
                      label={overview.identityProfile.accountActive ? "Active" : "Deactivated"}
                      color={overview.identityProfile.accountActive ? "teal.7" : "red.7"}
                      tooltip={overview.identityProfile.accountActive ? "Identity account is active" : "Identity account is deactivated"}
                    />
                  </Group>
                  <Divider />
                  <SimpleGrid cols={2} spacing="xs">
                    <div>
                      <Text size="xs" c="dimmed">Full Name</Text>
                      <Text size="sm" fw={500}>{overview.identityProfile.fullName || "Not available"}</Text>
                    </div>
                    <div>
                      <Text size="xs" c="dimmed">Display Name</Text>
                      <Text size="sm" fw={500}>{overview.identityProfile.displayName || "Not available"}</Text>
                    </div>
                    <div>
                      <Text size="xs" c="dimmed">Email</Text>
                      <Text size="sm" fw={500}>{overview.identityProfile.email || "Not available"}</Text>
                    </div>
                    <div>
                      <Text size="xs" c="dimmed">Subject ID</Text>
                      <Group gap={4} wrap="nowrap">
                        <Text size="sm" fw={500} ff="monospace">
                          {maskSubjectId(overview.identityProfile.subjectId)}
                        </Text>
                        {overview.identityProfile.subjectId && (
                          <CopyButton value={overview.identityProfile.subjectId} timeout={2000}>
                            {({ copied, copy }) => (
                              <Tooltip label={copied ? "Copied" : "Copy subject ID"} withArrow>
                                <ActionIcon
                                  color={copied ? "teal" : "gray"}
                                  variant="subtle"
                                  size="sm"
                                  onClick={copy}
                                  aria-label="Copy subject ID"
                                >
                                  {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
                                </ActionIcon>
                              </Tooltip>
                            )}
                          </CopyButton>
                        )}
                      </Group>
                    </div>
                    <div>
                      <Text size="xs" c="dimmed">Created</Text>
                      <Text size="sm">{formatDate(overview.identityProfile.createdAt)}</Text>
                    </div>
                    <div>
                      <Text size="xs" c="dimmed">Data Captured</Text>
                      <Text size="sm">{formatDate(overview.identityProfile.dataCapturedAt)}</Text>
                    </div>
                  </SimpleGrid>
                </Stack>
              </Paper>

              {/* Consent & Permissions */}
              <Paper withBorder radius="md" p="lg" bg="white">
                <Stack gap="sm">
                  <Group justify="space-between">
                    <Title order={4}>Consent &amp; Permissions</Title>
                    <StatusLabel
                      icon={
                        consentBadge.color === "red"
                          ? LuBan
                          : consentBadge.color === "teal"
                            ? LuCircleCheck
                            : LuCircleAlert
                      }
                      label={consentBadge.label}
                      color={consentBadge.color === "gray" ? "gray.6" : `${consentBadge.color}.7`}
                      tooltip={`Consent status: ${consentBadge.label}`}
                    />
                  </Group>
                  <Divider />
                  <SimpleGrid cols={3} spacing="xs">
                    <div>
                      <Text size="xs" c="dimmed" mb={4}>Voice Verification</Text>
                      <StatusLabel
                        icon={overview.consent.permissions.voiceVerification ? LuCircleCheck : LuCircleX}
                        label={overview.consent.permissions.voiceVerification ? "Allowed" : "Denied"}
                        color={overview.consent.permissions.voiceVerification ? "teal.7" : "gray.6"}
                      />
                    </div>
                    <div>
                      <Text size="xs" c="dimmed" mb={4}>AI Training</Text>
                      <StatusLabel
                        icon={overview.consent.permissions.aiTraining ? LuCircleCheck : LuCircleX}
                        label={overview.consent.permissions.aiTraining ? "Allowed" : "Denied"}
                        color={overview.consent.permissions.aiTraining ? "teal.7" : "gray.6"}
                      />
                    </div>
                    <div>
                      <Text size="xs" c="dimmed" mb={4}>Commercial Use</Text>
                      <StatusLabel
                        icon={overview.consent.permissions.commercialUse ? LuCircleCheck : LuCircleX}
                        label={overview.consent.permissions.commercialUse ? "Allowed" : "Denied"}
                        color={overview.consent.permissions.commercialUse ? "teal.7" : "gray.6"}
                      />
                    </div>
                  </SimpleGrid>
                  <SimpleGrid cols={3} spacing="xs" mt="xs">
                    <div>
                      <Text size="xs" c="dimmed">Granted</Text>
                      <Text size="xs">{formatDate(overview.consent.grantedAt)}</Text>
                    </div>
                    <div>
                      <Text size="xs" c="dimmed">Expires</Text>
                      <Text size="xs">{formatDate(overview.consent.expiresAt)}</Text>
                    </div>
                    <div>
                      <Text size="xs" c="dimmed">Revoked</Text>
                      <Text size="xs">{formatDate(overview.consent.revokedAt)}</Text>
                    </div>
                  </SimpleGrid>
                  <Group mt="xs">
                    <Button
                      size="xs"
                      variant="light"
                      onClick={() => setDrawerOpen(true)}
                      disabled={loading || exporting || submittingDeletion}
                    >
                      Manage Consent
                    </Button>
                  </Group>
                </Stack>
              </Paper>

              {/* Registered Modalities */}
              <Paper withBorder radius="md" p="lg" bg="white">
                <Stack gap="sm">
                  <Title order={4}>Registered Modalities</Title>
                  <Divider />
                  <SimpleGrid cols={2} spacing="md">
                    <div>
                      <Group justify="space-between" mb={4}>
                        <Text size="sm" fw={500}>Voice</Text>
                        <StatusLabel
                          icon={overview.modalities.voice.enrolled ? LuMic : LuCircleX}
                          label={overview.modalities.voice.enrolled ? "Enrolled" : "Not enrolled"}
                          color={overview.modalities.voice.enrolled ? "teal.7" : "gray.6"}
                        />
                      </Group>
                      <Text size="xs" c="dimmed">
                        Captured: {formatDate(overview.modalities.voice.capturedAt)}
                      </Text>
                    </div>
                    <div>
                      <Group justify="space-between" mb={4}>
                        <Text size="sm" fw={500}>Text</Text>
                        <StatusLabel
                          icon={overview.modalities.text.enrolled ? LuFileText : LuCircleX}
                          label={overview.modalities.text.enrolled ? "Enrolled" : "Not enrolled"}
                          color={overview.modalities.text.enrolled ? "teal.7" : "gray.6"}
                        />
                      </Group>
                      <Text size="xs" c="dimmed">
                        Updated: {formatDate(overview.modalities.text.updatedAt)}
                      </Text>
                    </div>
                  </SimpleGrid>
                </Stack>
              </Paper>

              {/* Behavioural Memory */}
              <Paper withBorder radius="md" p="lg" bg="white">
                <Stack gap="sm">
                  <Group justify="space-between">
                    <Title order={4}>Behavioural Memory</Title>
                    <StatusLabel
                      icon={LuHistory}
                      label={`${overview.behavioralMemory.snapshotCount} snapshots`}
                      color="blue.7"
                      tooltip="Total behavioral drift snapshots recorded"
                    />
                  </Group>
                  <Divider />
                  <SimpleGrid cols={3} spacing="xs">
                    <div>
                      <Text size="xs" c="dimmed">Latest Drift</Text>
                      <Text size="sm" fw={500}>
                        {overview.behavioralMemory.latestDriftLevel || "Not available"}
                      </Text>
                    </div>
                    <div>
                      <Text size="xs" c="dimmed">Latest Similarity</Text>
                      <Text size="sm" fw={500}>
                        {overview.behavioralMemory.latestSimilarity !== null &&
                        overview.behavioralMemory.latestSimilarity !== undefined
                          ? Number(overview.behavioralMemory.latestSimilarity).toFixed(3)
                          : "Not available"}
                      </Text>
                    </div>
                    <div>
                      <Text size="xs" c="dimmed">Latest Decision</Text>
                      <Text size="sm" fw={500}>
                        {overview.behavioralMemory.latestDecision || "Not available"}
                      </Text>
                    </div>
                  </SimpleGrid>

                  {overview.behavioralMemory.recentHistory.length === 0 ? (
                    <Text size="sm" c="dimmed" py="xs">
                      No behavioural drift history recorded yet.
                    </Text>
                  ) : (
                    <Table striped highlightOnHover withTableBorder fz="xs">
                      <Table.Thead>
                        <Table.Tr>
                          <Table.Th>Computed</Table.Th>
                          <Table.Th>Drift Level</Table.Th>
                          <Table.Th>Similarity</Table.Th>
                          <Table.Th>Decision</Table.Th>
                        </Table.Tr>
                      </Table.Thead>
                      <Table.Tbody>
                        {overview.behavioralMemory.recentHistory.map((item) => (
                          <Table.Tr key={item.id}>
                            <Table.Td>{formatDate(item.computedAt)}</Table.Td>
                            <Table.Td>{item.driftLevel || "Not available"}</Table.Td>
                            <Table.Td>
                              {item.snapshot?.similarity !== null && item.snapshot?.similarity !== undefined
                                ? Number(item.snapshot.similarity).toFixed(3)
                                : "Not available"}
                            </Table.Td>
                            <Table.Td>{item.snapshot?.decision || "Not available"}</Table.Td>
                          </Table.Tr>
                        ))}
                      </Table.Tbody>
                    </Table>
                  )}
                </Stack>
              </Paper>
            </SimpleGrid>

            {/* Request Data Deletion */}
            <Paper withBorder radius="md" p="lg" bg="white" style={{ borderColor: "var(--mantine-color-red-3)" }}>
              <Stack gap="sm">
                <Group justify="space-between" align="center">
                  <Title order={4} c="red.7">Request Data Deletion</Title>
                  <Button
                    color="red"
                    variant="light"
                    leftSection={<IconTrash size={16} />}
                    onClick={() => {
                      setDeletionModalError(null);
                      setDeleteModalOpen(true);
                    }}
                    disabled={loading || exporting || submittingDeletion}
                  >
                    Request Data Deletion
                  </Button>
                </Group>
                <Divider />
                <SimpleGrid cols={{ base: 1, md: 3 }} spacing="md">
                  <div>
                    <Text size="xs" fw={700} c="red.7" tt="uppercase" mb={4}>Deleted</Text>
                    <Text size="xs" c="dimmed">
                      Text style profile, behavioural snapshots, drift history, alerts, and transparency activity feed.
                    </Text>
                  </div>
                  <div>
                    <Text size="xs" fw={700} c="orange.7" tt="uppercase" mb={4}>Anonymized</Text>
                    <Text size="xs" c="dimmed">
                      Identity profile, account credentials, source ownership provenance tags, consent records, and asset-rights policies.
                    </Text>
                  </div>
                  <div>
                    <Text size="xs" fw={700} c="blue.7" tt="uppercase" mb={4}>Retained</Text>
                    <Text size="xs" c="dimmed">
                      Royalty/financial ledger history and the tamper-evident audit log with a minimal deletion certificate.
                    </Text>
                  </div>
                </SimpleGrid>
              </Stack>
            </Paper>
          </>
        )}
      </Stack>

      <PermissionDrawer
        opened={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        mode="manage"
        onUpdated={() => {
          void loadUserMemory();
        }}
      />

      <Modal
        opened={deleteModalOpen}
        onClose={() => {
          if (!submittingDeletion) setDeleteModalOpen(false);
        }}
        title="Confirm Data Deletion"
        centered
      >
        <Stack gap="md">
          <Text size="sm">
            This action is permanent and will deactivate your account immediately. To proceed, type{" "}
            <Text span fw={700} ff="monospace">DELETE MY DATA</Text> below.
          </Text>

          {deletionModalError && (
            <Alert color="red" icon={<IconAlertCircle size={16} />}>
              {deletionModalError}
            </Alert>
          )}

          <TextInput
            label="Confirmation phrase"
            placeholder="DELETE MY DATA"
            value={confirmationPhrase}
            onChange={(e) => setConfirmationPhrase(e.currentTarget.value)}
            disabled={submittingDeletion}
            required
          />

          <Textarea
            label="Reason (optional)"
            placeholder="Optional reason for deletion (max 500 characters)"
            maxLength={500}
            value={deletionReason}
            onChange={(e) => setDeletionReason(e.currentTarget.value)}
            disabled={submittingDeletion}
          />

          <Group justify="flex-end" gap="sm">
            <Button
              variant="default"
              onClick={() => setDeleteModalOpen(false)}
              disabled={submittingDeletion}
            >
              Cancel
            </Button>
            <Button
              color="red"
              loading={submittingDeletion}
              disabled={submittingDeletion || confirmationPhrase !== "DELETE MY DATA"}
              onClick={() => void handleSubmitDeletion()}
            >
              Confirm Deletion
            </Button>
          </Group>
        </Stack>
      </Modal>
    </AppShellLayout>
  );
}
