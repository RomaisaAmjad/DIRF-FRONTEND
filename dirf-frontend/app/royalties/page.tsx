"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Group,
  Modal,
  Pagination,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { LuCircleCheck, LuCircleX, LuClock } from "react-icons/lu";
import { useAppStore } from "../store/useAppStore";
import AppShellLayout from "../components/AppShellLayout";
import { StatusLabel } from "../components/StatusLabel";

const PAGE_SIZE = 10;
const UUID_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/;
type UserRole = "identity_subject" | "staff" | "admin";
type StatusFilter = "all" | "pending" | "paid" | "rejected";

type RoyaltyRecord = {
  id: string;
  subjectId?: string;
  clientAppId?: string;
  clientAppName?: string;
  amount: string;
  currency: string;
  status: "pending" | "paid" | "rejected" | string;
  usageType?: string;
  rateFormula?: string;
  auditLogId?: string | null;
  settledAt?: string | null;
  settledBy?: string | null;
  createdAt: string;
};

type CurrencySummary = {
  pending: { count: number; amount: string };
  paid: { count: number; amount: string };
  rejected: { count: number; amount: string };
  totalAccrued: string;
};

type LedgerResponse = {
  royalties: RoyaltyRecord[];
  pagination: { total: number; totalPages: number; page: number };
};

type ApiRequestError = Error & { status: number };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isRoyaltyRecord(value: unknown): value is RoyaltyRecord {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.amount === "string" &&
    typeof value.currency === "string" &&
    typeof value.status === "string" &&
    typeof value.createdAt === "string"
  );
}

function readLedger(value: unknown): LedgerResponse | null {
  if (!isRecord(value) || !Array.isArray(value.royalties) || !isRecord(value.pagination)) return null;
  if (
    !value.royalties.every(isRoyaltyRecord) ||
    typeof value.pagination.total !== "number" ||
    typeof value.pagination.totalPages !== "number" ||
    typeof value.pagination.page !== "number"
  ) {
    return null;
  }
  return {
    royalties: value.royalties,
    pagination: {
      total: value.pagination.total,
      totalPages: value.pagination.totalPages,
      page: value.pagination.page,
    },
  };
}

function readCurrencyStats(value: unknown): Record<string, CurrencySummary> | null {
  if (!isRecord(value) || !isRecord(value.currencies)) return null;
  const currencies: Record<string, CurrencySummary> = {};
  for (const [currency, summary] of Object.entries(value.currencies)) {
    if (!isRecord(summary)) return null;
    const pending = summary.pending;
    const paid = summary.paid;
    const rejected = summary.rejected;
    if (
      !isRecord(pending) ||
      !isRecord(paid) ||
      !isRecord(rejected) ||
      typeof pending.count !== "number" ||
      typeof pending.amount !== "string" ||
      typeof paid.count !== "number" ||
      typeof paid.amount !== "string" ||
      typeof rejected.count !== "number" ||
      typeof rejected.amount !== "string" ||
      typeof summary.totalAccrued !== "string"
    ) {
      return null;
    }
    currencies[currency] = {
      pending: { count: pending.count, amount: pending.amount },
      paid: { count: paid.count, amount: paid.amount },
      rejected: { count: rejected.count, amount: rejected.amount },
      totalAccrued: summary.totalAccrued,
    };
  }
  return currencies;
}

function statusLabel(status: string) {
  if (status === "pending") return "Accrued, not paid";
  if (status === "paid") return "Marked settled (not a bank transfer)";
  if (status === "rejected") return "Rejected";
  return status;
}

function statusColor(status: string) {
  if (status === "pending") return "yellow";
  if (status === "paid") return "green";
  if (status === "rejected") return "red";
  return "gray";
}

function formatAmounts(
  currencies: Record<string, CurrencySummary>,
  select: (summary: CurrencySummary) => string,
) {
  const entries = Object.entries(currencies);
  return entries.length
    ? entries.map(([currency, summary]) => `${currency} ${select(summary)}`).join(" · ")
    : "—";
}

function getStoredRole(): UserRole {
  if (typeof window === "undefined") return "identity_subject";
  const value = sessionStorage.getItem("userRole") || localStorage.getItem("userRole");
  return value === "admin" || value === "staff" || value === "identity_subject"
    ? value
    : "identity_subject";
}

async function authenticatedRequest(url: string, init: RequestInit = {}) {
  const stateToken = useAppStore.getState().token;
  const token =
    stateToken ||
    (typeof window !== "undefined"
      ? sessionStorage.getItem("accessToken") || localStorage.getItem("accessToken")
      : null);
  if (!token) {
    const error = new Error("Sign in to access the royalty ledger.") as ApiRequestError;
    error.status = 401;
    throw error;
  }

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const response = await fetch(url, { ...init, headers, cache: "no-store" });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const backendMessage =
      isRecord(payload) && typeof payload.error === "string"
        ? payload.error
        : isRecord(payload) && typeof payload.message === "string"
          ? payload.message
          : "";
    const fallback =
      response.status === 401
        ? "Your sign-in is missing or expired. Sign in again."
        : response.status === 403
          ? "Your account is not permitted to perform this action."
          : response.status === 503
            ? "Royalty service is unavailable or missing pricing configuration."
            : `Royalty service returned ${response.status}.`;
    const error = new Error(backendMessage || fallback) as ApiRequestError;
    error.status = response.status;
    throw error;
  }
  return payload;
}

function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Unable to load royalty data.";
}

export default function RoyaltyLedgerPage() {
  const storeRole = useAppStore((state) => state.userRole);
  const [role, setRole] = useState<UserRole>(storeRole);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [records, setRecords] = useState<RoyaltyRecord[]>([]);
  const [currencies, setCurrencies] = useState<Record<string, CurrencySummary> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [selectedRecord, setSelectedRecord] = useState<RoyaltyRecord | null>(null);
  const [detailError, setDetailError] = useState("");
  const [detailLoading, setDetailLoading] = useState(false);
  const [settlingId, setSettlingId] = useState("");
  const [applicationId, setApplicationId] = useState("");
  const [commercialEnabled, setCommercialEnabled] = useState(false);
  const [savingApplication, setSavingApplication] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setRole(storeRole === "admin" ? "admin" : getStoredRole()),
      0,
    );
    return () => window.clearTimeout(timer);
  }, [storeRole]);

  const loadLedger = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
      if (status !== "all") query.set("status", status);
      const [listPayload, statsPayload] = await Promise.all([
        authenticatedRequest(`/api/royalties?${query.toString()}`),
        authenticatedRequest("/api/royalties/stats"),
      ]);
      const ledger = readLedger(listPayload);
      const stats = readCurrencyStats(statsPayload);
      if (!ledger || !stats) {
        throw new Error("Royalty service returned an invalid response. No empty-ledger fallback was used.");
      }
      setRecords(ledger.royalties);
      setTotalPages(Math.max(1, ledger.pagination.totalPages));
      setCurrencies(stats);
    } catch (requestError: unknown) {
      setRecords([]);
      setCurrencies(null);
      setTotalPages(1);
      setError(errorText(requestError));
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadLedger(), 0);
    return () => window.clearTimeout(timer);
  }, [loadLedger]);

  const usageCount = useMemo(
    () =>
      currencies
        ? Object.values(currencies).reduce(
            (total, summary) =>
              total + summary.pending.count + summary.paid.count + summary.rejected.count,
            0,
          )
        : 0,
    [currencies],
  );

  const openDetail = async (id: string) => {
    setSelectedRecord(null);
    setDetailError("");
    setDetailLoading(true);
    try {
      const data = await authenticatedRequest(`/api/royalties/${encodeURIComponent(id)}`);
      if (!isRoyaltyRecord(data)) throw new Error("Royalty service returned an invalid record.");
      setSelectedRecord(data);
    } catch (requestError: unknown) {
      setDetailError(errorText(requestError));
    } finally {
      setDetailLoading(false);
    }
  };

  const settleRecord = async (record: RoyaltyRecord, nextStatus: "paid" | "rejected") => {
    const confirmation =
      nextStatus === "paid"
        ? `Mark ${record.currency} ${record.amount} as settled in the ledger? This does not confirm a bank transfer.`
        : `Reject this ${record.currency} ${record.amount} royalty record?`;
    if (!window.confirm(confirmation)) return;

    setSettlingId(record.id);
    setError("");
    setActionMessage("");
    try {
      const payload = await authenticatedRequest(
        `/api/royalties/${encodeURIComponent(record.id)}/settle`,
        { method: "PATCH", body: JSON.stringify({ status: nextStatus }) },
      );
      if (isRecord(payload) && isRoyaltyRecord(payload.royalty)) {
        setSelectedRecord(payload.royalty);
      }
      await loadLedger();
      setActionMessage(
        nextStatus === "paid"
          ? "Record marked settled in the ledger; no bank transfer is confirmed."
          : "Royalty record rejected.",
      );
    } catch (requestError: unknown) {
      setError(errorText(requestError));
    } finally {
      setSettlingId("");
    }
  };

  const saveCommercialAccess = async () => {
    if (!UUID_REGEX.test(applicationId)) {
      setError("Enter a valid client application UUID.");
      return;
    }
    setSavingApplication(true);
    setError("");
    setActionMessage("");
    try {
      await authenticatedRequest(
        `/api/client-applications/${encodeURIComponent(applicationId)}/commercial-access`,
        {
          method: "PATCH",
          body: JSON.stringify({ enabled: commercialEnabled }),
        },
      );
      setActionMessage(
        `Commercial access ${commercialEnabled ? "enabled" : "disabled"} for this client application.`,
      );
    } catch (requestError: unknown) {
      setError(errorText(requestError));
    } finally {
      setSavingApplication(false);
    }
  };

  return (
    <AppShellLayout>
      <Stack gap={4}>
        <Title order={1} size={26}>Royalty Ledger</Title>
        <Text c="dimmed">
          View commercial-use records and their ledger status. Amounts are shown in each record’s currency.
        </Text>
      </Stack>

      {error && <Alert color="red" title="Royalty request failed">{error}</Alert>}
      {actionMessage && <Alert color="green">{actionMessage}</Alert>}

      <Group justify="space-between">
        <Title order={2} size="h3">Summary</Title>
        <Button variant="default" onClick={() => void loadLedger()} loading={loading}>
          Refresh
        </Button>
      </Group>

      {currencies && (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="sm">
          <Paper p="md">
            <Text size="xs" c="dimmed">Total accrued</Text>
            <Text fw={700} mt="xs">{formatAmounts(currencies, (summary) => summary.totalAccrued)}</Text>
          </Paper>
          <Paper p="md">
            <Text size="xs" c="dimmed">Pending — accrued, not paid</Text>
            <Text fw={700} mt="xs">{formatAmounts(currencies, (summary) => summary.pending.amount)}</Text>
          </Paper>
          <Paper p="md">
            <Text size="xs" c="dimmed">Paid — marked settled (not a bank transfer)</Text>
            <Text fw={700} mt="xs">{formatAmounts(currencies, (summary) => summary.paid.amount)}</Text>
          </Paper>
          <Paper p="md">
            <Text size="xs" c="dimmed">Commercial royalty record count</Text>
            <Title order={3} mt="xs">{usageCount}</Title>
          </Paper>
        </SimpleGrid>
      )}
      {currencies && (
        <Text size="xs" c="dimmed">
          Counts include ledger records only; commercial uses that do not require a royalty are not included.
        </Text>
      )}

      {role === "admin" && (
        <Paper p="md" withBorder>
          <Stack gap="sm">
            <div>
              <Title order={2} size="h3">Admin: client commercial access</Title>
              <Text size="sm" c="dimmed">
                Enter an existing client application ID. This setting does not override an owner’s active policy.
              </Text>
            </div>
            <Group align="end" wrap="wrap">
              <TextInput
                label="Client application ID"
                placeholder="Existing application UUID"
                value={applicationId}
                onChange={(event) => setApplicationId(event.currentTarget.value)}
                style={{ flex: 1, minWidth: 260 }}
              />
              <Switch
                label="Commercial access enabled"
                checked={commercialEnabled}
                onChange={(event) => setCommercialEnabled(event.currentTarget.checked)}
              />
              <Button
                onClick={() => void saveCommercialAccess()}
                loading={savingApplication}
                disabled={!UUID_REGEX.test(applicationId)}
              >
                Save access
              </Button>
            </Group>
          </Stack>
        </Paper>
      )}

      <Group justify="space-between" align="end">
        <Title order={2} size="h3">Records</Title>
        <Select
          label="Status"
          value={status}
          onChange={(value) => {
            setStatus(
              value === "pending" || value === "paid" || value === "rejected" ? value : "all",
            );
            setPage(1);
          }}
          data={[
            { value: "all", label: "All statuses" },
            { value: "pending", label: "Pending" },
            { value: "paid", label: "Paid" },
            { value: "rejected", label: "Rejected" },
          ]}
          w={180}
        />
      </Group>

      {loading ? (
        <Text c="dimmed">Loading royalty records…</Text>
      ) : !error && records.length === 0 ? (
        <Paper p="lg" withBorder>
          <Text fw={600}>No royalty records found.</Text>
          <Text size="sm" c="dimmed">Eligible commercial usage will appear here after it is recorded.</Text>
        </Paper>
      ) : !error ? (
        <>
          <Table.ScrollContainer minWidth={720}>
            <Table striped highlightOnHover verticalSpacing="sm">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Date</Table.Th>
                  <Table.Th>Application</Table.Th>
                  <Table.Th>Usage type</Table.Th>
                  <Table.Th>Amount</Table.Th>
                  <Table.Th>Status</Table.Th>
                  {role === "admin" && <Table.Th>Admin action</Table.Th>}
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {records.map((record) => (
                  <Table.Tr
                    key={record.id}
                    onClick={() => void openDetail(record.id)}
                    style={{ cursor: "pointer" }}
                  >
                    <Table.Td>{new Date(record.createdAt).toLocaleString()}</Table.Td>
                    <Table.Td>{record.clientAppName || record.clientAppId || "—"}</Table.Td>
                    <Table.Td>{record.usageType || "—"}</Table.Td>
                    <Table.Td>{record.currency} {record.amount}</Table.Td>
                    <Table.Td>
                      <StatusLabel
                        icon={record.status === "paid" ? LuCircleCheck : record.status === "rejected" ? LuCircleX : LuClock}
                        label={statusLabel(record.status)}
                        color={`${statusColor(record.status)}.7`}
                        tooltip={`Payout status: ${statusLabel(record.status)}`}
                      />
                    </Table.Td>
                    {role === "admin" && (
                      <Table.Td>
                        {record.status === "pending" ? (
                          <Group gap="xs" wrap="nowrap" onClick={(event) => event.stopPropagation()}>
                            <Button
                              size="xs"
                              color="green"
                              loading={settlingId === record.id}
                              onClick={() => void settleRecord(record, "paid")}
                            >
                              Mark paid
                            </Button>
                            <Button
                              size="xs"
                              color="red"
                              variant="light"
                              loading={settlingId === record.id}
                              onClick={() => void settleRecord(record, "rejected")}
                            >
                              Reject
                            </Button>
                          </Group>
                        ) : (
                          <Text size="xs" c="dimmed">Pending records only</Text>
                        )}
                      </Table.Td>
                    )}
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
          <Group justify="space-between">
            <Text size="sm" c="dimmed">Page {page} of {totalPages}</Text>
            <Pagination total={totalPages} value={page} onChange={setPage} />
          </Group>
        </>
      ) : null}

      <Modal
        opened={Boolean(selectedRecord) || detailLoading || Boolean(detailError)}
        onClose={() => {
          setSelectedRecord(null);
          setDetailError("");
        }}
        title="Royalty record details"
        centered
      >
        {detailLoading ? (
          <Text c="dimmed">Loading record details…</Text>
        ) : detailError ? (
          <Alert color="red">{detailError}</Alert>
        ) : selectedRecord ? (
          <Stack gap="sm">
            <Group justify="space-between">
              <Text fw={600}>Status</Text>
              <StatusLabel
                icon={selectedRecord.status === "paid" ? LuCircleCheck : selectedRecord.status === "rejected" ? LuCircleX : LuClock}
                label={statusLabel(selectedRecord.status)}
                color={`${statusColor(selectedRecord.status)}.7`}
                tooltip={`Payout status: ${statusLabel(selectedRecord.status)}`}
              />
            </Group>
            <Group justify="space-between">
              <Text fw={600}>Amount</Text>
              <Text>{selectedRecord.currency} {selectedRecord.amount}</Text>
            </Group>
            <Group justify="space-between">
              <Text fw={600}>Rate formula</Text>
              <Text>{selectedRecord.rateFormula || "Not provided"}</Text>
            </Group>
            <Group justify="space-between" align="flex-start">
              <Text fw={600}>Application</Text>
              <Text ta="right">{selectedRecord.clientAppName || selectedRecord.clientAppId || "—"}</Text>
            </Group>
            <Group justify="space-between">
              <Text fw={600}>Usage type</Text>
              <Text>{selectedRecord.usageType || "—"}</Text>
            </Group>
            <Group justify="space-between" align="flex-start">
              <Text fw={600}>Linked audit event</Text>
              <Text ta="right" ff="monospace" size="sm">{selectedRecord.auditLogId || "Not provided"}</Text>
            </Group>
            <Group justify="space-between">
              <Text fw={600}>Created</Text>
              <Text>{new Date(selectedRecord.createdAt).toLocaleString()}</Text>
            </Group>
            {selectedRecord.status === "paid" && (
              <Alert color="green">
                Marked settled in the ledger. This does not confirm a bank transfer.
              </Alert>
            )}
            {role === "admin" && selectedRecord.status === "pending" && (
              <Group>
                <Button
                  color="green"
                  loading={settlingId === selectedRecord.id}
                  onClick={() => void settleRecord(selectedRecord, "paid")}
                >
                  Mark paid
                </Button>
                <Button
                  color="red"
                  variant="light"
                  loading={settlingId === selectedRecord.id}
                  onClick={() => void settleRecord(selectedRecord, "rejected")}
                >
                  Reject
                </Button>
              </Group>
            )}
          </Stack>
        ) : null}
      </Modal>
    </AppShellLayout>
  );
}
