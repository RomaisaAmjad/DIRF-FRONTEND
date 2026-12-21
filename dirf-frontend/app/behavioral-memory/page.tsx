"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  Button,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Tabs,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import {
  IconAlertCircle,
  IconCheck,
  IconClock,
  IconSearch,
} from "@tabler/icons-react";
import AppShellLayout from "../components/AppShellLayout";
import { useAppStore } from "../store/useAppStore";

type SnapshotDetails = {
  similarity: number;
  decision: "ALLOW" | "DENY" | "BORDERLINE";
  capturedAt: string;
  modelName?: string | null;
  modelVersion?: string | null;
};

type DriftEntry = {
  id: string;
  subjectId: string;
  snapshotId: string;
  driftScore: number | null;
  driftLevel: "stable" | "moderate" | "high" | "baseline";
  rollingBaseline: number | null;
  windowSize: number;
  computedAt: string;
  snapshot: SnapshotDetails;
};

type DriftHistoryResponse = {
  subjectId: string;
  subjectName?: string;
  entries: DriftEntry[];
  total: number;
};

const filters = ["all", "stable", "moderate", "high", "baseline"];

function levelColor(level?: DriftEntry["driftLevel"]) {
  if (level === "stable") return "success";
  if (level === "moderate") return "yellow";
  if (level === "high") return "red";
  return "brand";
}

function DriftStatus({ level }: { level?: DriftEntry["driftLevel"] }) {
  const Icon = level === "stable" ? IconCheck : level === "high" ? IconAlertCircle : IconClock;
  const label = level ? `${level[0].toUpperCase()}${level.slice(1)}` : "Pending";

  return (
    <Group gap={6} c={levelColor(level)} wrap="nowrap">
      <Icon size={16} />
      <Text size="sm" fw={600} c="inherit">{label}</Text>
    </Group>
  );
}

function DecisionStatus({ decision }: { decision: SnapshotDetails["decision"] }) {
  const color = decision === "ALLOW" ? "success.7" : decision === "DENY" ? "red.7" : "yellow.8";
  const Icon = decision === "ALLOW" ? IconCheck : decision === "DENY" ? IconAlertCircle : IconClock;

  return (
    <Group gap={6} c={color} wrap="nowrap">
      <Icon size={15} />
      <Text size="sm" fw={600} c="inherit">{decision}</Text>
    </Group>
  );
}

export default function BehavioralMemoryPage() {
  const router = useRouter();
  const { token, subjectId: storeSubjectId, setSubjectId, logout } = useAppStore();
  const [activeSubjectId, setActiveSubjectId] = useState("");
  const [filter, setFilter] = useState("all");
  const [data, setData] = useState<DriftHistoryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const getActiveToken = useCallback(() => {
    if (token) return token;
    if (typeof window === "undefined") return "";
    return localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken") || "";
  }, [token]);

  const fetchHistory = useCallback(async (subjectId: string, level = "all") => {
    const trimmed = subjectId.trim();
    if (!trimmed) {
      setError("Complete voice enrollment on the Consent page to view your behavioral memory.");
      return;
    }
    const activeToken = getActiveToken();
    if (!activeToken) {
      logout();
      router.replace("/login");
      return;
    }

    setLoading(true);
    setError("");
    setActiveSubjectId(trimmed);
    try {
      const params = new URLSearchParams({ subjectId: trimmed });
      if (level !== "all") params.set("driftLevel", level);
      const response = await fetch(`/api/behavioral-memory?${params.toString()}`, {
        headers: { Authorization: `Bearer ${activeToken}` },
        cache: "no-store",
      });
      if (response.status === 401) {
        logout();
        router.replace("/login");
        return;
      }
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result?.error || "Failed to load behavioral memory.");
      setData(result);
    } catch (fetchError) {
      setData(null);
      setError(fetchError instanceof Error ? fetchError.message : "Unable to connect to the DIRF backend.");
    } finally {
      setLoading(false);
    }
  }, [getActiveToken, logout, router]);

  useEffect(() => {
    let cancelled = false;

    async function loadOwnSubject() {
      const activeToken = getActiveToken();
      if (!activeToken) {
        logout();
        router.replace("/login");
        return;
      }

      const storedSubjectId =
        storeSubjectId ||
        (typeof window !== "undefined"
          ? localStorage.getItem("subjectId") || sessionStorage.getItem("subjectId") || ""
          : "");

      if (storedSubjectId) {
        if (!cancelled) {
          setActiveSubjectId(storedSubjectId);
          void fetchHistory(storedSubjectId, "all");
        }
        return;
      }

      try {
        const res = await fetch("/api/consent", {
          headers: { Authorization: `Bearer ${activeToken}` },
          cache: "no-store",
        });
        if (res.status === 401) {
          logout();
          router.replace("/login");
          return;
        }
        const consentData = await res.json().catch(() => ({}));
        const resolved = consentData?.subjectId || consentData?.record?.subjectId || "";
        if (!cancelled) {
          if (resolved) {
            setSubjectId(resolved);
            setActiveSubjectId(resolved);
            void fetchHistory(resolved, "all");
          } else {
            setError("No identity subject found for your account. Complete voice enrollment first.");
          }
        }
      } catch {
        if (!cancelled) {
          setError("Unable to resolve your identity subject.");
        }
      }
    }

    void loadOwnSubject();
    return () => {
      cancelled = true;
    };
  }, [fetchHistory, getActiveToken, logout, router, setSubjectId, storeSubjectId]);

  const latest = data?.entries?.[0] || null;
  const level = latest?.driftLevel;
  const summary = useMemo(() => {
    if (!activeSubjectId) return "Enter a subject ID to view its behavioral history.";
    if (!latest) return "No behavioral snapshots have been recorded for this identity yet.";
    if (level === "stable") return "Voice similarity is within normal baseline parameters.";
    if (level === "moderate") return "Voice variation indicates a noticeable acoustic shift.";
    if (level === "high") return "A significant behavioral anomaly was detected and should be reviewed.";
    return "Initial baseline reading established for this identity subject.";
  }, [activeSubjectId, latest, level]);

  const changeFilter = (value: string) => {
    setFilter(value);
    if (activeSubjectId) void fetchHistory(activeSubjectId, value);
  };

  return (
    <AppShellLayout>
      <Stack gap={4}>
        <Title order={1} size={26}>Behavioral memory</Title>
        <Text c="dimmed">Continuous drift monitoring and rolling similarity baselines.</Text>
      </Stack>

      <Paper p="md">
        <Stack gap="sm">
          <Stack gap={2}>
            <Title order={3} size={18}>Your subject drift memory</Title>
            <Text size="sm" c="dimmed">Retrieve your own historical behavioral snapshots and voice drift metrics.</Text>
          </Stack>
          <Group
            component="form"
            onSubmit={(event) => {
              event.preventDefault();
              void fetchHistory(activeSubjectId, filter);
            }}
            align="end"
          >
            <TextInput
              label="Your Subject UUID"
              placeholder="Resolved from your signed-in identity"
              value={activeSubjectId}
              readOnly
              leftSection={<IconSearch size={16} />}
              ff="monospace"
              w="100%"
            />
            <Button type="submit" loading={loading} disabled={!activeSubjectId}>Refresh drift memory</Button>
          </Group>
          {error && <Alert color="red" icon={<IconAlertCircle size={16} />}>{error}</Alert>}
          {activeSubjectId && (
            <Group justify="space-between">
              <Text size="xs" c="dimmed" ff="monospace">
                {data?.subjectName ? `${data.subjectName} · ` : ""}{activeSubjectId}
              </Text>
              <Text size="xs" c="dimmed">{data?.total ?? 0} snapshots</Text>
            </Group>
          )}
        </Stack>
      </Paper>

      <Paper p="md">
        <Group justify="space-between" align="flex-start">
          <Stack gap={4}>
            <Title order={3} size={18}>
              {!activeSubjectId ? "Awaiting subject query" : loading ? "Loading drift history…" : latest ? "Behavioral status" : "No snapshots recorded"}
            </Title>
            <Text size="sm" c="dimmed">{summary}</Text>
          </Stack>
          <DriftStatus level={level} />
        </Group>
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} mt="lg">
          {[
            ["Current similarity", latest ? `${(latest.snapshot.similarity * 100).toFixed(1)}%` : "—"],
            ["Rolling baseline", latest?.rollingBaseline != null ? `${(latest.rollingBaseline * 100).toFixed(1)}%` : "Initial"],
            ["Drift score (Δ)", latest?.driftScore != null ? latest.driftScore.toFixed(4) : "0.0000"],
            ["Latest decision", latest?.snapshot.decision || "—"],
          ].map(([label, value]) => (
            <Paper key={label} p="sm" bg="gray.0">
              <Text size="xs" c="dimmed" fw={600}>{label}</Text>
              <Title order={3} size={22} mt="xs">{value}</Title>
              <Text size="xs" c="dimmed" mt={4}>
                {label === "Rolling baseline" && latest?.windowSize
                  ? `Average of ${latest.windowSize} readings`
                  : label === "Latest decision" && latest?.computedAt
                    ? new Date(latest.computedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                    : "\u00a0"}
              </Text>
            </Paper>
          ))}
        </SimpleGrid>
      </Paper>

      <Paper p="md">
        <Group justify="space-between" mb="md">
          <Stack gap={2}>
            <Title order={3} size={18}>Behavioral snapshot history</Title>
            <Text size="sm" c="dimmed">Sequential verification measurements and drift calculations.</Text>
          </Stack>
          <Tabs value={filter} onChange={(value) => value && changeFilter(value)}>
            <Tabs.List>
              {filters.map((value) => (
                <Tabs.Tab key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</Tabs.Tab>
              ))}
            </Tabs.List>
          </Tabs>
        </Group>
        {loading ? (
          <Text c="dimmed" ta="center" py="xl">Loading historical snapshots…</Text>
        ) : data?.entries?.length ? (
          <Table.ScrollContainer minWidth={760}>
            <Table>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Timestamp</Table.Th>
                  <Table.Th>Similarity</Table.Th>
                  <Table.Th>Baseline</Table.Th>
                  <Table.Th>Drift (Δ)</Table.Th>
                  <Table.Th>Decision</Table.Th>
                  <Table.Th>Drift level</Table.Th>
                  <Table.Th>Model</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {data.entries.map((entry) => (
                  <Table.Tr key={entry.id}>
                    <Table.Td>{new Date(entry.computedAt).toLocaleString()}</Table.Td>
                    <Table.Td>{(entry.snapshot.similarity * 100).toFixed(1)}%</Table.Td>
                    <Table.Td>{entry.rollingBaseline != null ? `${(entry.rollingBaseline * 100).toFixed(1)}%` : "Initial"}</Table.Td>
                    <Table.Td ff="monospace">{entry.driftScore != null ? entry.driftScore.toFixed(4) : "0.0000"}</Table.Td>
                    <Table.Td><DecisionStatus decision={entry.snapshot.decision} /></Table.Td>
                    <Table.Td><DriftStatus level={entry.driftLevel} /></Table.Td>
                    <Table.Td>{entry.snapshot.modelName ? `${entry.snapshot.modelName} (${entry.snapshot.modelVersion || "v1"})` : "ECAPA-TDNN"}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        ) : (
          <Text c="dimmed" ta="center" py="xl">
            {activeSubjectId ? "No snapshot records match this filter." : "Query a Subject UUID to display its behavioral timeline."}
          </Text>
        )}
      </Paper>
    </AppShellLayout>
  );
}
