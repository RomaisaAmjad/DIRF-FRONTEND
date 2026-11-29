"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  Anchor,
  Button,
  Box,
  Checkbox,
  FileButton,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Stepper,
  Text,
  TextInput,
  Textarea,
  Title,
} from "@mantine/core";
import {
  IconAlertCircle,
  IconCheck,
  IconFingerprint,
  IconMicrophone,
  IconUpload,
} from "@tabler/icons-react";
import { useAppStore } from "@/app/store/useAppStore";
import { PermissionCard } from "../components/PermissionCard";

const durationOptions = [
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "365", label: "1 year" },
  { value: "730", label: "2 years" },
];

export default function ConsentPage() {
  const router = useRouter();
  const {
    setPermissions,
    setUserData,
    setSubjectId,
    setConsentRecord,
    userName,
    userEmail,
    token,
  } = useAppStore();
  const [step, setStep] = useState(0);
  const [authChecked, setAuthChecked] = useState(false);
  const [fullName, setFullName] = useState(userName !== "Alex Morgan" ? userName : "");
  const [email, setEmail] = useState(userEmail !== "alex.morgan@company.com" ? userEmail : "");
  const [identityInfo, setIdentityInfo] = useState("");
  const [permissions, setLocalPermissions] = useState({
    voiceVerification: true,
    aiTraining: false,
    commercialUse: true,
  });
  const [duration, setDuration] = useState("365");
  const [voiceFileName, setVoiceFileName] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdConsent, setCreatedConsent] = useState<Record<string, unknown> | null>(null);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const savedToken = localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken");
      if (!token && !savedToken) router.replace("/login");
      else setAuthChecked(true);
      setCurrentTime(Date.now());
    }, 0);
    return () => {
      window.clearTimeout(timer);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      mediaRecorder.current?.stream.getTracks().forEach((track) => track.stop());
    };
  }, [audioUrl, router, token]);

  const setAudio = (file: File) => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setVoiceFileName(file.name);
    setAudioUrl(URL.createObjectURL(file));
  };

  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorder.current?.stop();
      setIsRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      mediaRecorder.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      recorder.onstop = () => {
        const file = new File(chunks, `voice-sample-${Date.now()}.webm`, {
          type: recorder.mimeType || "audio/webm",
        });
        setAudio(file);
        stream.getTracks().forEach((track) => track.stop());
      };
      recorder.start();
      setIsRecording(true);
    } catch (recordError) {
      console.error("Microphone recording unavailable:", recordError);
      setError("Microphone access is unavailable. Upload an audio sample to continue.");
    }
  };

  const submitConsent = async () => {
    setIsSubmitting(true);
    setError("");
    try {
      const activeToken = token || localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken");
      const activeSubjectId =
        useAppStore.getState().subjectId ||
        localStorage.getItem("subjectId") ||
        sessionStorage.getItem("subjectId");
      if (!activeSubjectId) {
        throw new Error("Unable to determine subject ID. Please sign in again.");
      }
      const response = await fetch("/api/consent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
        },
        body: JSON.stringify({
          subjectId: activeSubjectId,
          allowVoiceVerification: permissions.voiceVerification,
          allowAiTraining: permissions.aiTraining,
          allowCommercialUse: permissions.commercialUse,
          expiresAt: new Date(Date.now() + Number(duration) * 86400000).toISOString(),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to record consent on gateway.");

      const record = data.record || data;
      setCreatedConsent(record);
      setUserData({ name: fullName, email });
      setPermissions(permissions);
      if (record.subjectId) setSubjectId(record.subjectId);
      setConsentRecord(record);
      setStep(3);
    } catch (submitError) {
      console.error("Consent confirmation failed:", submitError);
      setError(submitError instanceof Error ? submitError.message : "Failed to register consent.");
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

  return (
    <Group align="stretch" gap={0} mih="100vh" wrap="nowrap">
      <Stack
        w={{ base: 220, md: 250 }}
        p="lg"
        bg="gray.1"
        visibleFrom="sm"
      >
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
                <Textarea
                  label="Identity information or role"
                  placeholder="Add context about your identity (optional)"
                  value={identityInfo}
                  onChange={(event) => setIdentityInfo(event.currentTarget.value)}
                  minRows={2}
                />
                <Paper p="md" bg="gray.0">
                  <Stack gap="sm">
                    <Group gap="xs">
                      <IconMicrophone size={20} color="var(--mantine-color-brand-7)" />
                      <Text fw={600}>Voice enrollment</Text>
                    </Group>
                    <Text size="sm" c="dimmed">
                      Upload a reference recording to enable voice verification.
                    </Text>
                    <Group>
                      <Button
                        variant={isRecording ? "light" : "default"}
                        color={isRecording ? "red" : "brand"}
                        leftSection={<IconMicrophone size={16} />}
                        onClick={toggleRecording}
                      >
                        {isRecording ? "Stop recording" : "Record sample"}
                      </Button>
                      <FileButton onChange={(file) => file && setAudio(file)} accept="audio/*">
                        {(props) => <Button {...props} variant="default" leftSection={<IconUpload size={16} />}>Upload audio</Button>}
                      </FileButton>
                    </Group>
                    {voiceFileName && <Text size="sm" c="success.7">{voiceFileName}</Text>}
                    {audioUrl && <Box component="audio" controls src={audioUrl} w="100%" />}
                  </Stack>
                </Paper>
                <Group justify="flex-end">
                  <Button
                    onClick={() => {
                      if (!fullName.trim() || !email.trim()) {
                        setError("Enter your full name and email address to continue.");
                      } else if (!voiceFileName) {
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
                      <Text size="sm" c="dimmed">
                        {currentTime
                          ? `Expires on ${new Date(currentTime + Number(duration) * 86400000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`
                          : "Consent expiry"}
                      </Text>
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
                <Group justify="space-between">
                  <Button variant="default" onClick={() => setStep(0)}>Back</Button>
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
                <Paper p="md">
                  <Stack gap="sm">
                    <Group justify="space-between">
                      <Text fw={600}>Identity subject</Text>
                      <Text size="sm">{fullName}</Text>
                    </Group>
                    <Group justify="space-between">
                      <Text fw={600}>Email address</Text>
                      <Text size="sm">{email}</Text>
                    </Group>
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
                  </Stack>
                </Paper>
                <Checkbox label="I confirm these consent choices." defaultChecked />
                <Group justify="space-between">
                  <Button variant="default" onClick={() => setStep(1)}>Back</Button>
                  <Button onClick={submitConsent} loading={isSubmitting}>Confirm consent</Button>
                </Group>
              </Stack>
            )}

            {step === 3 && (
              <Stack gap="md" align="center" py="xl">
                <IconCheck size={42} color="var(--mantine-color-success-7)" />
                <Title order={3}>Consent receipt created</Title>
                <Text c="dimmed" ta="center">
                  Your choices are recorded and can be managed from your overview.
                </Text>
                {(typeof createdConsent?.id === "string" || typeof createdConsent?.id === "number") && (
                  <Text size="xs" c="dimmed" ff="monospace">Receipt {String(createdConsent.id)}</Text>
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
