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
import { useAppStore } from "../store/useAppStore";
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

const EMPTY_PERMISSIONS = {
  voiceVerification: false,
  aiTraining: false,
  commercialUse: false,
};

export default function PermissionDrawer({ opened, onClose, mode = "manage", onUpdated }: Props) {
  const router = useRouter();
  const { permissions, consentRecord, token, subjectId, setPermissions, setConsentRecord } = useAppStore();
  const hasActiveConsent = Boolean(consentRecord?.id && consentRecord.status !== "revoked");
  const [values, setValues] = useState(hasActiveConsent ? permissions : EMPTY_PERMISSIONS);
  const [duration, setDuration] = useState("365");
  const [expiryDate, setExpiryDate] = useState(() => toDateInputValue(consentRecord?.expiresAt));
  const [replacingVoice, setReplacingVoice] = useState(false);
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [currentTime, setCurrentTime] = useState(0);

  const hasExistingVoice = Boolean(subjectId || consentRecord?.subjectId);

  useEffect(() => {
    if (!opened) return;
    const timer = window.setTimeout(() => {
      setCurrentTime(Date.now());
      setValues(
        consentRecord?.id && consentRecord.status !== "revoked"
          ? permissions
          : EMPTY_PERMISSIONS,
      );
      setExpiryDate(toDateInputValue(consentRecord?.expiresAt));
      setReplacingVoice(false);
      setVoiceFile(null);
      setError("");
    }, 0);
    return () => window.clearTimeout(timer);
  }, [consentRecord?.expiresAt, consentRecord?.id, consentRecord?.status, opened, permissions]);

  const updatePermission = (key: PermissionKey, checked: boolean) => {
    setValues((current) => ({ ...current, [key]: checked }));
  };

  const persistPermissions = async (revokeAll = false) => {
    const activeSubjectId =
      subjectId ||
      consentRecord?.subjectId ||
      (typeof window !== "undefined"
        ? localStorage.getItem("subjectId") || sessionStorage.getItem("subjectId")
        : null);
    if (!activeSubjectId) {
      router.push("/consent");
      onClose();
      return;
    }

    setSaving(true);
    setError("");
    const next = revokeAll
      ? { voiceVerification: false, aiTraining: false, commercialUse: false }
      : values;
    const activeToken =
      token ||
      (typeof window !== "undefined"
        ? localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken")
        : null);
    const updating = mode === "manage" && Boolean(consentRecord?.id);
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
        if (consentRecord?.id) voiceForm.append("consentId", consentRecord.id);

        const voiceResponse = await fetch("/api/consent/voice", {
          method: "POST",
          headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : undefined,
          body: voiceForm,
        });
        const voiceData = await voiceResponse.json().catch(() => ({}));
        if (!voiceResponse.ok) {
          throw new Error(voiceData.error || voiceData.message || "Unable to update voiceprint.");
        }
      }

      const response = await fetch("/api/consent", {
        method: updating ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
        },
        body: JSON.stringify(
          updating
            ? {
                consentId: consentRecord?.id,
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
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || data.message || "Unable to save consent choices.");
      }

      const record = data.record || data;
      setValues(next);
      setPermissions(next);
      setConsentRecord({
        ...(consentRecord || {}),
        ...(record || {}),
        subjectId: record.subjectId || activeSubjectId,
        status: revokeAll || !Object.values(next).some(Boolean) ? "revoked" : "granted",
        allowVoiceVerification: next.voiceVerification,
        allowAiTraining: next.aiTraining,
        allowCommercialUse: next.commercialUse,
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
      onClose={onClose}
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
                >
                  Revoke all
                </Button>
                <Button onClick={() => persistPermissions()} loading={saving}>Done</Button>
              </>
            ) : (
              <>
                <Button
                  variant="default"
                  onClick={() => (reviewing ? setReviewing(false) : onClose())}
                  disabled={saving}
                >
                  {reviewing ? "Back" : "Cancel"}
                </Button>
                <Button onClick={() => (reviewing ? persistPermissions() : setReviewing(true))} loading={saving}>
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
