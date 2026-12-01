"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import {
  IconAlertCircle,
  IconAlertTriangle,
  IconCheck,
  IconSearch,
  IconShieldCheck,
} from "@tabler/icons-react";
import { useAppStore } from "../store/useAppStore";
import AppShellLayout from "../components/AppShellLayout";

type AlertRecord = {
  id: string;
  decision: string;
  severity: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

type RawAlert = {
  id: string;
  decision: string;
  severity: string;
  message?: string;
  is_read?: boolean;
  isRead?: boolean;
  createdAt?: string;
  created_at?: string;
};

export default function SecurityAlertsPage() {
  const storeSubjectId = useAppStore((state) => state.subjectId);
  const token = useAppStore((state) => state.token);
  const consentRecord = useAppStore((state) => state.consentRecord);
  const setSubjectId = useAppStore((state) => state.setSubjectId);
  const [userIdFromUrl, setUserIdFromUrl] = useState("");
  const [urlResolved, setUrlResolved] = useState(false);
  const [alerts, setAlerts] = useState<AlertRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [actionLoading, setActionLoading] = useState("");
  const activeUserId = userIdFromUrl || storeSubjectId || consentRecord?.subjectId || "";

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      setUserIdFromUrl(params.get("userId") || params.get("subjectId") || "");
      setUrlResolved(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!urlResolved || activeUserId) return;

    let cancelled = false;
    async function resolveSubject() {
      try {
        const activeToken = token || localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken");
        if (!activeToken) throw new Error("Please sign in to load your alerts.");
        const response = await fetch("/api/consent", {
          headers: { Authorization: `Bearer ${activeToken}` },
          cache: "no-store",
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "Unable to resolve your voice subject.");
        const resolvedSubjectId = data.subjectId || data.record?.subjectId;
        if (!resolvedSubjectId) throw new Error("No identity subject is registered for this account.");
        if (!cancelled) setSubjectId(resolvedSubjectId);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unable to resolve your voice subject.");
      }
    }

    resolveSubject();
    return () => {
      cancelled = true;
    };
  }, [activeUserId, token, setSubjectId, urlResolved]);

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (!activeUserId) {
        setAlerts([]);
        return;
      }

      const activeToken = token || localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken");
      const response = await fetch(`/api/alerts?userId=${encodeURIComponent(activeUserId)}`, {
        headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : undefined,
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.success === false) {
        throw new Error(data.error || `HTTP ${response.status}: Failed to load security alerts`);
      }
      const rows: RawAlert[] = Array.isArray(data.data) ? data.data : [];
      setAlerts(rows.map((item) => ({
        id: item.id,
        decision: item.decision,
        severity: item.severity,
        message: item.message || "",
        isRead: typeof item.is_read === "boolean" ? item.is_read : Boolean(item.isRead),
        createdAt: item.createdAt || item.created_at || new Date().toISOString(),
      })));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load alerts.");
    } finally {
      setLoading(false);
    }
  }, [activeUserId, token]);

  useEffect(() => {
    const timer = window.setTimeout(() => void fetchAlerts(), 0);
    return () => window.clearTimeout(timer);
  }, [fetchAlerts]);

  const markAsRead = async (id: string) => {
    setActionLoading(id);
    try {
      const response = await fetch(`/api/alerts/${encodeURIComponent(id)}/read`, { method: "PATCH" });
      if (!response.ok) throw new Error("Unable to mark this alert as read.");
      setAlerts((current) => current.map((item) => item.id === id ? { ...item, isRead: true } : item));
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Unable to update alert.");
    } finally {
      setActionLoading("");
    }
  };

  const unreadCount = alerts.filter((item) => !item.isRead).length;
  const filteredAlerts = useMemo(() => alerts.filter((item) => {
    if (filter === "unread" && item.isRead) return false;
    if (filter === "critical" && item.severity !== "CRITICAL") return false;
    const query = search.trim().toLowerCase();
    return !query || `${item.message} ${item.decision} ${item.severity}`.toLowerCase().includes(query);
  }), [alerts, filter, search]);

  return (
    <AppShellLayout>
      <Stack gap={4}>
        <Title order={1} size={26}>Security alerts</Title>
        <Text c="dimmed">
          Alerts notify you about important identity events, clone detections, and authorization changes.
        </Text>
      </Stack>

      <SimpleGrid cols={{ base: 1, sm: 3 }}>
        <Paper p="md">
          <Text size="xs" c="dimmed" fw={600}>Total alerts</Text>
          <Title order={2} mt="xs">{alerts.length}</Title>
        </Paper>
        <Paper p="md">
          <Text size="xs" c="dimmed" fw={600}>Unread</Text>
          <Title order={2} mt="xs" c={unreadCount ? "red.7" : "dark.8"}>{unreadCount}</Title>
        </Paper>
        <Paper p="md">
          <Text size="xs" c="dimmed" fw={600}>Critical</Text>
          <Title order={2} mt="xs" c="red.7">{alerts.filter((item) => item.severity === "CRITICAL").length}</Title>
        </Paper>
      </SimpleGrid>

      <Paper p="md">
        <Group justify="space-between" mb="md">
          <Tabs value={filter} onChange={(value) => value && setFilter(value)}>
            <Tabs.List>
              {[
                ["All", "all"],
                ["Unread", "unread"],
                ["Critical", "critical"],
              ].map(([label, value]) => (
                <Tabs.Tab key={value} value={value}>{label}</Tabs.Tab>
              ))}
            </Tabs.List>
          </Tabs>
          <TextInput
            leftSection={<IconSearch size={16} />}
            placeholder="Search alerts"
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            w={{ base: 180, sm: 260 }}
          />
        </Group>

        {error && <Alert color="red" icon={<IconAlertCircle size={16} />} mb="md">{error}</Alert>}
        {loading ? (
          <Text c="dimmed" ta="center" py="xl">Loading alerts…</Text>
        ) : filteredAlerts.length ? (
          <Stack gap="sm">
            {filteredAlerts.map((item) => (
              <Paper key={item.id} p="md" bg={item.isRead ? "white" : "gray.0"}>
                <Group justify="space-between" align="flex-start" wrap="nowrap">
                  <Stack gap="xs">
                    <Group gap="xs">
                      <Group gap={5} c={item.severity === "CRITICAL" ? "red.7" : "yellow.8"}>
                        <IconAlertTriangle size={15} />
                        <Text size="xs" fw={700} c="inherit">{item.severity}</Text>
                      </Group>
                      <Text fw={600} size="sm">
                        {item.decision === "DENY"
                          ? "Unauthorized voice clone detected"
                          : item.decision === "BORDERLINE"
                            ? "Borderline similarity flagged"
                            : `Security event: ${item.decision}`}
                      </Text>
                    </Group>
                    <Text size="sm" c="dimmed">{item.message || "No additional details provided."}</Text>
                    <Text size="xs" c="dimmed">
                      {new Date(item.createdAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </Text>
                  </Stack>
                  {item.isRead ? (
                    <Group gap={5} c="dimmed" wrap="nowrap">
                      <IconCheck size={15} />
                      <Text size="xs">Read</Text>
                    </Group>
                  ) : (
                    <Button size="xs" variant="subtle" loading={actionLoading === item.id} onClick={() => markAsRead(item.id)}>
                      Mark as read
                    </Button>
                  )}
                </Group>
              </Paper>
            ))}
          </Stack>
        ) : (
          <Stack align="center" py="xl" gap="xs">
            <IconShieldCheck size={30} color="var(--mantine-color-success-7)" />
            <Text fw={600}>{error ? "Alerts could not be loaded" : "No security alerts"}</Text>
            <Text size="sm" c="dimmed">{error || "No identity security flags detected for this account."}</Text>
            <Button variant="default" size="xs" onClick={fetchAlerts}>Refresh</Button>
          </Stack>
        )}
      </Paper>
    </AppShellLayout>
  );
}
