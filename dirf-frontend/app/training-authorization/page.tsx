"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Divider,
  Grid,
  Group,
  Paper,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { IconAlertCircle, IconCheck, IconClock } from "@tabler/icons-react";
import AppShellLayout from "../components/AppShellLayout";

const REASON_EXPLANATIONS: Record<string, string> = {
  CONSENT_MISSING: "Consent record is missing for this identity subject.",
  CONSENT_NOT_GRANTED: "Consent has not been granted or has been revoked.",
  TRAINING_NOT_PERMITTED: "AI training is not permitted for this identity.",
  CONSENT_EXPIRED: "Consent validity period has expired.",
  CONSENT_STALE_REAFFIRM_REQUIRED: "Consent is older than 180 days and requires user reaffirmation.",
  DATA_STALE: "The source data is too old (> 90 days) or capture date is missing and must be refreshed.",
};

const ruleLabels = [
  "Consent on record",
  "Consent not expired",
  "Data freshness",
  "Purpose match",
];

export default function TrainingAuthorizationPage() {
  const [inputSubjectId, setInputSubjectId] = useState("");
  const [activeSubjectId, setActiveSubjectId] = useState("");
  const [loading, setLoading] = useState(false);
  const [checked, setChecked] = useState(false);
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [errorCode, setErrorCode] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [lastVerified, setLastVerified] = useState("");

  async function checkAuthorization(value: string) {
    const trimmed = value.trim();
    if (!trimmed) {
      setErrorMessage("Please enter a valid Subject ID.");
      return;
    }
    setLoading(true);
    setErrorMessage("");
    setErrorCode("");
    setActiveSubjectId(trimmed);
    try {
      const response = await fetch("/api/training-authorization", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId: trimmed }),
      });
      const data = await response.json();
      setChecked(true);
      setLastVerified(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
      if (response.ok && data?.authorized === true) {
        setAuthorized(true);
      } else {
        setAuthorized(false);
        const code = typeof data?.code === "string" ? data.code : "";
        setErrorCode(code);
        setErrorMessage(REASON_EXPLANATIONS[code] || data?.error || "Training authorization check failed.");
      }
    } catch (requestError) {
      setChecked(true);
      setAuthorized(false);
      setErrorCode("NETWORK_ERROR");
      setErrorMessage(requestError instanceof Error ? requestError.message : "Unable to connect to DIRF backend.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const initialSubjectId = new URLSearchParams(window.location.search).get("subjectId") || "";
      if (initialSubjectId) {
        setInputSubjectId(initialSubjectId);
        void checkAuthorization(initialSubjectId);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const rulePassed = (index: number) => {
    if (!checked) return null;
    if (authorized) return true;
    if (index === 0) return !["CONSENT_MISSING", "CONSENT_NOT_GRANTED"].includes(errorCode);
    if (index === 1) return errorCode !== "CONSENT_EXPIRED";
    if (index === 2) return errorCode !== "DATA_STALE";
    return errorCode !== "TRAINING_NOT_PERMITTED";
  };

  return (
    <AppShellLayout>
      <Stack gap={4}>
        <Title order={1} size={26}>Training authorization</Title>
        <Text c="dimmed">Confirm consent is current before any model trains on a voice.</Text>
      </Stack>

      <Grid align="start">
        <Grid.Col span={{ base: 12, lg: 4 }}>
        <Paper p="md">
          <Stack component="form" gap="sm" onSubmit={(event) => {
            event.preventDefault();
            void checkAuthorization(inputSubjectId);
          }}>
            <Stack gap={2}>
              <Title order={3} size={18}>Identity subject</Title>
              <Text size="sm" c="dimmed">Enter the subject UUID to check live consent.</Text>
            </Stack>
            <TextInput
              label="Subject UUID"
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              value={inputSubjectId}
              onChange={(event) => setInputSubjectId(event.currentTarget.value)}
              ff="monospace"
              required
            />
            <Button type="submit" loading={loading} disabled={!inputSubjectId.trim()}>
              Check authorization
            </Button>
          </Stack>
        </Paper>
        </Grid.Col>

        <Grid.Col span={{ base: 12, lg: 8 }}>
        <Stack gap="sm">
          <Paper p="md">
            <Text size="xs" fw={600} c="dimmed">Gate decision</Text>
            <Group gap="xs" mt="xs">
              {checked
                ? authorized
                  ? <IconCheck size={20} color="var(--mantine-color-success-7)" />
                  : <IconAlertCircle size={20} color="var(--mantine-color-red-7)" />
                : <IconClock size={20} color="var(--mantine-color-dimmed)" />}
              <Title order={3} c={!checked ? "dimmed" : authorized ? "success.7" : "red.7"}>
                {!checked ? "Awaiting check" : authorized ? "Training authorized" : "Training not authorized"}
              </Title>
            </Group>
            <Text size="sm" c="dimmed" mt="xs">
              {checked ? errorMessage || "Consent and data requirements have been met." : "No subject has been checked in this session."}
            </Text>
            {activeSubjectId && (
              <Text size="xs" c="dimmed" ff="monospace" mt="sm">{activeSubjectId}</Text>
            )}
            {lastVerified && <Text size="xs" c="dimmed" mt={4}>Checked at {lastVerified}</Text>}
          </Paper>

          <Paper p="md">
            <Stack gap={2} mb="xs">
              <Title order={3} size={18}>Rules applied</Title>
              <Text size="sm" c="dimmed">Evaluated against DIRF Module 7 governance rules.</Text>
            </Stack>
            {ruleLabels.map((label, index) => {
              const passed = rulePassed(index);
              const StatusIcon = passed === null ? IconClock : passed ? IconCheck : IconAlertCircle;
              const statusColor = passed === null ? "dimmed" : passed ? "success.7" : "red.7";
              return (
                <Stack key={label} gap="sm">
                  {index > 0 && <Divider />}
                  <Group justify="space-between" py="sm">
                    <Stack gap={2}>
                      <Text size="sm" fw={600}>{label}</Text>
                      <Text size="xs" c="dimmed">
                        {index === 0 ? "AI training consent is explicitly allowed."
                          : index === 1 ? "Consent is within its validity period."
                            : index === 2 ? "Data has been collected within the last 90 days."
                              : "The request matches the authorized training purpose."}
                      </Text>
                    </Stack>
                    <Group gap={5} c={statusColor} wrap="nowrap">
                      <StatusIcon size={15} />
                      <Text size="xs" fw={600} c="inherit">
                        {passed === null ? "Pending" : passed ? "Passed" : "Failed"}
                      </Text>
                    </Group>
                  </Group>
                </Stack>
              );
            })}
          </Paper>
        </Stack>
        </Grid.Col>
      </Grid>

      {checked && !authorized && (
        <Alert color="red" icon={<IconAlertCircle size={16} />} title={errorCode || "Authorization denied"}>
          {errorMessage}
        </Alert>
      )}
    </AppShellLayout>
  );
}
