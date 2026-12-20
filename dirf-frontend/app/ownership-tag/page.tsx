"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  Divider,
  FileInput,
  Group,
  Modal,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import {
  IconAlertCircle,
  IconCheck,
  IconClock,
  IconEyeOff,
  IconHistory,
  IconPlus,
  IconRefresh,
  IconShieldCheck,
  IconUpload,
} from "@tabler/icons-react";
import AppShellLayout from "../components/AppShellLayout";
import { useAppStore } from "../store/useAppStore";

const UUID_REGEX =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/;
const SHA256_REGEX = /^[0-9a-fA-F]{64}$/;

type SourceType = "original_capture" | "derived" | "licensed" | "synthetic";

type SourceOwnershipTagRecord = {
  id: string;
  subjectId: string;
  ownerId: string;
  ownerDisplayName: string;
  ownerOrg?: string | null;
  sourceType: SourceType | string;
  contentHash: string;
  parentTagId?: string | null;
  consentRecordId?: string | null;
  capturedAt: string;
  redactedFields?: string[] | null;
  status: "active" | "redacted" | "superseded" | string;
  createdAt?: string;
};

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

function toLocalDateTimeInput(date = new Date()) {
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

async function computeFileSha256(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function formatTimestamp(value?: string | null) {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleString();
}

type Provenance = {
  ownerDisplayName?: string;
  ownerOrg?: string;
  sourceType?: string;
  status?: string;
};

type CloneDetectionResponse = {
  requestId: string;
  subjectId: string | null;
  match: boolean;
  decision: "ALLOW" | "DENY" | "BORDERLINE";
  similarity: number;
  confidence: number;
  thresholds?: { match: number; borderline: number };
  processedAt?: string;
  provenance: Provenance | null;
};

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <Group justify="space-between" py="sm">
      <Text size="sm">{label}</Text>
      <Group gap={6} c={value === "Waiting" ? "dimmed" : "dark.8"}>
        {value === "Waiting" ? <IconClock size={15} /> : null}
        <Text size="sm" fw={600}>{value}</Text>
      </Group>
    </Group>
  );
}

export default function OwnershipTagPage() {
  const storeToken = useAppStore((state) => state.token);
  const storeSubjectId = useAppStore((state) => state.subjectId);
  const setStoreSubjectId = useAppStore((state) => state.setSubjectId);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [result, setResult] = useState<CloneDetectionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [testCommercial, setTestCommercial] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const isDevelopment = process.env.NODE_ENV === "development";

  const generateIdempotencyKey = () => {
    setIdempotencyKey(`aegis-dev-${crypto.randomUUID()}`);
  };

  // Authenticated identity for Source Ownership registration & history
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [subjectId, setSubjectId] = useState("");
  const [resolvingSubject, setResolvingSubject] = useState(false);

  // Registration form state
  const [regFile, setRegFile] = useState<File | null>(null);
  const [contentHash, setContentHash] = useState("");
  const [hashingFile, setHashingFile] = useState(false);
  const [ownerDisplayName, setOwnerDisplayName] = useState("");
  const [ownerOrg, setOwnerOrg] = useState("");
  const [sourceType, setSourceType] = useState<SourceType>("original_capture");
  const [capturedAt, setCapturedAt] = useState(() => toLocalDateTimeInput());
  const [registerLoading, setRegisterLoading] = useState(false);
  const [registerError, setRegisterError] = useState("");
  const [registerSuccess, setRegisterSuccess] = useState("");
  const registeringRef = useRef(false);

  // Ownership history state
  const [history, setHistory] = useState<SourceOwnershipTagRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  // Redaction modal & action state
  const [redactTarget, setRedactTarget] = useState<SourceOwnershipTagRecord | null>(null);
  const [redactFields, setRedactFields] = useState<string[]>(["ownerDisplayName", "ownerOrg"]);
  const [redactingTagId, setRedactingTagId] = useState("");
  const [redactError, setRedactError] = useState("");
  const [redactSuccess, setRedactSuccess] = useState("");
  const redactingRef = useRef(false);

  const validSubjectUuid = UUID_REGEX.test(subjectId);

  const fetchOwnershipHistory = useCallback(
    async (targetSubjectId: string, tokenOverride?: string | null) => {
      const activeToken = tokenOverride ?? authToken ?? getStoredAuth().token;
      if (!activeToken || !UUID_REGEX.test(targetSubjectId)) {
        setHistory([]);
        return;
      }
      setHistoryLoading(true);
      setHistoryError("");
      try {
        const response = await fetch(
          `/api/source-tags/${encodeURIComponent(targetSubjectId)}`,
          {
            method: "GET",
            headers: { Authorization: `Bearer ${activeToken}` },
            cache: "no-store",
          },
        );
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          const msg =
            data && typeof data === "object" && "error" in data && typeof data.error === "string"
              ? data.error
              : `Unable to load ownership history (${response.status}).`;
          throw new Error(msg);
        }
        setHistory(Array.isArray(data) ? (data as SourceOwnershipTagRecord[]) : []);
      } catch (err) {
        setHistory([]);
        setHistoryError(err instanceof Error ? err.message : "Unable to load ownership history.");
      } finally {
        setHistoryLoading(false);
      }
    },
    [authToken],
  );

  // Resolve token + logged-in user's own subjectId (falling back to GET /api/consent)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const { token, subjectId: storedSubj } = getStoredAuth();
      setAuthToken(token);

      if (storedSubj && UUID_REGEX.test(storedSubj)) {
        setSubjectId(storedSubj);
        if (token) {
          void fetchOwnershipHistory(storedSubj, token);
        }
        return;
      }

      if (!token) return;

      void (async () => {
        setResolvingSubject(true);
        try {
          const response = await fetch("/api/consent", {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          });
          if (!response.ok) return;
          const data: unknown = await response.json().catch(() => null);
          if (
            data &&
            typeof data === "object" &&
            "subjectId" in data &&
            typeof (data as { subjectId?: unknown }).subjectId === "string"
          ) {
            const resolved = (data as { subjectId: string }).subjectId;
            if (UUID_REGEX.test(resolved)) {
              setSubjectId(resolved);
              setStoreSubjectId(resolved);
              void fetchOwnershipHistory(resolved, token);
            }
          }
        } finally {
          setResolvingSubject(false);
        }
      })();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchOwnershipHistory, setStoreSubjectId, storeSubjectId, storeToken]);

  const handleRegistrationFileChange = async (file: File | null) => {
    setRegFile(file);
    setRegisterError("");
    setRegisterSuccess("");
    if (!file) {
      setContentHash("");
      return;
    }
    setHashingFile(true);
    try {
      const hash = await computeFileSha256(file);
      setContentHash(hash);
    } catch {
      setContentHash("");
      setRegisterError("Unable to compute SHA-256 hash for this file in the browser.");
    } finally {
      setHashingFile(false);
    }
  };

  const registerOwnershipTag = async () => {
    if (registeringRef.current) return;
    setRegisterError("");
    setRegisterSuccess("");

    const activeToken = authToken || getStoredAuth().token;
    if (!activeToken) {
      setRegisterError("Please sign in before registering an ownership tag.");
      return;
    }
    if (!validSubjectUuid) {
      setRegisterError("No enrolled Subject UUID found for your account. Complete identity enrollment first.");
      return;
    }
    if (!ownerDisplayName.trim()) {
      setRegisterError("Owner display name is required.");
      return;
    }
    if (!SHA256_REGEX.test(contentHash)) {
      setRegisterError("Select an audio file to compute a valid 64-character SHA-256 content hash.");
      return;
    }
    const parsedDate = new Date(capturedAt);
    if (!capturedAt || Number.isNaN(parsedDate.getTime())) {
      setRegisterError("Enter a valid capture date and time.");
      return;
    }

    registeringRef.current = true;
    setRegisterLoading(true);
    try {
      const payload: Record<string, string> = {
        subjectId,
        ownerDisplayName: ownerDisplayName.trim(),
        sourceType,
        contentHash,
        capturedAt: parsedDate.toISOString(),
      };
      if (ownerOrg.trim()) {
        payload.ownerOrg = ownerOrg.trim();
      }

      const response = await fetch("/api/source-tags", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const msg =
          data && typeof data === "object" && "error" in data && typeof data.error === "string"
            ? data.error
            : data && typeof data === "object" && "message" in data && typeof data.message === "string"
              ? data.message
              : `Registration failed (${response.status}).`;
        throw new Error(msg);
      }

      setRegisterSuccess("Source ownership tag registered for your identity subject.");
      await fetchOwnershipHistory(subjectId, activeToken);
    } catch (err) {
      setRegisterError(err instanceof Error ? err.message : "Unable to register ownership tag.");
    } finally {
      registeringRef.current = false;
      setRegisterLoading(false);
    }
  };

  const confirmRedaction = async () => {
    if (!redactTarget || redactingRef.current) return;
    setRedactError("");
    setRedactSuccess("");

    if (redactFields.length === 0) {
      setRedactError("Select at least one metadata field to redact.");
      return;
    }

    const activeToken = authToken || getStoredAuth().token;
    if (!activeToken) {
      setRedactError("Please sign in before redacting an ownership tag.");
      return;
    }

    redactingRef.current = true;
    setRedactingTagId(redactTarget.id);
    try {
      const response = await fetch(
        `/api/source-tags/${encodeURIComponent(redactTarget.id)}/redact`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${activeToken}`,
          },
          body: JSON.stringify({ fields: redactFields }),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const msg =
          data && typeof data === "object" && "error" in data && typeof data.error === "string"
            ? data.error
            : `Redaction failed (${response.status}).`;
        throw new Error(msg);
      }
      setRedactSuccess(`Redacted ${redactFields.join(", ")} on tag ${redactTarget.id.slice(0, 8)}…`);
      setRedactTarget(null);
      if (validSubjectUuid) {
        await fetchOwnershipHistory(subjectId, activeToken);
      }
    } catch (err) {
      setRedactError(err instanceof Error ? err.message : "Unable to redact ownership tag.");
    } finally {
      redactingRef.current = false;
      setRedactingTagId("");
    }
  };

  const verify = async () => {
    if (!selectedFile) {
      setError("Choose an audio file before verifying.");
      return;
    }
    if (isDevelopment && testCommercial && !idempotencyKey.trim()) {
      setError("Generate an Idempotency-Key before sending a commercial test request.");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const body = new FormData();
      body.append("file", selectedFile);
      if (isDevelopment && testCommercial) body.append("isCommercial", "true");
      const response = await fetch("/api/clone-detection", {
        method: "POST",
        headers: isDevelopment && testCommercial
          ? { "Idempotency-Key": idempotencyKey.trim() }
          : undefined,
        body,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || "Verification failed.");
      setResult(data);
    } catch (verifyError) {
      setError(verifyError instanceof Error ? verifyError.message : "Unable to verify this audio.");
    } finally {
      setLoading(false);
    }
  };

  const ownershipStatus = result?.provenance && result.provenance.status !== "no_source_tags"
    ? "Verified"
    : result
      ? "Not available"
      : "After verification";
  const noMatch = Boolean(result && !result.match && result.decision === "ALLOW");
  const displayedDecision = noMatch ? "NO MATCH" : result?.decision;
  const decisionColor = noMatch
    ? "yellow.8"
    : result?.decision === "ALLOW"
      ? "success.7"
      : result?.decision === "DENY"
        ? "red.7"
        : result?.decision === "BORDERLINE"
          ? "yellow.8"
          : "dimmed";
  const DecisionIcon = noMatch
    ? IconAlertCircle
    : result?.decision === "ALLOW"
      ? IconCheck
      : result?.decision === "DENY"
        ? IconAlertCircle
        : IconClock;
  const resultSummary = noMatch
    ? "No enrolled voice matched; source ownership cannot be verified."
    : result?.provenance?.ownerDisplayName
      ? `Audio source attributed to ${result.provenance.ownerDisplayName}.`
      : "No verified source ownership information was returned.";
  const stepDescriptions = [
    selectedFile?.name || "Select an audio file",
    "Compare against verified provenance",
    "Review the ownership result",
  ];

  return (
    <AppShellLayout>
      <Stack gap={4}>
        <Title order={1} size={26}>Source ownership</Title>
        <Text c="dimmed">Check who owns a piece of AI-generated audio.</Text>
      </Stack>

      <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="sm">
        <Paper p="md">
          <Stack gap="sm">
            <Stack gap={2}>
              <Title order={3} size={18}>Audio file</Title>
              <Text size="sm" c="dimmed">Upload the clip you want to verify.</Text>
            </Stack>
            <FileInput
              value={selectedFile}
              onChange={(file) => {
                setSelectedFile(file);
                setError("");
                setResult(null);
                if (isDevelopment && testCommercial) generateIdempotencyKey();
              }}
              accept="audio/*,.wav,.mp3"
              placeholder="Browse audio files"
              leftSection={<IconUpload size={16} />}
              clearable
            />
            {isDevelopment && (
              <Paper p="sm" withBorder bg="yellow.0">
                <Stack gap="xs">
                  <Text size="sm" fw={700}>TEST ONLY — development commercial request</Text>
                  <Text size="xs" c="dimmed">
                    This does not grant permission. The registered app and active subject policy still decide whether the request is allowed.
                  </Text>
                  <Checkbox
                    label="Mark this verification as a commercial test"
                    checked={testCommercial}
                    onChange={(event) => {
                      const enabled = event.currentTarget.checked;
                      setTestCommercial(enabled);
                      if (enabled && !idempotencyKey) generateIdempotencyKey();
                    }}
                  />
                  {testCommercial && (
                    <Group align="end" wrap="wrap">
                      <TextInput
                        label="Idempotency-Key (keep the same key to retry this event)"
                        value={idempotencyKey}
                        onChange={(event) => setIdempotencyKey(event.currentTarget.value)}
                        style={{ flex: 1, minWidth: 240 }}
                      />
                      <Button variant="default" onClick={generateIdempotencyKey}>
                        Generate new key
                      </Button>
                    </Group>
                  )}
                </Stack>
              </Paper>
            )}
            {error && <Alert color="red" icon={<IconAlertCircle size={16} />}>{error}</Alert>}
            <Button onClick={verify} loading={loading} disabled={!selectedFile}>Verify audio</Button>
          </Stack>
        </Paper>

        <Stack gap="sm">
          <Paper p="md">
            <SimpleGrid cols={3}>
              {["Upload", "Analyze", "Result"].map((item, index) => {
                const complete = Boolean(result) || (index === 0 && Boolean(selectedFile));
                const StepIcon = complete ? IconCheck : IconClock;
                const stepColor = complete ? "success.7" : loading && index === 1 ? "brand.7" : "dimmed";
                return (
                <Stack key={item} gap={6}>
                  <Group gap={6} c={stepColor}>
                    <StepIcon size={16} />
                    <Text size="sm" fw={600} c="inherit">{item}</Text>
                  </Group>
                  <Text size="xs" c="dimmed">{stepDescriptions[index]}</Text>
                </Stack>
                );
              })}
            </SimpleGrid>
          </Paper>
          <Paper p="md">
            <Title order={3} size={18} mb="xs">Ownership details</Title>
            <DetailRow label="Ownership status" value={ownershipStatus} />
            <Divider />
            <DetailRow label="Detection decision" value={displayedDecision || "After verification"} />
            <Divider />
            <DetailRow label="Similarity" value={result ? `${(result.similarity * 100).toFixed(1)}%` : "After verification"} />
            <Divider />
            <DetailRow label="Confidence" value={result ? `${(result.confidence * 100).toFixed(1)}%` : "After verification"} />
            <Divider />
            <DetailRow label="Trace ID" value={result?.requestId || "After verification"} />
          </Paper>
        </Stack>
      </SimpleGrid>

      {result && (
        <Paper p="md">
          {noMatch && (
            <Alert color="yellow" icon={<IconAlertCircle size={16} />} mb="md">
              No enrolled voice matched this audio. Similarity was {(result.similarity * 100).toFixed(1)}%
              {result.thresholds
                ? `, below the ${(result.thresholds.match * 100).toFixed(0)}% match threshold`
                : ""}. Ownership was not verified. This result does not generate a security alert;
              alerts are reserved for borderline or denied matches.
            </Alert>
          )}
          <Group justify="space-between" align="flex-start">
            <Stack gap={4}>
              <Title order={3} size={18}>Verification result</Title>
              <Text size="sm" c="dimmed">
                {resultSummary}
              </Text>
            </Stack>
            <Group gap={6} c={decisionColor}>
              <DecisionIcon size={18} />
              <Text fw={600} c="inherit">{displayedDecision}</Text>
            </Group>
          </Group>
          <SimpleGrid cols={{ base: 1, md: 3 }} mt="md">
            <DetailRow label="Owner" value={result.provenance?.ownerDisplayName || "Not available"} />
            <DetailRow label="Source" value={result.provenance?.sourceType || "Not available"} />
            <DetailRow label="Origin" value={result.provenance?.ownerOrg || "Not available"} />
          </SimpleGrid>
          {result.subjectId && (
            <Button
              component={Link}
              href={`/behavioral-memory?subjectId=${encodeURIComponent(result.subjectId)}`}
              variant="light"
              size="sm"
              mt="md"
              leftSection={<IconCheck size={16} />}
            >
              View behavioral memory
            </Button>
          )}
        </Paper>
      )}

      {/* Register Source Ownership */}
      <Paper p="md">
        <Stack gap="md">
          <Group justify="space-between" align="flex-start" wrap="wrap">
            <Stack gap={2}>
              <Title order={3} size={18}>Register source ownership</Title>
              <Text size="sm" c="dimmed">
                Bind a C2PA-aligned provenance tag to your own enrolled identity subject using the audio file&apos;s SHA-256 digest.
              </Text>
            </Stack>
            <Badge
              variant="light"
              color={validSubjectUuid ? "success" : "yellow"}
              leftSection={validSubjectUuid ? <IconShieldCheck size={12} /> : <IconAlertCircle size={12} />}
            >
              {resolvingSubject
                ? "Resolving subject…"
                : validSubjectUuid
                  ? `Subject ${subjectId.slice(0, 8)}…`
                  : "Enrollment required"}
            </Badge>
          </Group>

          {!authToken && (
            <Alert color="yellow" icon={<IconAlertCircle size={16} />}>
              Sign in and complete identity enrollment to register or manage ownership tags for your subject.
            </Alert>
          )}

          {registerError && (
            <Alert color="red" icon={<IconAlertCircle size={16} />}>
              {registerError}
            </Alert>
          )}
          {registerSuccess && (
            <Alert color="success" icon={<IconCheck size={16} />}>
              {registerSuccess}
            </Alert>
          )}

          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm">
            <TextInput
              label="Owner display name"
              placeholder="e.g. Alex Morgan"
              value={ownerDisplayName}
              onChange={(event) => setOwnerDisplayName(event.currentTarget.value)}
              required
            />
            <TextInput
              label="Owner organization (optional)"
              placeholder="e.g. Aegis Studio"
              value={ownerOrg}
              onChange={(event) => setOwnerOrg(event.currentTarget.value)}
            />
            <Select
              label="Source type"
              value={sourceType}
              onChange={(value) => {
                if (value) setSourceType(value as SourceType);
              }}
              data={[
                { value: "original_capture", label: "Original capture" },
                { value: "derived", label: "Derived" },
                { value: "licensed", label: "Licensed" },
                { value: "synthetic", label: "Synthetic" },
              ]}
              required
            />
            <TextInput
              label="Captured at"
              type="datetime-local"
              value={capturedAt}
              onChange={(event) => setCapturedAt(event.currentTarget.value)}
              required
            />
          </SimpleGrid>

          <FileInput
            label="Audio file for SHA-256 content hash"
            description="Hashed locally in your browser with Web Crypto (SHA-256). Selecting a file here does not alter your verification upload above."
            placeholder="Choose audio file to hash"
            accept="audio/*,.wav,.mp3,.ogg"
            value={regFile}
            onChange={(file) => void handleRegistrationFileChange(file)}
            leftSection={<IconUpload size={16} />}
            clearable
          />

          <TextInput
            label="Calculated SHA-256 content hash"
            value={hashingFile ? "Calculating SHA-256…" : contentHash}
            placeholder="Select an audio file above to calculate its SHA-256 digest"
            readOnly
            ff="monospace"
            size="xs"
          />

          <Group justify="flex-end">
            <Button
              leftSection={<IconPlus size={16} />}
              loading={registerLoading}
              disabled={!authToken || !validSubjectUuid || hashingFile || !SHA256_REGEX.test(contentHash)}
              onClick={() => void registerOwnershipTag()}
            >
              Register ownership tag
            </Button>
          </Group>
        </Stack>
      </Paper>

      {/* Ownership History */}
      <Paper p="md">
        <Stack gap="md">
          <Group justify="space-between" align="center" wrap="wrap">
            <Group gap="xs">
              <IconHistory size={18} color="var(--mantine-color-brand-7)" />
              <Stack gap={2}>
                <Title order={3} size={18}>Ownership history</Title>
                <Text size="sm" c="dimmed">
                  Provenance chain recorded for your enrolled identity subject.
                </Text>
              </Stack>
            </Group>
            <Button
              variant="default"
              size="xs"
              leftSection={<IconRefresh size={14} />}
              loading={historyLoading}
              disabled={!authToken || !validSubjectUuid}
              onClick={() => void fetchOwnershipHistory(subjectId)}
            >
              Refresh
            </Button>
          </Group>

          {historyError && (
            <Alert color="red" icon={<IconAlertCircle size={16} />}>
              {historyError}
            </Alert>
          )}
          {redactSuccess && (
            <Alert color="success" icon={<IconCheck size={16} />}>
              {redactSuccess}
            </Alert>
          )}

          {historyLoading ? (
            <Text size="sm" c="dimmed">Loading ownership history…</Text>
          ) : history.length > 0 ? (
            <Table.ScrollContainer minWidth={680}>
              <Table withRowBorders verticalSpacing="xs">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Status</Table.Th>
                    <Table.Th>Owner</Table.Th>
                    <Table.Th>Organization</Table.Th>
                    <Table.Th>Source type</Table.Th>
                    <Table.Th>Content hash</Table.Th>
                    <Table.Th>Captured at</Table.Th>
                    <Table.Th>Action</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {history.map((tag) => {
                    const redacted = Array.isArray(tag.redactedFields) ? tag.redactedFields : [];
                    return (
                      <Table.Tr key={tag.id}>
                        <Table.Td>
                          <Badge
                            variant="light"
                            color={
                              tag.status === "active"
                                ? "success"
                                : tag.status === "redacted"
                                  ? "red"
                                  : "gray"
                            }
                          >
                            {tag.status}
                          </Badge>
                        </Table.Td>
                        <Table.Td fz="xs">
                          {redacted.includes("ownerDisplayName") ? (
                            <Text size="xs" c="dimmed" fs="italic">Redacted</Text>
                          ) : (
                            tag.ownerDisplayName
                          )}
                        </Table.Td>
                        <Table.Td fz="xs">
                          {redacted.includes("ownerOrg") ? (
                            <Text size="xs" c="dimmed" fs="italic">Redacted</Text>
                          ) : (
                            tag.ownerOrg || "—"
                          )}
                        </Table.Td>
                        <Table.Td ff="monospace" fz="xs">{tag.sourceType}</Table.Td>
                        <Table.Td ff="monospace" fz="xs">
                          {tag.contentHash ? `${tag.contentHash.slice(0, 12)}…` : "—"}
                        </Table.Td>
                        <Table.Td fz="xs">
                          {redacted.includes("capturedAt") ? (
                            <Text size="xs" c="dimmed" fs="italic">Redacted</Text>
                          ) : (
                            formatTimestamp(tag.capturedAt)
                          )}
                        </Table.Td>
                        <Table.Td>
                          {tag.status === "active" ? (
                            <Button
                              size="xs"
                              variant="light"
                              color="red"
                              leftSection={<IconEyeOff size={14} />}
                              loading={redactingTagId === tag.id}
                              onClick={() => {
                                setRedactError("");
                                setRedactFields(["ownerDisplayName", "ownerOrg"]);
                                setRedactTarget(tag);
                              }}
                            >
                              Redact
                            </Button>
                          ) : (
                            <Text size="xs" c="dimmed">—</Text>
                          )}
                        </Table.Td>
                      </Table.Tr>
                    );
                  })}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          ) : (
            <Text size="sm" c="dimmed">
              {validSubjectUuid
                ? "No source ownership tags recorded for your subject yet."
                : "Sign in and complete identity enrollment to view ownership history."}
            </Text>
          )}
        </Stack>
      </Paper>

      <Modal
        opened={Boolean(redactTarget)}
        onClose={() => {
          if (!redactingTagId) setRedactTarget(null);
        }}
        title="Confirm ownership tag redaction"
        centered
      >
        <Stack gap="md">
          <Alert color="red" icon={<IconAlertCircle size={16} />}>
            Redacting permanently tombstones the selected metadata fields on this ownership tag and marks its status as{" "}
            <strong>redacted</strong>. Those fields will be omitted from future provenance verification responses. This action cannot be undone.
          </Alert>

          <Checkbox.Group
            label="Fields to redact"
            value={redactFields}
            onChange={setRedactFields}
          >
            <Stack gap="xs" mt="xs">
              <Checkbox value="ownerDisplayName" label="Owner display name" />
              <Checkbox value="ownerOrg" label="Owner organization" />
              <Checkbox value="capturedAt" label="Captured timestamp" />
            </Stack>
          </Checkbox.Group>

          {redactError && (
            <Alert color="red" icon={<IconAlertCircle size={16} />}>
              {redactError}
            </Alert>
          )}

          <Group justify="flex-end" gap="sm">
            <Button
              variant="default"
              disabled={Boolean(redactingTagId)}
              onClick={() => setRedactTarget(null)}
            >
              Cancel
            </Button>
            <Button
              color="red"
              loading={Boolean(redactingTagId)}
              disabled={redactFields.length === 0}
              onClick={() => void confirmRedaction()}
            >
              Confirm redaction
            </Button>
          </Group>
        </Stack>
      </Modal>
    </AppShellLayout>
  );
}
