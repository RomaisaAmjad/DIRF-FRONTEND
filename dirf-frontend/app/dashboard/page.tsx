"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Divider,
  Group,
  Pagination,
  Paper,
  Progress,
  SimpleGrid,
  Stack,
  Tabs,
  Switch,
  Table,
  Text,
  Title,
} from "@mantine/core";
import {
  IconAlertCircle,
  IconCheck,
  IconClock,
  IconShieldCheck,
  IconPencil,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useAppStore, type ConsentRecordInfo } from "../store/useAppStore";
import { isLocalConsentFallbackSource } from "../lib/fallbacks";
import AppShellLayout from "../components/AppShellLayout";
import FallbackNotice from "../components/FallbackNotice";
import PermissionDrawer from "../components/PermissionDrawer";
import RoyaltyLedgerCard from "../components/RoyaltyLedgerCard";
import { buildScopedPaginatedUrl } from "../lib/pagination";

const LEDGER_PAGE_SIZE = 10;

type AuditEntry = {
  id: string | number;
  action: string;
  actorType?: string;
  hash?: string;
  hashValid?: boolean;
  createdAt: string;
};

type MutationEntry = {
  id: string | number;
  tableName?: string;
  recordId?: string;
  operation?: string;
  actorType?: string;
  actorId?: string;
  oldData?: Record<string, unknown> | null;
  newData?: Record<string, unknown> | null;
  createdAt?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAuditEntry(value: unknown): value is AuditEntry {
  if (!isRecord(value)) return false;
  return (
    (typeof value.id === "string" || typeof value.id === "number") &&
    typeof value.action === "string" &&
    typeof value.createdAt === "string"
  );
}

function consentRecordFrom(
  value: unknown,
  subjectId: string,
  source: "backend" | "local" | null,
): ConsentRecordInfo | null {
  if (!isRecord(value)) return null;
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
    source: source ?? (value.source === "local" ? "local" : "backend"),
  };
}

function mutationSummary(entry: MutationEntry) {
  const before = entry.oldData || {};
  const after = entry.newData || {};
  const fields = [
    ["status", "Status"],
    ["allowVoiceVerification", "Voice"],
    ["allowAiTraining", "AI"],
    ["allowCommercialUse", "Commercial"],
  ] as const;
  const changes = fields.flatMap(([key, label]) => {
    if (!(key in before) && !(key in after)) return [];
    const format = (value: unknown) =>
      typeof value === "boolean" ? (value ? "ON" : "OFF") : String(value ?? "—");
    const oldValue = before[key];
    const newValue = after[key];
    if (key in before && key in after && oldValue !== newValue) {
      return [`${label}: ${format(oldValue)} → ${format(newValue)}`];
    }
    return [`${label}: ${format(key in after ? newValue : oldValue)}`];
  });

  if (changes.length) return changes.join(" · ");
  const snapshot = entry.newData ?? entry.oldData;
  return snapshot ? JSON.stringify(snapshot).slice(0, 180) : "No snapshot details";
}

function MetricCard({
  label,
  value,
  description,
  color = "dark.8",
}: {
  label: string;
  value: string | number;
  description: React.ReactNode;
  color?: string;
}) {
  return (
    <Paper p="md" mih={120}>
      <Text size="xs" fw={600} c="dimmed" mb="xs">{label}</Text>
      <Title order={2} c={color}>{value}</Title>
      <Box mt={4} c="dimmed" fz="sm">{description}</Box>
    </Paper>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const permissions = useAppStore((state) => state.permissions);
  const consentRecord = useAppStore((state) => state.consentRecord);
  const subjectId = useAppStore((state) => state.subjectId);
  const token = useAppStore((state) => state.token);
  const setPermissions = useAppStore((state) => state.setPermissions);
  const setConsentRecord = useAppStore((state) => state.setConsentRecord);
  const setSubjectId = useAppStore((state) => state.setSubjectId);
  const logout = useAppStore((state) => state.logout);
  const [userIdFromUrl, setUserIdFromUrl] = useState("");
  const [statsLoading, setStatsLoading] = useState(true);
  const [overviewError, setOverviewError] = useState("");
  const [alertCount, setAlertCount] = useState(0);
  const [auditCount24h, setAuditCount24h] = useState(0);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [auditPage, setAuditPage] = useState(1);
  const [auditTotalPages, setAuditTotalPages] = useState(1);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditSource, setAuditSource] = useState<"backend" | "local" | null>(null);
  const [mutationLogs, setMutationLogs] = useState<MutationEntry[]>([]);
  const [mutationPage, setMutationPage] = useState(1);
  const [mutationTotalPages, setMutationTotalPages] = useState(1);
  const [mutationTotal, setMutationTotal] = useState(0);
  const [mutationSource, setMutationSource] = useState<"backend" | "local" | null>(null);
  const [mutationLoading, setMutationLoading] = useState(false);
  const [mutationError, setMutationError] = useState("");
  const [ledgerView, setLedgerView] = useState<"chain" | "mutations">("chain");
  const [chainValid, setChainValid] = useState<boolean | null>(null);
  const [chainVerificationLoading, setChainVerificationLoading] = useState(false);
  const [consentLoaded, setConsentLoaded] = useState(false);
  const [consentSource, setConsentSource] = useState<"backend" | "local" | null>(
    consentRecord?.source ?? null,
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      setUserIdFromUrl(params.get("userId") || params.get("subjectId") || "");
      const activeToken =
        token || localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken");
      if (!activeToken) {
        setConsentLoaded(true);
        return;
      }

      void fetch("/api/consent", {
        headers: { Authorization: `Bearer ${activeToken}` },
        signal: controller.signal,
        cache: "no-store",
      })
        .then(async (response) => {
          if (response.status === 401) {
            logout();
            router.replace("/login");
            return;
          }
          if (response.status === 404) {
            setConsentRecord(null);
            setPermissions({
              voiceVerification: false,
              aiTraining: false,
              commercialUse: false,
            });
            return;
          }
          if (!response.ok) {
            throw new Error(`Consent service returned ${response.status}.`);
          }
          const data: unknown = await response.json();
          if (!isRecord(data)) throw new Error("Consent service returned an invalid response.");
          const responseSource =
            isLocalConsentFallbackSource(data.source)
              ? "local"
              : data.source === "backend"
                ? "backend"
                : null;
          setConsentSource(responseSource);
          if (typeof data.subjectId === "string") setSubjectId(data.subjectId);

          const recordSubjectId =
            typeof data.subjectId === "string" ? data.subjectId : subjectId;
          if (data.record === null) {
            setConsentRecord(null);
          } else if (data.record !== undefined) {
            const record = consentRecordFrom(data.record, recordSubjectId, responseSource);
            if (record) setConsentRecord(record);
          }

          const latestPermissions = isRecord(data.latestPermissions) ? data.latestPermissions : {};
          const nextPermissions = {
            voiceVerification: latestPermissions.voice === true,
            aiTraining: latestPermissions.ai === true,
            commercialUse: latestPermissions.comm === true,
          };
          const currentPermissions = useAppStore.getState().permissions;
          if (
            currentPermissions.voiceVerification !== nextPermissions.voiceVerification ||
            currentPermissions.aiTraining !== nextPermissions.aiTraining ||
            currentPermissions.commercialUse !== nextPermissions.commercialUse
          ) {
            setPermissions(nextPermissions);
          }
          const currentConsentRecord = useAppStore.getState().consentRecord;
          if (
            currentConsentRecord &&
            (currentConsentRecord.status !== (latestPermissions.status || "granted") ||
              currentConsentRecord.allowVoiceVerification !== nextPermissions.voiceVerification ||
              currentConsentRecord.allowAiTraining !== nextPermissions.aiTraining ||
              currentConsentRecord.allowCommercialUse !== nextPermissions.commercialUse)
          ) {
            setConsentRecord({
              ...currentConsentRecord,
              status: typeof latestPermissions.status === "string" ? latestPermissions.status : "granted",
              allowVoiceVerification: nextPermissions.voiceVerification,
              allowAiTraining: nextPermissions.aiTraining,
              allowCommercialUse: nextPermissions.commercialUse,
            });
          }
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError") return;
          console.error("Failed to sync server permissions.");
        })
        .finally(() => {
          setConsentLoaded(true);
        });
    }, 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [logout, router, setConsentRecord, setPermissions, setSubjectId, subjectId, token]);

  const activeConsentId = consentRecord?.id || null;

  const loadMutationLogs = useCallback(async (pageToLoad = mutationPage) => {
    if (!consentLoaded) return;
    if (!activeConsentId) {
      setMutationLogs([]);
      setMutationTotal(0);
      setMutationTotalPages(1);
      setMutationSource(null);
      setMutationError("");
      setMutationLoading(false);
      return;
    }
    setMutationLoading(true);
    setMutationError("");
    try {
      const activeToken =
        token || localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken");
      const headers = activeToken ? { Authorization: `Bearer ${activeToken}` } : undefined;
      const url = buildScopedPaginatedUrl("/api/audit-log/data-access", {
        consentId: activeConsentId,
        page: pageToLoad,
        limit: LEDGER_PAGE_SIZE,
      });
      const response = await fetch(url, { headers, cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || "Failed to load forensic mutations.");
      setMutationLogs(Array.isArray(data.logs) ? data.logs : []);
      if (isRecord(data.pagination)) {
        setMutationTotalPages(Math.max(1, Number(data.pagination.totalPages) || 1));
        setMutationTotal(Number(data.pagination.total) || 0);
      } else {
        setMutationTotalPages(1);
        setMutationTotal(Array.isArray(data.logs) ? data.logs.length : 0);
      }
      setMutationSource(data.source === "backend" || data.source === "local" ? data.source : null);
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : "Unable to load forensic mutations.");
    } finally {
      setMutationLoading(false);
    }
  }, [activeConsentId, consentLoaded, mutationPage, token]);

  const activeUserId = useMemo(
    () => userIdFromUrl || subjectId || consentRecord?.subjectId || "",
    [userIdFromUrl, subjectId, consentRecord?.subjectId],
  );
  const activePermissions = Object.values(permissions).filter(Boolean).length;
  const isProtected = activePermissions > 0 && consentRecord?.status !== "revoked";
  const expiryDate = consentRecord?.expiresAt
    ? new Date(consentRecord.expiresAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "Nov 28, 2027";

  const loadOverview = useCallback(async () => {
    if (!consentLoaded) return;
    setStatsLoading(true);
    setOverviewError("");
    try {
      const activeToken =
        token || localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken");
      const headers = activeToken ? { Authorization: `Bearer ${activeToken}` } : undefined;
      const [alertsResponse, auditResponse] = await Promise.all([
        activeUserId
          ? fetch(`/api/alerts/stats?userId=${encodeURIComponent(activeUserId)}`, {
              headers,
              cache: "no-store",
            })
          : Promise.resolve(null),
        activeConsentId
          ? fetch(
              buildScopedPaginatedUrl("/api/audit-log", {
                consentId: activeConsentId,
                page: auditPage,
                limit: LEDGER_PAGE_SIZE,
              }),
              { headers, cache: "no-store" },
            )
          : Promise.resolve(null),
      ]);
      const failures: string[] = [];
      if (alertsResponse) {
        if (alertsResponse.ok) {
          const data: unknown = await alertsResponse.json();
          if (isRecord(data) && isRecord(data.data)) {
            setAlertCount(Number(data.data.unread) || 0);
          }
        } else {
          failures.push(`Alerts service returned ${alertsResponse.status}.`);
        }
      } else {
        setAlertCount(0);
      }
      if (!auditResponse) {
        setAuditLogs([]);
        setAuditCount24h(0);
        setAuditTotalPages(1);
        setAuditTotal(0);
        setAuditSource(null);
        setChainValid(null);
      } else if (auditResponse.ok) {
        const data: unknown = await auditResponse.json();
        if (isRecord(data)) {
          if (Array.isArray(data.logs)) {
            const logs = data.logs.filter(isAuditEntry);
            setAuditLogs(logs);
            const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
            setAuditCount24h(
              logs.filter((entry) => new Date(entry.createdAt).getTime() >= dayAgo).length,
            );
          }
          if (isRecord(data.pagination)) {
            setAuditTotalPages(Math.max(1, Number(data.pagination.totalPages) || 1));
            setAuditTotal(Number(data.pagination.total) || 0);
          } else {
            setAuditTotalPages(1);
            setAuditTotal(Array.isArray(data.logs) ? data.logs.length : 0);
          }
          setAuditSource(data.source === "backend" || data.source === "local" ? data.source : null);
          setChainValid(typeof data.chainValid === "boolean" ? data.chainValid : null);
        }
      } else {
        failures.push(`Audit service returned ${auditResponse.status}.`);
      }
      if (failures.length) setOverviewError(failures.join(" "));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to load overview data.";
      setOverviewError(message);
      console.error("Failed to load overview data.");
    } finally {
      setStatsLoading(false);
    }
  }, [activeConsentId, activeUserId, auditPage, consentLoaded, token]);

  const verifyChain = useCallback(async () => {
    setChainVerificationLoading(true);
    setOverviewError("");
    try {
      const activeToken =
        token || localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken");
      const headers = activeToken ? { Authorization: `Bearer ${activeToken}` } : undefined;
      const url = buildScopedPaginatedUrl("/api/audit-log/verify", {
        consentId: activeConsentId,
        page: auditPage,
        limit: LEDGER_PAGE_SIZE,
      });
      const response = await fetch(url, { headers, cache: "no-store" });
      const data: unknown = await response.json();
      if (!response.ok || !isRecord(data) || !("chainValid" in data)) {
        throw new Error("Unable to verify the audit chain.");
      }
      setChainValid(typeof data.chainValid === "boolean" ? data.chainValid : null);
      setAuditSource(data.source === "backend" || data.source === "local" ? data.source : null);
      if (typeof data.error === "string") setOverviewError(data.error);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to verify the audit chain.";
      setChainValid(null);
      setOverviewError(message);
    } finally {
      setChainVerificationLoading(false);
    }
  }, [activeConsentId, auditPage, token]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadOverview(), 0);
    return () => window.clearTimeout(timer);
  }, [loadOverview]);

  useEffect(() => {
    const handleConsentUpdated = () => {
      void loadOverview();
      if (ledgerView === "mutations") {
        void loadMutationLogs(mutationPage);
      }
    };
    window.addEventListener("aegis:consent-updated", handleConsentUpdated);
    return () => window.removeEventListener("aegis:consent-updated", handleConsentUpdated);
  }, [ledgerView, loadMutationLogs, loadOverview, mutationPage]);

  useEffect(() => {
    if (ledgerView === "mutations") {
      const timer = window.setTimeout(() => void loadMutationLogs(mutationPage), 0);
      return () => window.clearTimeout(timer);
    }
  }, [ledgerView, loadMutationLogs, mutationPage]);

  const ledgerSource = ledgerView === "mutations" ? mutationSource : auditSource;
  const ledgerSourceText = ledgerSource === "local"
    ? ""
    : ledgerSource === "backend"
      ? "Showing backend records."
      : "";

  return (
    <AppShellLayout>
      <Stack gap={4}>
        <Title order={1} size={26}>Overview</Title>
        <Text c="dimmed">Your identity protection at a glance.</Text>
      </Stack>

      {overviewError && (
        <Alert color="red" title="Some data could not be loaded or verified">
          {overviewError}
        </Alert>
      )}
      <FallbackNotice kind="consent" source={consentSource} />

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm">
        <Paper p="md" mih={238}>
          <Group justify="space-between" align="flex-start">
            <Stack gap="xs">
              <Text size="xs" fw={600} c="dimmed">Identity protection</Text>
              <Group gap={8}>
                <IconShieldCheck size={18} color="var(--mantine-color-success-7)" />
                <Title order={3} c={isProtected ? "success.7" : "dimmed"}>
                  {isProtected ? "Protected" : "Not protected"}
                </Title>
              </Group>
              <Text size="sm" c="dimmed">
                {consentRecord?.status === "revoked"
                  ? "Your consent has been revoked."
                  : `Consent is valid until ${expiryDate}.`}
              </Text>
            </Stack>
          </Group>
          <Stack gap={6} mt="lg">
            <Progress value={isProtected ? 35 : 0} color="brand" size="xs" />
            <Group justify="space-between">
              <Text size="xs" c="dimmed">Granted {consentRecord?.grantedAt ? new Date(consentRecord.grantedAt).toLocaleDateString() : "Nov 28, 2026"}</Text>
              <Text size="xs" c="dimmed">{isProtected ? "364 days left" : "No active consent"}</Text>
            </Group>
          </Stack>
        </Paper>

        <Paper p="md" mih={238}>
          <Text size="xs" fw={600} c="dimmed" mb="xs">Permissions</Text>
          <Stack gap={0}>
            {([
              ["voiceVerification", "Voice verification", "Verify your voice"],
              ["aiTraining", "AI training", "Train approved models"],
              ["commercialUse", "Commercial use", "Paid use and royalties"],
            ] as const).map(([key, title, description], index) => (
              <Stack key={key} gap="sm">
                {index > 0 && <Divider />}
                <Group justify="space-between" py="sm">
                  <Stack gap={2}>
                    <Text size="sm" fw={600}>{title}</Text>
                    <Text size="xs" c="dimmed">{description}</Text>
                  </Stack>
                  <Switch
                    checked={permissions[key]}
                    readOnly
                    aria-label={`${title} permission`}
                    color="brand"
                    withThumbIndicator={false}
                  />
                </Group>
              </Stack>
            ))}
          </Stack>
        </Paper>
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="sm">
        <MetricCard
          label="Security alerts"
          value={statsLoading ? "—" : alertCount}
          description={alertCount ? "Review alerts that need attention." : "No unauthorized attempts."}
          color={alertCount ? "red.7" : "dark.8"}
        />
        <MetricCard
          label="Audit events, 24h"
          value={statsLoading ? "—" : auditCount24h}
          description={
            <Group
              gap={6}
              c={
                auditSource === "local"
                  ? "yellow.8"
                  : chainValid === false
                    ? "red.7"
                    : chainValid === true
                      ? "success.7"
                      : "dimmed"
              }
            >
              {auditSource === "local" || chainValid === null
                ? <IconClock size={14} />
                : chainValid
                  ? <IconCheck size={14} />
                  : <IconAlertCircle size={14} />}
              <Text size="sm" c="inherit">
                {auditSource === "local"
                  ? "Local-only check — not real evidence"
                  : chainValid === true
                    ? "Hash chain intact"
                    : chainValid === false
                      ? "Chain integrity issue"
                      : "Not verified"}
              </Text>
            </Group>
          }
        />
        <RoyaltyLedgerCard />
      </SimpleGrid>

      <FallbackNotice kind="audit" source={ledgerSource} />
      <Paper p={0}>
        <Tabs
          value={ledgerView}
          onChange={(value) => {
            if (value !== "chain" && value !== "mutations") return;
            setLedgerView(value);
            if (value === "mutations") void loadMutationLogs();
          }}
        >
          <Group justify="space-between" p="md" align="center">
            <Stack gap={2}>
              <Title order={3} size={18}>
                {ledgerSource === "local" ? "Process-local audit preview" : "Tamper-proof audit ledger"}
              </Title>
              <Text size="xs" c="dimmed">
                Review the hash chain or inspect recorded data mutations.
              </Text>
              <Text size="xs" c={ledgerSource === "local" ? "yellow.8" : "dimmed"}>
                {ledgerSourceText}
              </Text>
            </Stack>
            <Group gap="md">
              <Tabs.List>
                <Tabs.Tab value="chain">
                  {auditSource === "local" ? "Local chain preview" : "Audit Hash-Chain (Mod 3)"}
                </Tabs.Tab>
                <Tabs.Tab value="mutations">
                  {mutationSource === "local" ? "Local mutation preview" : "Forensic Mutations (Mod 14)"}
                </Tabs.Tab>
              </Tabs.List>
              {ledgerView === "chain" && (
                <Button variant="default" size="sm" onClick={verifyChain} loading={chainVerificationLoading}>
                  Verify chain
                </Button>
              )}
            </Group>
          </Group>

          <Tabs.Panel value="chain">
            {auditLogs.length ? (
              <>
                <Table.ScrollContainer minWidth={650}>
                  <Table horizontalSpacing="md" verticalSpacing="sm">
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>Receipt</Table.Th>
                        <Table.Th>Event</Table.Th>
                        <Table.Th>Actor</Table.Th>
                        <Table.Th>Seal</Table.Th>
                        <Table.Th>Time</Table.Th>
                        <Table.Th>Integrity</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {auditLogs.map((entry) => {
                        const entryValid = ledgerSource === "local"
                          ? null
                          : typeof entry.hashValid === "boolean"
                            ? entry.hashValid
                            : chainValid;
                        return (
                          <Table.Tr key={entry.id}>
                            <Table.Td>#{entry.id}</Table.Td>
                            <Table.Td>{entry.action}</Table.Td>
                            <Table.Td>{entry.actorType || "identity_subject"}</Table.Td>
                            <Table.Td ff="monospace" fz="xs">{entry.hash ? `${entry.hash.slice(0, 10)}…${entry.hash.slice(-6)}` : "—"}</Table.Td>
                            <Table.Td>{new Date(entry.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</Table.Td>
                            <Table.Td>
                              <Group
                                gap={5}
                                c={
                                  ledgerSource === "local"
                                    ? "yellow.8"
                                    : entryValid === false
                                      ? "red.7"
                                      : entryValid === true
                                        ? "success.7"
                                        : "dimmed"
                                }
                                wrap="nowrap"
                              >
                                {ledgerSource === "local"
                                  ? <IconClock size={15} />
                                  : entryValid === false
                                    ? <IconAlertCircle size={15} />
                                    : entryValid === true
                                      ? <IconCheck size={15} />
                                      : <IconClock size={15} />}
                                <Text size="xs" fw={600}>
                                  {ledgerSource === "local"
                                    ? "Local only"
                                    : entryValid === false
                                      ? "Broken"
                                      : entryValid === true
                                        ? "Chained"
                                        : "Unverified"}
                                </Text>
                              </Group>
                            </Table.Td>
                          </Table.Tr>
                        );
                      })}
                    </Table.Tbody>
                  </Table>
                </Table.ScrollContainer>
                <Group justify="space-between" p="md" align="center">
                  <Text size="xs" c="dimmed">
                    Showing {auditLogs.length} of {auditTotal} entries
                  </Text>
                  <Pagination
                    total={auditTotalPages}
                    value={auditPage}
                    onChange={setAuditPage}
                    size="sm"
                  />
                </Group>
              </>
            ) : (
              <Stack align="center" p="xl">
                <IconClock size={22} color="var(--mantine-color-dimmed)" />
                <Text size="sm" c="dimmed">No consent receipts have been recorded yet.</Text>
                <Button component={Link} href="/consent" size="xs" variant="light">Grant consent</Button>
              </Stack>
            )}
          </Tabs.Panel>

          <Tabs.Panel value="mutations">
            {mutationError && <Alert color="red" m="md">{mutationError}</Alert>}
            {mutationLoading ? (
              <Text c="dimmed" ta="center" py="xl">Loading forensic mutations…</Text>
            ) : mutationLogs.length ? (
              <>
                <Table.ScrollContainer minWidth={760}>
                  <Table horizontalSpacing="md" verticalSpacing="sm">
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>Timestamp</Table.Th>
                        <Table.Th>Target table</Table.Th>
                        <Table.Th>Operation</Table.Th>
                        <Table.Th>Actor</Table.Th>
                        <Table.Th>Snapshot diff</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {mutationLogs.map((entry) => {
                        const operation = entry.operation?.toUpperCase();
                        const OperationIcon = operation === "DELETE"
                          ? IconTrash
                          : operation === "UPDATE"
                            ? IconPencil
                            : IconPlus;
                        const operationColor = operation === "DELETE"
                          ? "red.7"
                          : operation === "UPDATE"
                            ? "brand.7"
                            : "success.7";
                        return (
                          <Table.Tr key={entry.id}>
                            <Table.Td>
                              {entry.createdAt
                                ? new Date(entry.createdAt).toLocaleString()
                                : "—"}
                            </Table.Td>
                            <Table.Td>{entry.tableName || "—"}</Table.Td>
                            <Table.Td>
                              <Group gap={6} c={operationColor} wrap="nowrap">
                                <OperationIcon size={15} />
                                <Text size="sm" fw={600} c="inherit">{operation || "UNKNOWN"}</Text>
                              </Group>
                            </Table.Td>
                            <Table.Td>{entry.actorType || entry.actorId || "system"}</Table.Td>
                            <Table.Td>{mutationSummary(entry)}</Table.Td>
                          </Table.Tr>
                        );
                      })}
                    </Table.Tbody>
                  </Table>
                </Table.ScrollContainer>
                <Group justify="space-between" p="md" align="center">
                  <Text size="xs" c="dimmed">
                    Showing {mutationLogs.length} of {mutationTotal} mutations
                  </Text>
                  <Pagination
                    total={mutationTotalPages}
                    value={mutationPage}
                    onChange={setMutationPage}
                    size="sm"
                  />
                </Group>
              </>
            ) : (
              <Stack align="center" p="xl">
                <IconClock size={22} color="var(--mantine-color-dimmed)" />
                <Text size="sm" c="dimmed">
                  {mutationError ? "Forensic mutations could not be loaded." : "No forensic mutations have been recorded yet."}
                </Text>
                {mutationError && (
                  <Button variant="default" size="xs" onClick={() => void loadMutationLogs(mutationPage)}>
                    Try again
                  </Button>
                )}
              </Stack>
            )}
          </Tabs.Panel>
        </Tabs>
      </Paper>
    </AppShellLayout>
  );
}
