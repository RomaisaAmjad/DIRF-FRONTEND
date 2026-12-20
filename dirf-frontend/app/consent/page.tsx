"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  Anchor,
  Button,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Stepper,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import {
  IconAlertCircle,
  IconCheck,
  IconFingerprint,
} from "@tabler/icons-react";
import { useAppStore, type ConsentRecordInfo } from "@/app/store/useAppStore";
import { isLocalConsentFallbackSource } from "@/app/lib/fallbacks";
import { PermissionCard } from "../components/PermissionCard";
import FallbackNotice from "../components/FallbackNotice";
import { VoiceCaptureField } from "../components/VoiceCaptureField";

const durationOptions = [
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "365", label: "1 year" },
  { value: "730", label: "2 years" },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toConsentRecord(
  value: Record<string, unknown>,
  subjectId: string,
  source: "backend" | "local",
): ConsentRecordInfo {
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
    source,
  };
}

function consentSource(value: unknown): "backend" | "local" {
  return isRecord(value) && isLocalConsentFallbackSource(value.source) ? "local" : "backend";
}

export default function ConsentPage() {
  const router = useRouter();
  const {
    userName,
    userEmail,
    token,
    setPermissions,
    setUserData,
    setSubjectId,
    setConsentRecord,
  } = useAppStore();
  const [step, setStep] = useState(0);
  const [authChecked, setAuthChecked] = useState(false);
  const [fullName, setFullName] = useState(userName !== "Alex Morgan" ? userName : "");
  const [email, setEmail] = useState(userEmail !== "alex.morgan@company.com" ? userEmail : "");
  const [permissions, setLocalPermissions] = useState({
    voiceVerification: false,
    aiTraining: false,
    commercialUse: false,
  });
  const [duration, setDuration] = useState("365");
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [alreadyEnrolled, setAlreadyEnrolled] = useState(false);
  const [enrolledSubjectId, setEnrolledSubjectId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdConsent, setCreatedConsent] = useState<ConsentRecordInfo | null>(null);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const savedToken = token || localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken");
      if (!savedToken) {
        router.replace("/login");
        return;
      }

      setCurrentTime(Date.now());
      void fetch("/api/consent", {
        headers: { Authorization: `Bearer ${savedToken}` },
        signal: controller.signal,
        cache: "no-store",
      })
        .then(async (response) => {
          if (!response.ok) return;
          const data: unknown = await response.json();
          if (isRecord(data) && typeof data.subjectId === "string" && data.subjectId && isRecord(data.record)) {
            setAlreadyEnrolled(true);
            setEnrolledSubjectId(data.subjectId);
            setSubjectId(data.subjectId);
            setStep(1);
          }
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === "AbortError") return;
        })
        .finally(() => {
          setAuthChecked(true);
        });
    }, 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [router, setSubjectId, token]);

  const submitConsent = async () => {
    if (!alreadyEnrolled && !voiceFile) {
      setError("Record or upload a voice sample before granting consent.");
      setStep(0);
      return;
    }
    if (!Object.values(permissions).some(Boolean)) {
      setError("Select at least one permission to continue.");
      setStep(1);
      return;
    }

    const activeToken =
      token || localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken");
    if (!activeToken) {
      setError("Please sign in again before granting consent.");
      router.replace("/login");
      return;
    }

    setIsSubmitting(true);
    setError("");
    const expiresAtIso = new Date(Date.now() + Number(duration) * 24 * 60 * 60 * 1000).toISOString();

    try {
      if (alreadyEnrolled && enrolledSubjectId) {
        const response = await fetch("/api/consent", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${activeToken}`,
          },
          body: JSON.stringify({
            subjectId: enrolledSubjectId,
            allowVoiceVerification: permissions.voiceVerification,
            allowAiTraining: permissions.aiTraining,
            allowCommercialUse: permissions.commercialUse,
            expiresAt: expiresAtIso,
          }),
        });
        const data: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          const message = isRecord(data) && typeof data.error === "string"
            ? data.error
            : "Failed to create new permission.";
          throw new Error(message);
        }
        if (!isRecord(data) || !isRecord(data.record)) {
          throw new Error("Consent service returned an invalid consent record.");
        }
        const record = toConsentRecord(data.record, enrolledSubjectId, consentSource(data));
        setCreatedConsent(record);
        setPermissions(permissions);
        setConsentRecord(record);
        setStep(3);
        return;
      }

      if (!voiceFile) return;
      const formData = new FormData();
      formData.append("file", voiceFile);
      formData.append("allowVoiceVerification", String(permissions.voiceVerification));
      formData.append("allowAiTraining", String(permissions.aiTraining));
      formData.append("allowCommercialUse", String(permissions.commercialUse));
      formData.append("expiresAt", expiresAtIso);

      const response = await fetch("/api/consent/enroll", {
        method: "POST",
        headers: { Authorization: `Bearer ${activeToken}` },
        body: formData,
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = data && typeof data === "object" && "error" in data && typeof data.error === "string"
          ? data.error
          : "Voice enrollment and consent failed.";
        throw new Error(message);
      }
      if (!isRecord(data) || !isRecord(data.record) || typeof data.subjectId !== "string") {
        throw new Error("Enrollment service returned an invalid consent record.");
      }

      const record = toConsentRecord(data.record, data.subjectId, consentSource(data));
      setCreatedConsent(record);
      setUserData({ name: fullName.trim(), email: email.trim() });
      setPermissions(permissions);
      setSubjectId(data.subjectId);
      setConsentRecord(record);
      setStep(3);
    } catch (submitError) {
      console.error("Consent confirmation failed.");
      setError(submitError instanceof Error ? submitError.message : "Voice enrollment and consent failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!authChecked) {
    return (
      <Stack mih="100vh" justify="center" align="center">
        <Text c="dimmed">Verifying authorization…</Text>
      </Stack>
    );
  }

  const expiresAt = currentTime
    ? new Date(currentTime + Number(duration) * 24 * 60 * 60 * 1000).toLocaleDateString(
        "en-US",
        { month: "long", day: "numeric", year: "numeric" },
      )
    : "—";

  return (
    <Group align="stretch" gap={0} mih="100vh" wrap="nowrap">
      <Stack w={{ base: 220, md: 250 }} p="lg" bg="gray.1" visibleFrom="sm">
        <Anchor
          component="button"
          onClick={() => router.push("/dashboard")}
          underline="never"
          c="dark.8"
          mb="xl"
        >
          <Group gap={8}>
            <IconFingerprint size={22} color="var(--mantine-color-brand-7)" />
            <Text fw={700}>AEGIS</Text>
          </Group>
        </Anchor>
        <Stepper active={step} orientation="vertical" allowNextStepsSelect={false}>
          <Stepper.Step label="Identity" description="Your identity" />
          <Stepper.Step label="Consent" description="Permissions" />
          <Stepper.Step label="Review" description="Review choices" />
          <Stepper.Step label="Complete" description="Receipt created" />
        </Stepper>
      </Stack>

      <Stack flex={1} p={{ base: "md", sm: 40 }} align="center" justify="center">
        <Paper w="100%" maw={720} p={{ base: "md", sm: 32 }}>
          <Stack gap="lg">
            <Group justify="space-between">
              <Stack gap={2}>
                <Text size="xs" c="dimmed" fw={600}>Step {step + 1} of 4</Text>
                <Title order={1} size={28}>
                  {["Your identity", "What may be done with your identity?", "Review your choices", "Consent recorded"][step]}
                </Title>
                <Text c="dimmed">
                  {step === 1
                    ? "Nothing is approved for you. You can change any of these later."
                    : step === 3
                      ? "Your permission choices are securely recorded."
                      : "Set up your identity protection and choose exactly what you allow."}
                </Text>
              </Stack>
              <Button variant="default" onClick={() => router.push("/dashboard")}>Cancel</Button>
            </Group>

            {error && <Alert color="red" icon={<IconAlertCircle size={16} />}>{error}</Alert>}

            {step === 0 && (
              <Stack gap="md">
                <SimpleGrid cols={{ base: 1, sm: 2 }}>
                  <TextInput label="Full name" value={fullName} onChange={(event) => setFullName(event.currentTarget.value)} required />
                  <TextInput label="Email address" type="email" value={email} onChange={(event) => setEmail(event.currentTarget.value)} required />
                </SimpleGrid>
                <VoiceCaptureField
                  file={voiceFile}
                  onFileChange={setVoiceFile}
                  onError={setError}
                />
                <Group justify="flex-end">
                  <Button
                    onClick={() => {
                      if (!fullName.trim() || !email.trim()) {
                        setError("Enter your full name and email address to continue.");
                      } else if (!voiceFile) {
                        setError("Record or upload a voice sample to continue.");
                      } else {
                        setError("");
                        setStep(1);
                      }
                    }}
                  >
                    Continue
                  </Button>
                </Group>
              </Stack>
            )}

            {step === 1 && (
              <Stack gap="md">
                {alreadyEnrolled && (
                  <Alert color="brand" title="Identity & voiceprint already enrolled">
                    Create a new permission policy below, or use Manage Consent on the dashboard to update your voiceprint or expiry date.
                  </Alert>
                )}
                <PermissionCard
                  permission="voiceVerification"
                  checked={permissions.voiceVerification}
                  onChange={(checked) => setLocalPermissions((current) => ({ ...current, voiceVerification: checked }))}
                />
                <PermissionCard
                  permission="aiTraining"
                  checked={permissions.aiTraining}
                  onChange={(checked) => setLocalPermissions((current) => ({ ...current, aiTraining: checked }))}
                />
                <PermissionCard
                  permission="commercialUse"
                  checked={permissions.commercialUse}
                  onChange={(checked) => setLocalPermissions((current) => ({ ...current, commercialUse: checked }))}
                />
                <Paper p="md">
                  <Group justify="space-between" align="center">
                    <Stack gap={2}>
                      <Text fw={600}>Consent duration</Text>
                      <Text size="sm" c="dimmed">Expires on {expiresAt}</Text>
                    </Stack>
                    <Select
                      aria-label="Consent duration"
                      data={durationOptions}
                      value={duration}
                      onChange={(value) => value && setDuration(value)}
                      w={140}
                    />
                  </Group>
                </Paper>
                <Group justify={alreadyEnrolled ? "flex-end" : "space-between"}>
                  {!alreadyEnrolled && (
                    <Button variant="default" onClick={() => setStep(0)}>Back</Button>
                  )}
                  <Button
                    onClick={() => {
                      if (!Object.values(permissions).some(Boolean)) {
                        setError("Select at least one permission to continue.");
                        return;
                      }
                      setError("");
                      setStep(2);
                    }}
                  >
                    Review choices
                  </Button>
                </Group>
              </Stack>
            )}

            {step === 2 && (
              <Stack gap="md">
                <Text size="sm" c="dimmed">
                  Review these permissions before your voice sample is processed and your consent is signed.
                </Text>
                <Paper p="md">
                  <Stack gap="sm">
                    <Text fw={600}>{fullName}</Text>
                    <Text size="sm" c="dimmed">{email}</Text>
                    {([
                      ["voiceVerification", "Voice verification"],
                      ["aiTraining", "AI training"],
                      ["commercialUse", "Commercial use and royalties"],
                    ] as const).map(([key, title]) => (
                      <Group key={key} justify="space-between">
                        <Text size="sm">{title}</Text>
                        <Text size="sm" fw={600} c={permissions[key] ? "success.7" : "dimmed"}>
                          {permissions[key] ? "Allowed" : "Not allowed"}
                        </Text>
                      </Group>
                    ))}
                    <Group justify="space-between">
                      <Text size="sm">Duration</Text>
                      <Text size="sm">{durationOptions.find((option) => option.value === duration)?.label}</Text>
                    </Group>
                    <Group justify="space-between">
                      <Text size="sm">Expires</Text>
                      <Text size="sm">{expiresAt}</Text>
                    </Group>
                  </Stack>
                </Paper>
                <Group justify="space-between">
                  <Button variant="default" onClick={() => setStep(1)} disabled={isSubmitting}>Back</Button>
                  <Button onClick={submitConsent} loading={isSubmitting}>Confirm consent</Button>
                </Group>
              </Stack>
            )}

            {step === 3 && (
              <Stack gap="md" align="center" py="xl">
                <IconCheck size={42} color="var(--mantine-color-success-7)" />
                <Title order={3}>Voiceprint and consent saved</Title>
                <FallbackNotice kind="consent" source={createdConsent?.source ?? null} />
                <Text c="dimmed" ta="center">
                  Your audio was processed into a voiceprint, and the original recording was not stored.
                </Text>
                {createdConsent?.id && (
                  <Text size="xs" c="dimmed" ff="monospace">Consent receipt {createdConsent.id}</Text>
                )}
                <Button onClick={() => router.push("/dashboard")}>Go to overview</Button>
              </Stack>
            )}
          </Stack>
        </Paper>
      </Stack>
    </Group>
  );
}
