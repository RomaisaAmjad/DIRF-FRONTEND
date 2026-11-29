"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Alert,
  Button,
  Divider,
  FileInput,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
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

  const verify = async () => {
    if (!selectedFile) {
      setError("Choose an audio file before verifying.");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const body = new FormData();
      body.append("file", selectedFile);
      const response = await fetch("/api/clone-detection", { method: "POST", body });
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
  const decisionColor = result?.decision === "ALLOW"
    ? "success.7"
    : result?.decision === "DENY"
      ? "red.7"
      : result?.decision === "BORDERLINE"
        ? "yellow.8"
        : "dimmed";
  const DecisionIcon = result?.decision === "ALLOW"
    ? IconCheck
    : result?.decision === "DENY"
      ? IconAlertCircle
      : IconClock;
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
              }}
              accept="audio/*,.wav,.mp3"
              placeholder="Browse audio files"
              leftSection={<IconUpload size={16} />}
              clearable
            />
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
            <DetailRow label="Detection decision" value={result?.decision || "After verification"} />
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
          <Group justify="space-between" align="flex-start">
            <Stack gap={4}>
              <Title order={3} size={18}>Verification result</Title>
              <Text size="sm" c="dimmed">
                {result.provenance?.ownerDisplayName
                  ? `Audio source attributed to ${result.provenance.ownerDisplayName}.`
                  : "No verified source ownership information was returned."}
              </Text>
            </Stack>
            <Group gap={6} c={decisionColor}>
              <DecisionIcon size={18} />
              <Text fw={600} c="inherit">{result.decision}</Text>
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
