"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Alert,
  Button,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { IconRefresh } from "@tabler/icons-react";
import { useAppStore } from "../store/useAppStore";

type CurrencySummary = {
  pending: { count: number; amount: string };
  paid: { count: number; amount: string };
  rejected: { count: number; amount: string };
  totalAccrued: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readCurrencies(value: unknown): Record<string, CurrencySummary> | null {
  if (!isRecord(value) || !isRecord(value.currencies)) return null;
  const result: Record<string, CurrencySummary> = {};
  for (const [currency, valueForCurrency] of Object.entries(value.currencies)) {
    if (!isRecord(valueForCurrency)) return null;
    const pending = valueForCurrency.pending;
    const paid = valueForCurrency.paid;
    const rejected = valueForCurrency.rejected;
    const totalAccrued = valueForCurrency.totalAccrued;
    if (
      !isRecord(pending) ||
      !isRecord(paid) ||
      !isRecord(rejected) ||
      typeof pending.amount !== "string" ||
      typeof paid.amount !== "string" ||
      typeof rejected.amount !== "string" ||
      typeof pending.count !== "number" ||
      typeof paid.count !== "number" ||
      typeof rejected.count !== "number" ||
      typeof totalAccrued !== "string"
    ) {
      return null;
    }
    result[currency] = {
      pending: { count: pending.count, amount: pending.amount },
      paid: { count: paid.count, amount: paid.amount },
      rejected: { count: rejected.count, amount: rejected.amount },
      totalAccrued,
    };
  }
  return result;
}

function amounts(
  currencies: Record<string, CurrencySummary>,
  select: (summary: CurrencySummary) => string,
) {
  const entries = Object.entries(currencies);
  return entries.length
    ? entries.map(([currency, summary]) => `${currency} ${select(summary)}`).join(" · ")
    : "No records yet";
}

export default function RoyaltyLedgerCard() {
  const token = useAppStore((state) => state.token);
  const [currencies, setCurrencies] = useState<Record<string, CurrencySummary> | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const accessToken =
        token || sessionStorage.getItem("accessToken") || localStorage.getItem("accessToken");
      if (!accessToken) {
        setError("Sign in to view your royalty ledger.");
        setCurrencies(null);
        return;
      }
      const response = await fetch("/api/royalties/stats", {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const backendMessage =
          isRecord(payload) && typeof payload.error === "string" ? payload.error : "";
        const statusMessage =
          response.status === 401
            ? "Sign in again to view your royalty ledger."
            : response.status === 403
              ? "This account is not permitted to view the royalty ledger."
              : response.status === 503
                ? "Royalty service is unavailable or missing pricing configuration."
                : `Royalty service returned ${response.status}.`;
        throw new Error(backendMessage || statusMessage);
      }
      const data = readCurrencies(payload);
      if (!data) throw new Error("Royalty service returned an invalid statistics response.");
      setCurrencies(data);
    } catch (requestError: unknown) {
      setCurrencies(null);
      setError(requestError instanceof Error ? requestError.message : "Unable to load royalty totals.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const usageCount = currencies
    ? Object.values(currencies).reduce(
        (total, summary) =>
          total + summary.pending.count + summary.paid.count + summary.rejected.count,
        0,
      )
    : 0;

  return (
    <Paper p="md" mih={120}>
      <Group justify="space-between" mb="xs">
        <Text size="xs" fw={600} c="dimmed">Royalty Ledger</Text>
        <Button
          size="xs"
          variant="default"
          leftSection={<IconRefresh size={14} />}
          onClick={() => void refresh()}
          loading={loading}
        >
          Refresh
        </Button>
      </Group>
      {error ? (
        <Alert color="red" title="Unable to load royalty totals">{error}</Alert>
      ) : loading && !currencies ? (
        <Text size="sm" c="dimmed">Loading royalty totals…</Text>
      ) : currencies ? (
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
          <Stack gap={2}>
            <Text size="xs" c="dimmed">Total accrued</Text>
            <Text size="sm" fw={600}>{amounts(currencies, (summary) => summary.totalAccrued)}</Text>
          </Stack>
          <Stack gap={2}>
            <Text size="xs" c="dimmed">Pending — accrued, not paid</Text>
            <Text size="sm" fw={600}>{amounts(currencies, (summary) => summary.pending.amount)}</Text>
          </Stack>
          <Stack gap={2}>
            <Text size="xs" c="dimmed">Paid — marked settled, not a bank transfer</Text>
            <Text size="sm" fw={600}>{amounts(currencies, (summary) => summary.paid.amount)}</Text>
          </Stack>
          <Stack gap={2}>
            <Text size="xs" c="dimmed">Commercial royalty record count</Text>
            <Title order={4}>{usageCount}</Title>
          </Stack>
        </SimpleGrid>
      ) : (
        <Text size="sm" c="dimmed">No royalty totals are available yet.</Text>
      )}
      {currencies && (
        <Text size="xs" c="dimmed" mt="xs">
          Counts include ledger records only; commercial uses that do not require a royalty are not included.
        </Text>
      )}
      <Button component={Link} href="/royalties" variant="subtle" size="xs" mt="sm" px={0}>
        Open ledger
      </Button>
    </Paper>
  );
}
