"use client";

import { useEffect, useState } from "react";
import {
  ActionIcon,
  Alert,
  Button,
  Divider,
  Drawer,
  Group,
  Paper,
  Progress,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { IconAlertCircle, IconCheck, IconMicrophone, IconX } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useAppStore, type ConsentRecordInfo } from "../store/useAppStore";
import { PermissionCard, type PermissionKey } from "./PermissionCard";
import { VoiceCaptureField } from "./VoiceCaptureField";

type Props = {
  opened: boolean;
  onClose: () => void;
  mode?: "new" | "manage";
  onUpdated?: () => void;
};

const durations = [
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "365", label: "1 year" },
  { value: "730", label: "2 years" },
];

function toDateInputValue(isoString?: string): string {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

function toTomorrowDateInputValue(): string {
  return new Date(Date.now() + 86400000).toISOString().slice(0, 10);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toConsentRecord(value: unknown, fallbackSubjectId: string): ConsentRecordInfo | null {
  if (!isRecord(value)) return null;
  return {
    id: typeof value.id === "string" ? value.id : undefined,
    subjectId: typeof value.subjectId === "string" ? value.subjectId : fallbackSubjectId,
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

function getStoredAuth() {
  const state = useAppStore.getState();
  const hasWindow = typeof window !== "undefined";
  const sessionToken = hasWindow ? sessionStorage.getItem("accessToken") : null;
  const localToken = hasWindow ? localStorage.getItem("accessToken") : null;
  const activeToken = state.token || sessionToken || localToken || null;

  const sessionSubjectId = hasWindow ? sessionStorage.getItem("subjectId") : null;
  const localSubjectId = hasWindow ? localStorage.getItem("subjectId") : null;
  const activeSubjectId =
    state.subjectId ||
    state.consentRecord?.subjectId ||
    (sessionToken ? sessionSubjectId || localSubjectId : localSubjectId || sessionSubjectId) ||
    "";

  return { activeToken, activeSubjectId };
}

const EMPTY_PERMISSIONS = {
  voiceVerification: false,
  aiTraining: false,
  commercialUse: false,
};

export default function PermissionDrawer({ opened, onClose, mode = "manage", onUpdated }: Props) {
  const router = useRouter();
  const { consentRecord, subjectId, setPermissions, setConsentRecord, setSubjectId } = useAppStore();
  const hasActiveConsent = Boolean(consentRecord?.id && consentRecord.status !== "revoked");
  const [values, setValues] = useState(EMPTY_PERMISSIONS);
  const [duration, setDuration] = useState("365");
  const [expiryDate, setExpiryDate] = useState(() =>
    consentRecord?.id && consentRecord.status !== "revoked"
      ? toDateInputValue(consentRecord.expiresAt)
      : "",
  );
  const [replacingVoice, setReplacingVoice] = useState(false);
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [currentTime, setCurrentTime] = useState(0);

  const hasExistingVoice = Boolean(subjectId || consentRecord?.subjectId);

  useEffect(() => {
    if (!opened) return;
    const controller = new AbortController();

    const timer = window.setTimeout(() => {
      const state = useAppStore.getState();
      const activeConsent =
        state.consentRecord?.id && state.consentRecord.status !== "revoked"
          ? state.permissions
          : EMPTY_PERMISSIONS;
      setCurrentTime(Date.now());
      setValues(activeConsent);
      setExpiryDate(
        state.consentRecord?.id && state.consentRecord.status !== "revoked"
          ? toDateInputValue(state.consentRecord.expiresAt)
          : "",
      );
      setReplacingVoice(false);
      setVoiceFile(null);
      setReviewing(false);
      setError("");

      if (mode !== "manage") return;

      const { activeToken } = getStoredAuth();
      if (!activeToken) {
        setError("Your session has expired. Please sign in again.");
        return;
      }

      setSyncing(true);
      void (async () => {
        try {
          const response = await fetch("/api/consent", {
            headers: { Authorization: `Bearer ${activeToken}` },
            cache: "no-store",
            signal: controller.signal,
          });
          const data: unknown = await response.json().catch(() => null);
          if (controller.signal.aborted) return;

          if (response.status === 401) {
            setError("Your session has expired. Please sign in again.");
            return;
          }
          if (response.status === 404) {
            setConsentRecord(null);
            setPermissions(EMPTY_PERMISSIONS);
            setValues(EMPTY_PERMISSIONS);
            setExpiryDate("");
            return;
          }
          if (!response.ok || !isRecord(data)) {
            const message =
              isRecord(data) && typeof data.error === "string"
                ? data.error
                : "Unable to load your current consent settings.";
            setError(message);
            return;
          }

          const sid = typeof data.subjectId === "string" ? data.subjectId : "";
          if (sid) setSubjectId(sid);

          const rec = data.record ? toConsentRecord(data.record, sid) : null;
          setConsentRecord(rec);

          const latest = isRecord(data.latestPermissions) ? data.latestPermissions : null;
          const nextPermissions = latest
            ? {
                voiceVerification: latest.voice === true,
                aiTraining: latest.ai === true,
                commercialUse: latest.comm === true,
              }
            : rec && rec.status !== "revoked"
              ? {
                  voiceVerification: rec.allowVoiceVerification === true,
                  aiTraining: rec.allowAiTraining === true,
                  commercialUse: rec.allowCommercialUse === true,
                }
              : EMPTY_PERMISSIONS;

          setPermissions(nextPermissions);
          setValues(rec && rec.status !== "revoked" ? nextPermissions : EMPTY_PERMISSIONS);
          setExpiryDate(rec && rec.status !== "revoked" ? toDateInputValue(rec.expiresAt) : "");
        } catch (syncError: unknown) {
          if (controller.signal.aborted) return;
          setError(
            syncError instanceof Error
              ? syncError.message
              : "Unable to load your current consent settings.",
          );
        } finally {
          if (!controller.signal.aborted) {
            setSyncing(false);
          }
        }
      })();
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [mode, opened, setConsentRecord, setPermissions, setSubjectId]);

  const updatePermission = (key: PermissionKey, checked: boolean) => {
    setValues((current) => ({ ...current, [key]: checked }));
  };

  const persistPermissions = async (revokeAll = false) => {
    if (saving || syncing) return;

    const { activeToken, activeSubjectId } = getStoredAuth();
    if (!activeSubjectId) {
      router.push("/consent");
      onClose();
      return;
    }
    if (!activeToken) {
      setError("Your session has expired. Please sign in again.");
      return;
    }

    const currentRecord = useAppStore.getState().consentRecord;
    const updating = mode === "manage" && Boolean(currentRecord?.id && currentRecord.status !== "revoked");
    if (revokeAll && !currentRecord?.id) {
      setError("No active consent record exists to revoke.");
      return;
    }

    setSaving(true);
    setError("");
    const next = revokeAll
      ? { voiceVerification: false, aiTraining: false, commercialUse: false }
      : values;
    let nextExpiresAtIso: string | undefined;
    if (!revokeAll && expiryDate) {
      const parsed = new Date(`${expiryDate}T23:59:59.000Z`);
      if (Number.isNaN(parsed.getTime()) || parsed <= new Date()) {
        setError("Expiry date must be in the future.");
        setSaving(false);
        return;
      }
      nextExpiresAtIso = parsed.toISOString();
    }

    try {
      if (!revokeAll && voiceFile) {
        const voiceForm = new FormData();
        voiceForm.append("file", voiceFile);
        if (currentRecord?.id) voiceForm.append("consentId", currentRecord.id);

        const voiceResponse = await fetch("/api/consent/voice", {
          method: "POST",
          headers: { Authorization: `Bearer ${activeToken}` },
          body: voiceForm,
        });
        const voiceData = await voiceResponse.json().catch(() => ({}));
        if (!voiceResponse.ok) {
          throw new Error(voiceData.error || voiceData.message || "Unable to update voiceprint.");
        }
      }

      const shouldPatch = revokeAll ? Boolean(currentRecord?.id) : updating;
      const response = await fetch("/api/consent", {
        method: shouldPatch ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify(
          shouldPatch
            ? {
                consentId: currentRecord?.id,
                action: revokeAll ? "revoke" : "update",
                ...(nextExpiresAtIso ? { expiresAt: nextExpiresAtIso } : {}),
                permissions: {
                  allowVoiceVerification: next.voiceVerification,
                  allowAiTraining: next.aiTraining,
                  allowCommercialUse: next.commercialUse,
                },
              }
            : {
                subjectId: activeSubjectId,
                allowVoiceVerification: next.voiceVerification,
                allowAiTraining: next.aiTraining,
                allowCommercialUse: next.commercialUse,
                expiresAt:
                  nextExpiresAtIso ||
                  new Date(Date.now() + Number(duration) * 86400000).toISOString(),
              },
        ),
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          isRecord(data) && typeof data.error === "string"
            ? data.error
            : isRecord(data) && typeof data.message === "string"
              ? data.message
              : "Unable to save consent choices.";
        throw new Error(message);
      }

      const rawRecord = isRecord(data) && isRecord(data.record) ? data.record : data;
      if (!isRecord(rawRecord) || typeof rawRecord.id !== "string") {
        throw new Error("Consent service returned an invalid response.");
      }

      const nextStatus =
        typeof rawRecord.status === "string"
          ? rawRecord.status
          : revokeAll
            ? "revoked"
            : "granted";
      const persistedPermissions = revokeAll
        ? EMPTY_PERMISSIONS
        : {
            voiceVerification:
              typeof rawRecord.allowVoiceVerification === "boolean"
                ? rawRecord.allowVoiceVerification
                : next.voiceVerification,
            aiTraining:
              typeof rawRecord.allowAiTraining === "boolean"
                ? rawRecord.allowAiTraining
                : next.aiTraining,
            commercialUse:
              typeof rawRecord.allowCommercialUse === "boolean"
                ? rawRecord.allowCommercialUse
                : next.commercialUse,
          };

      setValues(persistedPermissions);
      setPermissions(persistedPermissions);
      setConsentRecord({
        ...(currentRecord || {}),
        ...(toConsentRecord(rawRecord, activeSubjectId) || {}),
        subjectId: typeof rawRecord.subjectId === "string" ? rawRecord.subjectId : activeSubjectId,
        status: nextStatus,
        ...persistedPermissions,
      });
      onUpdated?.();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("aegis:consent-updated"));
      }
      onClose();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save consent choices.");
    } finally {
      setSaving(false);
    }
  };

  const expiresAt = new Date(currentTime + Number(duration) * 86400000).toLocaleDateString(
    "en-US",
    { month: "long", day: "numeric", year: "numeric" },
  );

  return (
    <Drawer
      opened={opened}
      onClose={() => {
        if (!saving) onClose();
      }}
      closeOnClickOutside={!saving}
      closeOnEscape={!saving}
      withCloseButton={!saving}
      position="right"
      size={560}
      title={
        <Stack gap={2}>
          <Title order={4}>{mode === "manage" ? "Manage consent" : "New permission"}</Title>
          <Text size="xs" c="dimmed">
            {mode === "manage"
              ? `Valid for ${consentRecord?.expiresAt ? "your consent period" : "365 days"}.`
              : "Set up what your identity can be used for."}
          </Text>
        </Stack>
      }
      overlayProps={{ backgroundOpacity: 0.32, blur: 2 }}
      padding="lg"
    >
      <Stack justify="space-between" h="100%" gap="md">
        <Stack gap="md">
          {mode === "new" && (
            <Stack gap="xs">
              <Progress value={reviewing ? 75 : 50} size="xs" color="brand" />
              <Text size="xs" c="dimmed" fw={600}>
                Step {reviewing ? "3" : "2"} of 4 · {reviewing ? "Review" : "Consent"}
              </Text>
              <Text size="sm" c="dimmed">
                {reviewing
                  ? "Review your choices before you confirm."
                  : "Nothing is approved for you. Turn on only what you are comfortable with."}
              </Text>
            </Stack>
          )}
          {syncing && (
            <Text size="xs" c="dimmed">Loading current consent settings…</Text>
          )}
          {error && (
            <Alert color="red" icon={<IconAlertCircle size={16} />} title="Could not save">
              {error}
            </Alert>
          )}
          {reviewing ? (
            <Stack gap="sm">
              {([
                ["voiceVerification", "Voice verification"],
                ["aiTraining", "AI training"],
                ["commercialUse", "Commercial use and royalties"],
              ] as const).map(([key, title]) => (
                <Group key={key} justify="space-between">
                  <Text size="sm">{title}</Text>
                  <Text size="sm" fw={600} c={values[key] ? "success.7" : "dimmed"}>
                    {values[key] ? "Allowed" : "Not allowed"}
                  </Text>
                </Group>
              ))}
              <Group justify="space-between" mt="sm">
                <Text size="sm">Consent expires</Text>
                <Text size="sm" fw={600}>{expiresAt}</Text>
              </Group>
            </Stack>
          ) : (
            <>
              <Stack gap="sm">
                <PermissionCard
                  permission="voiceVerification"
                  checked={values.voiceVerification}
                  onChange={(checked) => updatePermission("voiceVerification", checked)}
                />
                <PermissionCard
                  permission="aiTraining"
                  checked={values.aiTraining}
                  onChange={(checked) => updatePermission("aiTraining", checked)}
                />
                <PermissionCard
                  permission="commercialUse"
                  checked={values.commercialUse}
                  onChange={(checked) => updatePermission("commercialUse", checked)}
                />
              </Stack>
              {mode === "new" && (
                <Group justify="space-between" align="center">
                  <Text size="sm" fw={600}>Consent duration</Text>
                  <Select
                    aria-label="Consent duration"
                    data={durations}
                    value={duration}
                    onChange={(value) => value && setDuration(value)}
                    w={150}
                  />
                </Group>
              )}
              {mode === "manage" && (
                <Stack gap="sm">
                  <Group justify="space-between" align="center">
                    <Text size="sm" fw={600}>Set duration</Text>
                    <Select
                      aria-label="Set duration"
                      data={durations}
                      value={duration}
                      onChange={(value) => {
                        if (!value) return;
                        setDuration(value);
                        setExpiryDate(new Date(Date.now() + Number(value) * 86400000).toISOString().slice(0, 10));
                      }}
                      w={150}
                    />
                  </Group>
                  <TextInput
                    label="Consent expiry date"
                    type="date"
                    min={toTomorrowDateInputValue()}
                    value={expiryDate}
                    onChange={(event) => setExpiryDate(event.currentTarget.value)}
                  />
                  <Text size="xs" c="dimmed">
                    Current expiry date:{" "}
                    {consentRecord?.expiresAt
                      ? new Date(consentRecord.expiresAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "Not set"}
                  </Text>
                  {hasExistingVoice && !replacingVoice ? (
                    <Paper p="sm" bg="gray.0">
                      <Group justify="space-between" align="center" wrap="nowrap">
                        <Group gap="xs" wrap="nowrap">
                          <IconMicrophone size={18} color="var(--mantine-color-brand-7)" />
                          <Stack gap={0}>
                            <Group gap={4}>
                              <IconCheck size={14} color="var(--mantine-color-success-7)" />
                              <Text size="sm" fw={600}>Voiceprint already enrolled</Text>
                            </Group>
                            <Text size="xs" c="dimmed">Click × to replace with a new recording</Text>
                          </Stack>
                        </Group>
                        <ActionIcon
                          variant="subtle"
                          color="gray"
                          aria-label="Replace enrolled voiceprint"
                          onClick={() => setReplacingVoice(true)}
                        >
                          <IconX size={16} />
                        </ActionIcon>
                      </Group>
                    </Paper>
                  ) : (
                    <Stack gap={4}>
                      <VoiceCaptureField
                        title={hasExistingVoice ? "Replace voiceprint" : "Enroll voiceprint"}
                        description="Record or upload a voice sample. The original recording is not stored."
                        file={voiceFile}
                        onFileChange={setVoiceFile}
                        onError={setError}
                      />
                      {hasExistingVoice && (
                        <Button
                          variant="subtle"
                          size="xs"
                          color="gray"
                          onClick={() => {
                            setReplacingVoice(false);
                            setVoiceFile(null);
                          }}
                        >
                          Keep existing voiceprint
                        </Button>
                      )}
                    </Stack>
                  )}
                </Stack>
              )}
            </>
          )}
        </Stack>
        <Stack gap="md">
          <Divider />
          <Group justify="space-between">
            {mode === "manage" ? (
              <>
                <Button
                  variant="default"
                  color="red"
                  onClick={() => persistPermissions(true)}
                  loading={saving}
                  disabled={saving || syncing || !hasActiveConsent}
                >
                  Revoke all
                </Button>
                <Button onClick={() => persistPermissions()} loading={saving} disabled={saving || syncing}>
                  Done
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="default"
                  onClick={() => (reviewing ? setReviewing(false) : onClose())}
                  disabled={saving || syncing}
                >
                  {reviewing ? "Back" : "Cancel"}
                </Button>
                <Button
                  onClick={() => (reviewing ? persistPermissions() : setReviewing(true))}
                  loading={saving}
                  disabled={saving || syncing}
                >
                  {reviewing ? "Confirm choices" : "Review choices"}
                </Button>
              </>
            )}
          </Group>
        </Stack>
      </Stack>
    </Drawer>
  );
}
