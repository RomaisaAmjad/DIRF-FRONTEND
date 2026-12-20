"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Alert,
  Button,
  Checkbox,
  Divider,
  FileInput,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import {
  IconAlertCircle,
  IconCheck,
  IconClock,
  IconUpload,
} from "@tabler/icons-react";
import AppShellLayout from "../components/AppShellLayout";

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
    </AppShellLayout>
  );
}
