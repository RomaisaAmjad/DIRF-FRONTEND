"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAppStore } from "../store/useAppStore";

export type RoyaltyRecord = {
  id: string;
  subjectId?: string;
  amount: number;
  currency?: string;
  status: "pending" | "settled" | "paid" | string;
  licenseTag?: string;
  commercialLicense?: string;
  usageType?: string;
  rateFormula?: string;
  createdAt?: string;
};

export type RoyaltyData = {
  pendingEarnings: number;
  settledPayouts: number;
  commercialLicenseTags: string[];
  records: RoyaltyRecord[];
};

const DEFAULT_SUBJECT_ID = "afab7626-3584-4162-9315-c180478b8ec4";

interface RoyaltyLedgerCardProps {
  subjectId?: string;
  userId?: string;
}

export default function RoyaltyLedgerCard({ subjectId, userId }: RoyaltyLedgerCardProps) {
  const storeSubjectId = useAppStore((state) => state.subjectId);

  // Allow URL query parameter ?subjectId= or ?userId= to override store / default
  const [urlSubjectId, setUrlSubjectId] = useState<string | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const qSubject = params.get("subjectId") || params.get("userId");
        if (qSubject) {
          setUrlSubjectId(qSubject);
        }
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const activeSubjectId = subjectId || userId || urlSubjectId || storeSubjectId || DEFAULT_SUBJECT_ID;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isBackendAvailable, setIsBackendAvailable] = useState<boolean | null>(null);
  const [royaltyData, setRoyaltyData] = useState<RoyaltyData | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMounted(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const fetchRoyalties = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await fetch(`/api/royalties?subjectId=${encodeURIComponent(activeSubjectId)}`, {
        cache: "no-store",
      });

      if (res.status === 404 || res.status === 501 || res.status === 503) {
        const errorData = await res.json().catch(() => ({}));
        setIsBackendAvailable(false);
        setError(
          errorData.error ||
            "Royalty Ledger service is temporarily unavailable. Please verify backend is running on port 5000."
        );
        setRoyaltyData(null);
        return;
      }

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `HTTP ${res.status}: Failed to fetch royalty ledger`);
      }

      const json = await res.json();
      setIsBackendAvailable(true);

      // Support direct fields, royalties array, records array, or nested data
      let pending = 0;
      let settled = 0;
      let tags: string[] = [];
      let recordsList: RoyaltyRecord[] = [];

      if (typeof json.pendingEarnings === "number") {
        pending = json.pendingEarnings;
      }
      if (typeof json.settledPayouts === "number") {
        settled = json.settledPayouts;
      }
      if (Array.isArray(json.commercialLicenseTags)) {
        tags = json.commercialLicenseTags;
      }

      if (Array.isArray(json.records)) {
        recordsList = json.records;
      } else if (Array.isArray(json.royalties)) {
        recordsList = json.royalties;
      } else if (Array.isArray(json.data)) {
        recordsList = json.data;
      } else if (json.data && typeof json.data === "object") {
        if (typeof json.data.pendingEarnings === "number") pending = json.data.pendingEarnings;
        if (typeof json.data.settledPayouts === "number") settled = json.data.settledPayouts;
        if (Array.isArray(json.data.commercialLicenseTags)) tags = json.data.commercialLicenseTags;
        if (Array.isArray(json.data.records)) recordsList = json.data.records;
        else if (Array.isArray(json.data.royalties)) recordsList = json.data.royalties;
      }

      // If totals were not precalculated by backend, compute from records
      if (recordsList.length > 0) {
        if (typeof json.pendingEarnings !== "number" && (!json.data || typeof json.data.pendingEarnings !== "number")) {
          pending = recordsList
            .filter((r) => String(r.status).toLowerCase() === "pending")
            .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
        }
        if (typeof json.settledPayouts !== "number" && (!json.data || typeof json.data.settledPayouts !== "number")) {
          settled = recordsList
            .filter((r) => {
              const s = String(r.status).toLowerCase();
              return s === "settled" || s === "paid" || s === "completed";
            })
            .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
        }

        if (tags.length === 0) {
          const extractedTags = new Set<string>();
          recordsList.forEach((r) => {
            if (r.licenseTag) extractedTags.add(r.licenseTag);
            if (r.commercialLicense) extractedTags.add(r.commercialLicense);
            if (r.usageType) extractedTags.add(r.usageType);
          });
          tags = Array.from(extractedTags);
        }
      }

      setRoyaltyData({
        pendingEarnings: pending,
        settledPayouts: settled,
        commercialLicenseTags: tags,
        records: recordsList,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error connecting to royalty service";
      setError(msg);
      setIsBackendAvailable(false);
      setRoyaltyData(null);
    } finally {
      setLoading(false);
    }
  }, [activeSubjectId]);

  useEffect(() => {
    if (!mounted) return;
    const timer = window.setTimeout(() => {
      void fetchRoyalties();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchRoyalties, mounted]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(val);
  };

  return (
    <section className="bg-white rounded-xl border border-[#E2E8F0] p-6 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#4648d4]/10 text-[#4648d4] flex items-center justify-center">
            <span className="material-symbols-outlined text-[22px]">payments</span>
          </div>
          <div>
            <h3 className="text-xl font-bold text-[#1E293B]">Royalty Ledger</h3>
            <p className="text-xs text-[#5c5f61]">
              Commercial monetization and identity usage payouts
            </p>
          </div>
        </div>

        <button
          onClick={fetchRoyalties}
          disabled={loading}
          suppressHydrationWarning
          className="text-xs text-[#4648d4] hover:bg-[#f2f3ff] border border-[#E2E8F0] px-3 py-1.5 rounded-md font-medium flex items-center gap-1 transition-colors disabled:opacity-50 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]">refresh</span>
          Refresh
        </button>
      </div>

      {/* Content */}
      {!mounted || loading ? (
        /* Loading Skeleton */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-4 rounded-lg border border-[#E2E8F0] bg-white">
              <div className="h-3 w-24 bg-[#E2E8F0] rounded mb-3"></div>
              <div className="h-7 w-32 bg-[#E2E8F0] rounded mb-2"></div>
              <div className="h-2.5 w-16 bg-[#E2E8F0] rounded"></div>
            </div>
          ))}
        </div>
      ) : error ? (
        /* Error / Backend Unavailable State */
        <div className="rounded-lg p-5 bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined text-[28px] text-[#F59E0B] mt-0.5">
              info
            </span>
            <div>
              <h4 className="text-sm font-semibold text-[#1E293B]">
                {isBackendAvailable === false
                  ? "Royalty Backend API Unavailable"
                  : "Royalty Service Notice"}
              </h4>
              <p className="text-xs text-[#5c5f61] mt-1 max-w-xl leading-relaxed">
                {error}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-[11px] font-mono bg-[#E2E8F0] text-[#475569] px-2 py-0.5 rounded">
                  GET /api/royalties?subjectId={activeSubjectId.slice(0, 8)}...
                </span>
                <span className="text-[11px] text-[#64748B]">Status: Reconnecting</span>
              </div>
            </div>
          </div>
          <button
            onClick={fetchRoyalties}
            className="text-xs bg-white border border-[#E2E8F0] text-[#4648d4] hover:bg-[#f2f3ff] px-4 py-2 rounded font-medium transition-colors shadow-xs shrink-0 cursor-pointer"
          >
            Check Again
          </button>
        </div>
      ) : royaltyData ? (
        /* Dynamic Royalty Content */
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Card 1: Pending Earnings */}
            <div className="p-4 rounded-lg border border-[#E2E8F0] bg-[#FFFBEB]/30 hover:border-[#F59E0B]/50 transition-colors">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                  Pending Earnings
                </span>
                <span className="material-symbols-outlined text-[20px] text-[#F59E0B]">
                  pending_actions
                </span>
              </div>
              <div className="text-2xl font-bold text-[#1E293B]">
                {formatCurrency(royaltyData.pendingEarnings)}
              </div>
              <p className="text-xs text-[#64748B] mt-1">Awaiting settlement cycle</p>
            </div>

            {/* Card 2: Settled Payouts */}
            <div className="p-4 rounded-lg border border-[#E2E8F0] bg-[#ECFDF5]/40 hover:border-[#10B981]/50 transition-colors">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#047857]">
                  Settled Payouts
                </span>
                <span className="material-symbols-outlined text-[20px] text-[#10B981]">
                  check_circle
                </span>
              </div>
              <div className="text-2xl font-bold text-[#1E293B]">
                {formatCurrency(royaltyData.settledPayouts)}
              </div>
              <p className="text-xs text-[#64748B] mt-1">Disbursed successfully</p>
            </div>

            {/* Card 3: Commercial License Tags */}
            <div className="p-4 rounded-lg border border-[#E2E8F0] bg-[#F8F9FC] hover:border-[#4648d4]/40 transition-colors">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#4648d4]">
                  Commercial License Tags
                </span>
                <span className="material-symbols-outlined text-[20px] text-[#4648d4]">
                  license
                </span>
              </div>
              {royaltyData.commercialLicenseTags.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {royaltyData.commercialLicenseTags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#4648d4]/10 text-[#4648d4] border border-[#4648d4]/20"
                    >
                      <span className="material-symbols-outlined text-[13px]">sell</span>
                      {tag}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="mt-2 text-xs text-[#64748B] italic">
                  No active commercial tags assigned
                </div>
              )}
            </div>
          </div>

          {/* Empty Records State */}
          {royaltyData.records.length === 0 ? (
            <div className="py-4 px-4 bg-[#F8F9FC] rounded-lg text-center border border-dashed border-[#E2E8F0]">
              <p className="text-xs text-[#5c5f61]">
                No transaction records available yet. New commercial activity will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
              <table className="w-full text-left text-xs text-[#1E293B]">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] uppercase tracking-wider">
                  <tr>
                    <th className="py-2.5 px-4">Usage Type</th>
                    <th className="py-2.5 px-4">Rate Formula</th>
                    <th className="py-2.5 px-4">Amount</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {royaltyData.records.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-4 font-medium">{r.usageType || "Commercial Usage"}</td>
                      <td className="py-2.5 px-4 text-[#64748B]">{r.rateFormula || "Standard"}</td>
                      <td className="py-2.5 px-4 font-semibold">{formatCurrency(Number(r.amount) || 0)}</td>
                      <td className="py-2.5 px-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          r.status === "paid" || r.status === "settled"
                            ? "bg-[#10B981]/10 text-[#10B981]"
                            : "bg-[#F59E0B]/10 text-[#F59E0B]"
                        }`}>
                          {r.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-[#64748B]">
                        {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "Recent"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
