"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  Button,
  Group,
  Pagination,
  Paper,
  SimpleGrid,
  Stack,
  Table,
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
import { LuBan, LuCircleAlert, LuCircleCheck, LuClock, LuTriangleAlert } from "react-icons/lu";
import { useAppStore } from "../store/useAppStore";
import AppShellLayout from "../components/AppShellLayout";
import { StatusLabel } from "../components/StatusLabel";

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

type ThreatRecord = {
  id: string;
  clientAppId?: string | null;
  ruleTriggered: string;
  requestCount: number;
  threshold: number;
  windowSeconds: number;
  severity: string;
  status: string;
  actionTaken: string;
  createdAt: string;
  clientApplication?: {
    id: string;
    name: string;
    appKey: string;
    isActive: boolean;
  } | null;
};

export default function SecurityAlertsPage() {
  const router = useRouter();
  const storeSubjectId = useAppStore((state) => state.subjectId);
  const storeUserRole = useAppStore((state) => state.userRole);
  const token = useAppStore((state) => state.token);
  const consentRecord = useAppStore((state) => state.consentRecord);
  const setSubjectId = useAppStore((state) => state.setSubjectId);
  const logout = useAppStore((state) => state.logout);
  const [userIdFromUrl, setUserIdFromUrl] = useState("");
  const [storedRole, setStoredRole] = useState("");
  const [urlResolved, setUrlResolved] = useState(false);
  const [alerts, setAlerts] = useState<AlertRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [actionLoading, setActionLoading] = useState("");
  const [threats, setThreats] = useState<ThreatRecord[]>([]);
  const [threatsLoading, setThreatsLoading] = useState(false);
  const [threatsError, setThreatsError] = useState("");
  const [threatsPage, setThreatsPage] = useState(1);
  const [threatsTotalPages, setThreatsTotalPages] = useState(1);
  const [threatsTotal, setThreatsTotal] = useState(0);
  const [simulating, setSimulating] = useState(false);
  const [reactivatingThreatId, setReactivatingThreatId] = useState("");
  const [threatsNotice, setThreatsNotice] = useState<{
    color: "green" | "yellow";
    message: string;
  } | null>(null);
  const reactivatingRef = useRef(false);
  const activeUserId = userIdFromUrl || storeSubjectId || consentRecord?.subjectId || "";
  const effectiveRole = storedRole || storeUserRole;
  const isStaffOrAdmin = effectiveRole === "staff" || effectiveRole === "admin";

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      setUserIdFromUrl(params.get("userId") || params.get("subjectId") || "");
      setStoredRole(sessionStorage.getItem("userRole") || localStorage.getItem("userRole") || "");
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
        if (response.status === 401) {
          logout();
          router.replace("/login");
          return;
        }
        if (response.status === 404) return;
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
      const activeToken = token || localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken");
      if (!activeToken) {
        setAlerts([]);
        return;
      }

      const response = await fetch("/api/alerts", {
        headers: { Authorization: `Bearer ${activeToken}` },
        cache: "no-store",
      });
      if (response.status === 401) {
        logout();
        router.replace("/login");
        return;
      }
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
  }, [logout, router, token]);

  useEffect(() => {
    const timer = window.setTimeout(() => void fetchAlerts(), 0);
    return () => window.clearTimeout(timer);
  }, [fetchAlerts]);

  const fetchThreats = useCallback(async (pageToLoad = threatsPage) => {
    if (!isStaffOrAdmin) {
      setThreats([]);
      setThreatsLoading(false);
      return;
    }
    setThreatsLoading(true);
    setThreatsError("");
    try {
      const activeToken = token || localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken");
      if (!activeToken) {
        setThreats([]);
        return;
      }
      const response = await fetch(`/api/exfiltration/threats?page=${pageToLoad}&limit=10`, {
        headers: { Authorization: `Bearer ${activeToken}` },
        cache: "no-store",
      });
      if (response.status === 401) {
        logout();
        router.replace("/login");
        return;
      }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || data.message || `HTTP ${response.status}: Failed to load exfiltration threats`);
      }
      setThreats(Array.isArray(data.threats) ? data.threats : []);
      if (data.pagination && typeof data.pagination === "object") {
        setThreatsTotalPages(Math.max(1, Number(data.pagination.totalPages) || 1));
        setThreatsTotal(Number(data.pagination.total) || 0);
      } else {
        setThreatsTotalPages(1);
        setThreatsTotal(Array.isArray(data.threats) ? data.threats.length : 0);
      }
    } catch (loadError) {
      setThreatsError(loadError instanceof Error ? loadError.message : "Unable to load exfiltration threats.");
    } finally {
      setThreatsLoading(false);
    }
  }, [isStaffOrAdmin, threatsPage, token]);

  useEffect(() => {
    if (!urlResolved || !isStaffOrAdmin) return;
    const timer = window.setTimeout(() => void fetchThreats(threatsPage), 0);
    return () => window.clearTimeout(timer);
  }, [fetchThreats, isStaffOrAdmin, threatsPage, urlResolved]);

  const handleSimulateAttack = async () => {
    setSimulating(true);
    setThreatsError("");
    try {
      const activeToken = token || localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken");
      const response = await fetch("/api/exfiltration/simulate-attack", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
        },
        body: JSON.stringify({ burstCount: 30, targetUserId: activeUserId || undefined }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || data.message || "Simulation failed.");
      }
      await Promise.all([fetchThreats(1), fetchAlerts()]);
      setThreatsPage(1);
    } catch (simError) {
      setThreatsError(simError instanceof Error ? simError.message : "Simulation failed.");
    } finally {
      setSimulating(false);
    }
  };

  const handleReactivateClient = async (
    threatId: string,
    clientAppId: string,
    clientName?: string,
  ) => {
    if (reactivatingRef.current) return;
    reactivatingRef.current = true;
    setReactivatingThreatId(threatId);
    setThreatsError("");
    setThreatsNotice(null);
    try {
      const activeToken = token || localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken");
      const response = await fetch(`/api/exfiltration/clients/${encodeURIComponent(clientAppId)}/reactivate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
        },
        body: JSON.stringify({ notes: "Reactivated from Security Alerts console" }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 504 || data.timedOut) {
        setThreatsNotice({
          color: "yellow",
          message:
            data.error ||
            "Reactivation request timed out. The backend may have already completed reactivation — check the refreshed status before retrying.",
        });
        await fetchThreats(threatsPage).catch(() => undefined);
        return;
      }
      if (!response.ok) {
        throw new Error(data.error || data.message || "Unable to reactivate client.");
      }
      const resolvedCount =
        typeof data.resolvedIncidents === "number" ? data.resolvedIncidents : null;
      const appLabel = clientName || "Client application";
      setThreatsNotice({
        color: "green",
        message:
          resolvedCount !== null
            ? `${appLabel} reactivated. Resolved ${resolvedCount} active incident${resolvedCount === 1 ? "" : "s"} for this app.`
            : `${appLabel} reactivated and all active incidents for this app were marked resolved.`,
      });
      await fetchThreats(threatsPage);
    } catch (reactivateError) {
      setThreatsError(reactivateError instanceof Error ? reactivateError.message : "Unable to reactivate client.");
    } finally {
      reactivatingRef.current = false;
      setReactivatingThreatId("");
    }
  };

  const markAsRead = async (id: string) => {
    setActionLoading(id);
    try {
      const activeToken = token || localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken");
      if (!activeToken) {
        throw new Error("Please sign in to update alerts.");
      }
      const response = await fetch(`/api/alerts/${encodeURIComponent(id)}/read`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (response.status === 401) {
        logout();
        router.replace("/login");
        return;
      }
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

      {isStaffOrAdmin && (
      <Paper p="md">
        <Group justify="space-between" mb="md" align="center">
          <Stack gap={2}>
            <Title order={3} size={18}>Exfiltration threats (Mod 13)</Title>
            <Text size="xs" c="dimmed">
              Sliding-window burst & harvesting detections from Module 14 data access logs.
            </Text>
          </Stack>
          <Group gap="xs">
            <Button variant="default" size="xs" onClick={() => void fetchThreats(threatsPage)}>
              Refresh
            </Button>
            <Button
              color="red"
              variant="light"
              size="xs"
              loading={simulating}
              onClick={handleSimulateAttack}
            >
              Simulate burst
            </Button>
          </Group>
        </Group>

        {threatsError && <Alert color="red" icon={<IconAlertCircle size={16} />} mb="md">{threatsError}</Alert>}
        {threatsNotice && (
          <Alert
            color={threatsNotice.color}
            icon={threatsNotice.color === "green" ? <IconCheck size={16} /> : <IconAlertTriangle size={16} />}
            mb="md"
          >
            {threatsNotice.message}
          </Alert>
        )}
        {threatsLoading ? (
          <Text c="dimmed" ta="center" py="xl">Loading exfiltration threats…</Text>
        ) : threats.length ? (
          <>
            <Table.ScrollContainer minWidth={720}>
              <Table horizontalSpacing="md" verticalSpacing="sm">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Client app</Table.Th>
                    <Table.Th>Rule</Table.Th>
                    <Table.Th>Traffic</Table.Th>
                    <Table.Th>Severity</Table.Th>
                    <Table.Th>Status</Table.Th>
                    <Table.Th>Defense</Table.Th>
                    <Table.Th>Time</Table.Th>
                    <Table.Th>Action</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {threats.map((threat) => (
                    <Table.Tr key={threat.id}>
                      <Table.Td>
                        <Text size="sm" fw={600}>
                          {threat.clientApplication?.name || threat.clientAppId || "Unknown"}
                        </Text>
                      </Table.Td>
                      <Table.Td ff="monospace" fz="xs">{threat.ruleTriggered}</Table.Td>
                      <Table.Td>
                        {threat.requestCount} / {threat.threshold} ({threat.windowSeconds}s)
                      </Table.Td>
                      <Table.Td>
                        <StatusLabel
                          icon={threat.severity === "CRITICAL" || threat.severity === "HIGH" ? LuTriangleAlert : LuCircleAlert}
                          label={threat.severity}
                          color={threat.severity === "CRITICAL" ? "red.7" : threat.severity === "HIGH" ? "orange.7" : "yellow.8"}
                          tooltip={`Threat severity: ${threat.severity}`}
                        />
                      </Table.Td>
                      <Table.Td>
                        <StatusLabel
                          icon={threat.status === "blocked" ? LuBan : threat.status === "resolved" ? LuCircleCheck : LuClock}
                          label={threat.status}
                          color={threat.status === "blocked" ? "red.7" : threat.status === "resolved" ? "success.7" : "yellow.8"}
                          tooltip={
                            threat.status === "blocked"
                              ? "Client suspended by exfiltration defense"
                              : threat.status === "resolved"
                                ? "Incident resolved"
                                : "Incident active"
                          }
                        />
                      </Table.Td>
                      <Table.Td>{threat.actionTaken}</Table.Td>
                      <Table.Td>
                        {new Date(threat.createdAt).toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </Table.Td>
                      <Table.Td>
                        {threat.status === "blocked" && threat.clientAppId ? (
                          <Button
                            size="xs"
                            variant="default"
                            loading={reactivatingThreatId === threat.id}
                            disabled={Boolean(reactivatingThreatId) && reactivatingThreatId !== threat.id}
                            onClick={() =>
                              void handleReactivateClient(
                                threat.id,
                                threat.clientAppId!,
                                threat.clientApplication?.name,
                              )
                            }
                          >
                            Reactivate
                          </Button>
                        ) : (
                          <Text size="xs" c="dimmed">—</Text>
                        )}
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
            <Group justify="space-between" pt="md" align="center">
              <Text size="xs" c="dimmed">
                Showing {threats.length} of {threatsTotal} incidents
              </Text>
              <Pagination
                total={threatsTotalPages}
                value={threatsPage}
                onChange={setThreatsPage}
                size="sm"
              />
            </Group>
          </>
        ) : (
          <Stack align="center" py="xl" gap="xs">
            <IconShieldCheck size={30} color="var(--mantine-color-success-7)" />
            <Text fw={600}>No exfiltration threats detected</Text>
            <Text size="sm" c="dimmed">
              All client applications are operating within configured rate thresholds.
            </Text>
          </Stack>
        )}
      </Paper>
      )}
    </AppShellLayout>
  );
}
