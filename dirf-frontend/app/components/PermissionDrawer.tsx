"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Divider,
  Drawer,
  Group,
  Progress,
  Select,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { IconAlertCircle } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useAppStore } from "../store/useAppStore";
import { PermissionCard, type PermissionKey } from "./PermissionCard";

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

export default function PermissionDrawer({ opened, onClose, mode = "new", onUpdated }: Props) {
  const router = useRouter();
  const { permissions, consentRecord, token, subjectId, setPermissions, setConsentRecord } = useAppStore();
  const [values, setValues] = useState(permissions);
  const [duration, setDuration] = useState("365");
  const [reviewing, setReviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    if (!opened) return;
    const timer = window.setTimeout(() => setCurrentTime(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, [opened]);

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

    try {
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
                expiresAt: new Date(Date.now() + Number(duration) * 86400000).toISOString(),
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
                <Text size="sm" c="success.7" fw={600}>✓ Changes save instantly</Text>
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
