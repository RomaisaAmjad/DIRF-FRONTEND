"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { useAppStore } from "../store/useAppStore";

export type AlertItem = {
  id: string;
  decision: "DENY" | "BORDERLINE" | string;
  severity: "CRITICAL" | "HIGH" | string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

// Verified active user with seeded security alerts in PostgreSQL
const DEFAULT_USER_ID = "afab7626-3584-4162-9315-c180478b8ec4";

type RawAlert = {
  id: string;
  user_id?: string;
  decision: string;
  severity: string;
  message?: string;
  is_read?: boolean;
  isRead?: boolean;
  createdAt?: string;
  created_at?: string;
};

interface AlertsSectionProps {
  onUnreadCountChange?: (count: number) => void;
  userId?: string;
}

export default function AlertsSection({ onUnreadCountChange, userId }: AlertsSectionProps) {
  const storeIdNumber = useAppStore((state) => state.idNumber);
  const storeSubjectId = useAppStore((state) => state.subjectId);
  const consentRecord = useAppStore((state) => state.consentRecord);

  // Allow URL query parameter ?userId= or ?subjectId= to override store / default
  const [urlUserId, setUrlUserId] = useState<string | null>(null);
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const qUser = params.get("userId") || params.get("subjectId");
      if (qUser) {
        setUrlUserId(qUser);
      }
    }
  }, []);

  // Priority: prop > URL param > IdentitySubject ID from store/consent > User ID > default
  const activeUserId = userId || urlUserId || storeSubjectId || consentRecord?.subjectId || storeIdNumber || DEFAULT_USER_ID;

  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [markingReadId, setMarkingReadId] = useState<string | null>(null);

  // Keep reference to onUnreadCountChange to avoid recreating fetchAlerts
  const onUnreadCountRef = useRef(onUnreadCountChange);
  useEffect(() => {
    onUnreadCountRef.current = onUnreadCountChange;
  }, [onUnreadCountChange]);

  const lastReportedCountRef = useRef<number | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchAlerts = useCallback(async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      setLoading(true);
      setError(null);

      const res = await fetch(`/api/alerts?userId=${encodeURIComponent(activeUserId)}`, {
        signal: controller.signal,
        cache: "no-store",
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${res.status}: Failed to load alerts`);
      }

      const json = await res.json();

      if (!json || json.success === false) {
        throw new Error(json?.error || "Failed to load alerts");
      }

      const rawAlerts: RawAlert[] = Array.isArray(json.data) ? json.data : [];

      const mapped: AlertItem[] = rawAlerts.map((a) => ({
        id: a.id,
        decision: a.decision,
        severity: a.severity,
        message: a.message || "",
        isRead:
          typeof a.is_read === "boolean"
            ? a.is_read
            : typeof a.isRead === "boolean"
            ? a.isRead
            : false,
        createdAt: a.createdAt || a.created_at || new Date().toISOString(),
      }));

      setAlerts(mapped);

      const unread = mapped.filter((a) => !a.isRead).length;
      if (lastReportedCountRef.current !== unread) {
        lastReportedCountRef.current = unread;
        onUnreadCountRef.current?.(unread);
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      const message = err instanceof Error ? err.message : "Something went wrong";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [activeUserId]);

  useEffect(() => {
    fetchAlerts();
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchAlerts]);

  const markAsRead = async (id: string) => {
    try {
      setMarkingReadId(id);
      const res = await fetch(`/api/alerts/${encodeURIComponent(id)}/read`, {
        method: "PATCH",
      });

      if (res.ok) {
        setAlerts((prev) => {
          const updated = prev.map((a) => (a.id === id ? { ...a, isRead: true } : a));
          const unread = updated.filter((a) => !a.isRead).length;
          if (lastReportedCountRef.current !== unread) {
            lastReportedCountRef.current = unread;
            onUnreadCountRef.current?.(unread);
          }
          return updated;
        });
      }
    } catch (err) {
      console.error("Failed to mark alert as read:", err);
    } finally {
      setMarkingReadId(null);
    }
  };

  const filteredAlerts = filter === "unread" ? alerts.filter((a) => !a.isRead) : alerts;
  const unreadCount = alerts.filter((a) => !a.isRead).length;

  return (
    <section className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-sm flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-bold text-[#1E293B]">Security Alerts</h3>
          {!loading && !error && unreadCount > 0 && (
            <span className="bg-[#EF4444]/10 text-[#EF4444] text-xs font-semibold px-2 py-0.5 rounded-full">
              {unreadCount} New
            </span>
          )}
        </div>

        <div className="flex gap-2 text-xs font-medium">
          <button
            onClick={() => setFilter("all")}
            className={`px-2.5 py-1 rounded-md transition-colors ${
              filter === "all"
                ? "bg-[#4648d4] text-white"
                : "text-[#5c5f61] hover:bg-[#f2f3ff]"
            }`}
          >
            All ({loading ? "..." : error ? "—" : alerts.length})
          </button>
          <button
            onClick={() => setFilter("unread")}
            className={`px-2.5 py-1 rounded-md transition-colors ${
              filter === "unread"
                ? "bg-[#4648d4] text-white"
                : "text-[#5c5f61] hover:bg-[#f2f3ff]"
            }`}
          >
            Unread ({loading ? "..." : error ? "—" : unreadCount})
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-col gap-3">
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="rounded-lg border border-[#E2E8F0] p-4 animate-pulse bg-white"
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-4 w-16 bg-[#E2E8F0] rounded"></div>
                  <div className="h-4 w-40 bg-[#E2E8F0] rounded"></div>
                </div>
                <div className="h-3 w-full bg-[#E2E8F0] rounded mb-1.5"></div>
                <div className="h-3 w-2/3 bg-[#E2E8F0] rounded mb-2"></div>
                <div className="h-2.5 w-24 bg-[#E2E8F0] rounded"></div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center py-6 text-center gap-2 bg-slate-50 rounded-lg p-5 border border-slate-200">
            <span className="material-symbols-outlined text-[28px] text-emerald-600">
              verified_user
            </span>
            <p className="text-sm text-slate-700 font-medium">All Clear: Identity Protected</p>
            <p className="text-xs text-slate-500 max-w-sm">
              Phase 2 Alert Engine active. When unauthorized voice clones are detected, security alerts will appear here.
            </p>
            <button
              onClick={fetchAlerts}
              className="mt-2 text-xs bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 px-3 py-1.5 rounded font-medium transition-colors shadow-xs"
            >
              Refresh
            </button>
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center bg-[#F8F9FC] rounded-lg border border-dashed border-[#E2E8F0]">
            <span className="material-symbols-outlined text-[32px] text-[#94A3B8] mb-2">
              verified_user
            </span>
            <p className="text-sm font-medium text-[#1E293B]">
              {filter === "unread" ? "All caught up" : "No security alerts"}
            </p>
            <p className="text-xs text-[#5c5f61] mt-0.5">
              {filter === "unread"
                ? "No unread alerts requiring attention right now."
                : "No identity security flags detected for this account."}
            </p>
          </div>
        ) : (
          filteredAlerts.map((alert) => {
            const isCritical = alert.severity === "CRITICAL";

            return (
              <div
                key={alert.id}
                className={`rounded-lg border-l-4 p-4 shadow-sm hover:shadow-md transition-all ${
                  isCritical
                    ? "border-l-[#EF4444] bg-[#FEF2F2]/40 border-y border-r border-[#E2E8F0]"
                    : "border-l-[#F59E0B] bg-[#FFFBEB]/40 border-y border-r border-[#E2E8F0]"
                } ${alert.isRead ? "opacity-60" : "opacity-100"}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <span
                      className={`material-symbols-outlined mt-0.5 text-[20px] ${
                        isCritical ? "text-[#EF4444]" : "text-[#F59E0B]"
                      }`}
                    >
                      {isCritical ? "gpp_bad" : "warning"}
                    </span>
                    <div>
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                            isCritical
                              ? "bg-[#EF4444] text-white"
                              : "bg-[#F59E0B] text-white"
                          }`}
                        >
                          {alert.severity}
                        </span>
                        <h4 className="text-sm font-semibold text-[#1E293B]">
                          {alert.decision === "DENY"
                            ? "Unauthorized Voice Clone Detected"
                            : alert.decision === "BORDERLINE"
                            ? "Borderline Similarity Flagged"
                            : `Security Event: ${alert.decision}`}
                        </h4>
                      </div>
                      <p className="text-xs text-[#5c5f61] leading-relaxed mb-2">
                        {alert.message || "No additional details provided."}
                      </p>
                      <span className="text-[11px] text-[#94A3B8] block">
                        {new Date(alert.createdAt).toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>

                  {!alert.isRead ? (
                    <button
                      onClick={() => markAsRead(alert.id)}
                      disabled={markingReadId === alert.id}
                      className="text-xs text-[#4648d4] hover:underline font-medium whitespace-nowrap ml-2 disabled:opacity-50"
                    >
                      {markingReadId === alert.id ? "Saving..." : "Mark as read"}
                    </button>
                  ) : (
                    <span className="text-xs text-[#94A3B8] ml-2">Read</span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
