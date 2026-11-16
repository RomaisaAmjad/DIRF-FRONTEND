"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAppStore } from "../store/useAppStore";

export type AlertRecord = {
  id: string;
  user_id?: string;
  decision: "DENY" | "BORDERLINE" | string;
  severity: "CRITICAL" | "HIGH" | string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

type RawBackendAlert = {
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

const DEFAULT_USER_ID = "afab7626-3584-4162-9315-c180478b8ec4";

export default function SecurityAlertsPage() {
  const router = useRouter();
  const storeIdNumber = useAppStore((state) => state.idNumber);

  // Allow URL query parameter ?userId= to override store / default
  const [urlUserId, setUrlUserId] = useState<string | null>(null);
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const qUser = params.get("userId");
      if (qUser) {
        setUrlUserId(qUser);
      }
    }
  }, []);

  const activeUserId = urlUserId || storeIdNumber || DEFAULT_USER_ID;

  const [alerts, setAlerts] = useState<AlertRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<"ALL" | "CRITICAL" | "HIGH" | "UNREAD">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchAlerts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await fetch(`/api/alerts?userId=${encodeURIComponent(activeUserId)}`);

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `HTTP ${res.status}: Failed to load security alerts`);
      }

      const json = await res.json();
      if (!json || json.success === false) {
        throw new Error(json?.error || "Failed to load security alerts");
      }

      const rawList: RawBackendAlert[] = Array.isArray(json.data) ? json.data : [];

      const mapped: AlertRecord[] = rawList.map((a) => ({
        id: a.id,
        user_id: a.user_id,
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
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load alerts";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [activeUserId]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  const handleMarkAsRead = async (id: string) => {
    try {
      setActionLoadingId(id);
      const res = await fetch(`/api/alerts/${encodeURIComponent(id)}/read`, {
        method: "PATCH",
      });

      if (res.ok) {
        setAlerts((prev) =>
          prev.map((a) => (a.id === id ? { ...a, isRead: true } : a))
        );
      }
    } catch (err) {
      console.error("Failed to mark alert as read:", err);
    } finally {
      setActionLoadingId(null);
    }
  };

  const unreadCount = useMemo(() => alerts.filter((a) => !a.isRead).length, [alerts]);
  const criticalCount = useMemo(
    () => alerts.filter((a) => a.severity === "CRITICAL").length,
    [alerts]
  );
  const highCount = useMemo(
    () => alerts.filter((a) => a.severity === "HIGH").length,
    [alerts]
  );

  const filteredAlerts = useMemo(() => {
    return alerts.filter((alert) => {
      // Severity / Read status filter
      if (severityFilter === "CRITICAL" && alert.severity !== "CRITICAL") return false;
      if (severityFilter === "HIGH" && alert.severity !== "HIGH") return false;
      if (severityFilter === "UNREAD" && alert.isRead) return false;

      // Text search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const msg = (alert.message || "").toLowerCase();
        const dec = (alert.decision || "").toLowerCase();
        const sev = (alert.severity || "").toLowerCase();
        if (!msg.includes(q) && !dec.includes(q) && !sev.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [alerts, severityFilter, searchQuery]);

  return (
    <div className="bg-[#f8fafc] text-[#0f172a] font-sans antialiased min-h-screen flex">
      {/* ===== SIDEBAR ===== */}
      <aside className="fixed left-0 top-0 h-full w-[260px] bg-white border-r border-[#e2e8f0] shadow-sm flex flex-col py-6 px-4 z-50 overflow-y-auto">
        <div className="px-3 mb-8">
          <Link href="/dashboard">
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuDqn1QQVKdUfvC97yPqfZsSrwBTiOQoYDzx6_jkiYuIa-pllNomVFk_XLCqKsiemLg0YG0jk392Q-6o8FrwSuoYjnR97iswi6Ms5Lje9J2l-oCNcna40dDsGMj7_-C-uahvlYhGEwdvFewvgzbJMX-E28VGXZ4FJLTNrRCYKDmFmw-X1r7g8qmAoyGHTGGT_YxBo60LnY1_Lb2qDlIqRFIOw3T3DfetFuCzVpk-JBo3tWymhBywn03SzWxnTWhICpWmqA"
              alt="DIRF Gateway Logo"
              className="h-8 w-auto object-contain cursor-pointer"
            />
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1">
          <Link
            href="/dashboard"
            className="w-full flex items-center gap-3 px-3 py-2 text-[#475569] text-sm font-medium hover:bg-[#f1f5f9] rounded transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">dashboard</span>
            Dashboard
          </Link>

          <Link
            href="/alerts"
            className="w-full flex items-center justify-between px-3 py-2 text-[#4648d4] font-bold border-l-4 border-[#4648d4] bg-[#4648d4]/10 text-sm rounded-r transition-colors"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[20px] text-[#4648d4]">
                security
              </span>
              Security Alerts
            </div>
            {unreadCount > 0 && (
              <span className="bg-[#ef4444] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                {unreadCount}
              </span>
            )}
          </Link>

          <Link
            href="/consent"
            className="flex items-center gap-3 px-3 py-2 text-[#475569] text-sm font-medium hover:bg-[#f1f5f9] rounded transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">fingerprint</span>
            Identity Registry
          </Link>

          <Link
            href="/ownership-tag"
            className="flex items-center gap-3 px-3 py-2 text-[#475569] text-sm font-medium hover:bg-[#f1f5f9] rounded transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">sell</span>
            Provenance Tags
          </Link>

          <Link
            href="/training-authorization"
            className="flex items-center gap-3 px-3 py-2 text-[#475569] text-sm font-medium hover:bg-[#f1f5f9] rounded transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">school</span>
            AI Training Gate
          </Link>

          <div className="pt-2 border-t border-[#e2e8f0] my-2"></div>

          <a
            href="#"
            className="flex items-center gap-3 px-3 py-2 text-[#475569] text-sm font-medium hover:bg-[#f1f5f9] rounded transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">history</span>
            Activity & Transparency
          </a>

          <a
            href="#"
            className="flex items-center gap-3 px-3 py-2 text-[#475569] text-sm font-medium hover:bg-[#f1f5f9] rounded transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">verified_user</span>
            Asset Rights
          </a>
        </nav>

        {/* Footer */}
        <div className="pt-4 border-t border-[#e2e8f0] space-y-2 mt-auto">
          <button
            onClick={() => router.push("/dashboard")}
            className="w-full flex items-center justify-center gap-2 bg-[#4648d4] hover:bg-[#6063ee] text-white py-2 px-4 rounded text-sm font-medium transition-colors shadow-sm mb-2"
          >
            <span className="material-symbols-outlined text-sm">dashboard</span>
            Return to Dashboard
          </button>

          <a
            href="#"
            className="flex items-center gap-3 px-3 py-1.5 text-[#475569] text-sm hover:bg-[#f1f5f9] rounded transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">settings</span>
            Settings
          </a>
          <a
            href="#"
            className="flex items-center gap-3 px-3 py-1.5 text-[#475569] text-sm hover:bg-[#f1f5f9] rounded transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">help</span>
            Support
          </a>
        </div>
      </aside>

      {/* ===== MAIN CONTENT AREA ===== */}
      <div className="ml-[260px] flex-1 min-h-screen flex flex-col">
        {/* Top Navigation */}
        <header className="bg-white border-b border-[#e2e8f0] flex justify-between items-center h-16 px-8 sticky top-0 z-40">
          <div className="flex items-center gap-6">
            <h2 className="text-2xl font-bold text-[#0f172a]">Security Alerts</h2>
            <nav className="hidden lg:flex items-center gap-4">
              <span className="text-sm font-medium text-[#4648d4] py-1 border-b-2 border-[#4648d4]">
                Live Stream
              </span>
              <span className="text-sm text-[#475569] hover:text-[#4648d4] py-1 cursor-pointer">
                History
              </span>
              <span className="text-sm text-[#475569] hover:text-[#4648d4] py-1 cursor-pointer">
                Policies
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-4">
            {/* Search */}
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] text-sm">
                search
              </span>
              <input
                className="pl-9 pr-4 py-1.5 text-sm rounded bg-[#f8fafc] border border-[#e2e8f0] focus:outline-none focus:ring-2 focus:ring-[#4648d4]/20 w-64 text-[#0f172a] placeholder:text-[#64748B]"
                placeholder="Search alerts..."
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Notifications Bell with dynamic count */}
            <button
              onClick={() => setSeverityFilter(unreadCount > 0 ? "UNREAD" : "ALL")}
              title={`${unreadCount} unread security alerts`}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-[#f1f5f9] transition-colors text-[#475569] relative"
            >
              <span className="material-symbols-outlined text-[20px]">notifications</span>
              {!loading && !error && unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-[#ef4444] text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Help */}
            <button className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-[#f1f5f9] transition-colors text-[#475569]">
              <span className="material-symbols-outlined text-[20px]">help_outline</span>
            </button>

            {/* Avatar */}
            <div className="w-8 h-8 rounded-full overflow-hidden border border-[#e2e8f0] cursor-pointer">
              <img
                alt="User profile avatar"
                className="w-full h-full object-cover"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCH6SMBQ5sOQAvxuEopB7ovnCvRGBgSuJOuepWXDaHjYlT1iDmEE6JQ7owwOmBsfPrUgT2TNMWepHmofm8Qi4K9Bv_YQulRSfGVMOktBqQKyRPXiWxUsT2L6hGhanaklGiMR7_NxgsKuVBw1rOIJXzJxmLDAtlkNbd3PTSeaF4HSniGrJ_giELhU2R6NOke29ykoygmg8Kjlq9aVyCfMjj0ljrrH15j1nabp4_Fk26gps9ZH8x86KuN"
              />
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-8 max-w-[1280px] w-full">
          <div className="mb-6 max-w-3xl">
            <p className="text-base text-[#64748B]">
              Alerts notify you about important identity events, clone detections, and
              authorization changes. Review and take action to maintain your security posture.
            </p>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-[#e2e8f0]">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSeverityFilter("ALL")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  severityFilter === "ALL"
                    ? "bg-[#4648d4] text-white shadow-xs"
                    : "bg-white border border-[#e2e8f0] text-[#64748B] hover:bg-[#f1f5f9]"
                }`}
              >
                All Alerts ({loading ? "..." : error ? "—" : alerts.length})
              </button>
              <button
                onClick={() => setSeverityFilter("UNREAD")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                  severityFilter === "UNREAD"
                    ? "bg-[#4648d4] text-white shadow-xs"
                    : "bg-white border border-[#e2e8f0] text-[#64748B] hover:bg-[#f1f5f9]"
                }`}
              >
                Unread
                {!loading && !error && unreadCount > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      severityFilter === "UNREAD"
                        ? "bg-white text-[#4648d4]"
                        : "bg-[#ef4444] text-white"
                    }`}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => setSeverityFilter("CRITICAL")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  severityFilter === "CRITICAL"
                    ? "bg-[#ef4444] text-white shadow-xs"
                    : "bg-white border border-[#e2e8f0] text-[#ef4444] hover:bg-[#fef2f2]"
                }`}
              >
                Critical ({loading ? "..." : error ? "—" : criticalCount})
              </button>
              <button
                onClick={() => setSeverityFilter("HIGH")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  severityFilter === "HIGH"
                    ? "bg-[#d97706] text-white shadow-xs"
                    : "bg-white border border-[#e2e8f0] text-[#d97706] hover:bg-[#fef3c7]"
                }`}
              >
                High / Borderline ({loading ? "..." : error ? "—" : highCount})
              </button>
            </div>

            <button
              onClick={fetchAlerts}
              className="text-xs text-[#4648d4] hover:bg-[#f2f3ff] border border-[#e2e8f0] px-3 py-1.5 rounded-md font-medium flex items-center gap-1 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">refresh</span>
              Refresh
            </button>
          </div>

          {/* Cards List */}
          <div className="grid grid-cols-1 gap-6">
            {loading ? (
              /* Loading Skeletons */
              <div className="space-y-4">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="bg-white rounded-lg border border-[#e2e8f0] p-6 animate-pulse flex flex-col md:flex-row gap-6"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#E2E8F0] shrink-0" />
                    <div className="flex-1 space-y-3">
                      <div className="h-5 w-1/3 bg-[#E2E8F0] rounded" />
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="h-4 bg-[#E2E8F0] rounded" />
                        <div className="h-4 bg-[#E2E8F0] rounded" />
                        <div className="h-4 bg-[#E2E8F0] rounded" />
                        <div className="h-4 bg-[#E2E8F0] rounded" />
                      </div>
                      <div className="h-4 w-4/5 bg-[#E2E8F0] rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              /* Error State */
              <div className="bg-[#FEF2F2] border border-[#FECDD3] rounded-lg p-6 text-center">
                <span className="material-symbols-outlined text-[36px] text-[#ef4444] mb-2">
                  error
                </span>
                <h3 className="text-base font-semibold text-[#991B1B]">
                  Unable to load security alerts
                </h3>
                <p className="text-sm text-[#B91C1C] mt-1 max-w-md mx-auto">{error}</p>
                <button
                  onClick={fetchAlerts}
                  className="mt-4 px-4 py-2 bg-[#ef4444] hover:bg-[#dc2626] text-white text-xs font-medium rounded shadow-xs transition-colors"
                >
                  Retry Connection
                </button>
              </div>
            ) : filteredAlerts.length === 0 ? (
              /* Empty State */
              <div className="bg-white rounded-lg border border-dashed border-[#e2e8f0] p-12 text-center">
                <span className="material-symbols-outlined text-[48px] text-[#94A3B8] mb-3">
                  verified_user
                </span>
                <h3 className="text-lg font-semibold text-[#0f172a]">
                  No Security Alerts Found
                </h3>
                <p className="text-sm text-[#64748B] mt-1 max-w-md mx-auto">
                  {severityFilter !== "ALL" || searchQuery
                    ? "No alerts match your current filter or search criteria."
                    : "Your identity protection is active. No unauthorized voice clones or borderline attempts have been flagged."}
                </p>
                {(severityFilter !== "ALL" || searchQuery) && (
                  <button
                    onClick={() => {
                      setSeverityFilter("ALL");
                      setSearchQuery("");
                    }}
                    className="mt-4 text-xs text-[#4648d4] hover:underline font-medium"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            ) : (
              filteredAlerts.map((alert) => {
                const isCritical = alert.severity === "CRITICAL";
                const isHigh = alert.severity === "HIGH";

                const borderColor = isCritical
                  ? "border-l-[#ef4444]"
                  : isHigh
                  ? "border-l-[#d97706]"
                  : "border-l-[#4648d4]";

                const iconBg = isCritical
                  ? "bg-[#fef2f2] text-[#ef4444]"
                  : isHigh
                  ? "bg-[#fef3c7] text-[#d97706]"
                  : "bg-[#4648d4]/10 text-[#4648d4]";

                const iconName = isCritical
                  ? "warning"
                  : isHigh
                  ? "policy"
                  : "info";

                const title =
                  alert.decision === "DENY"
                    ? "Unauthorized Voice Clone Detected"
                    : alert.decision === "BORDERLINE"
                    ? "Borderline Detection Flagged"
                    : `Security Decision: ${alert.decision}`;

                return (
                  <div
                    key={alert.id}
                    className={`bg-white rounded-lg border border-l-4 ${borderColor} border-[#e2e8f0] shadow-sm p-6 flex flex-col md:flex-row md:items-start gap-6 hover:shadow-md transition-all ${
                      alert.isRead ? "opacity-75" : "opacity-100"
                    }`}
                  >
                    <div className="flex-shrink-0 mt-1">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center ${iconBg}`}
                      >
                        <span className="material-symbols-outlined text-xl">
                          {iconName}
                        </span>
                      </div>
                    </div>

                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-lg text-[#0f172a] font-semibold">
                            {title}
                          </h3>
                          {alert.isRead && (
                            <span className="text-[11px] text-[#64748B] bg-[#f1f5f9] px-2 py-0.5 rounded font-medium">
                              Acknowledged
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-[#64748B]">
                          {new Date(alert.createdAt).toLocaleString(undefined, {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
                        <div>
                          <p className="text-xs text-[#64748B] mb-1 uppercase tracking-wider font-semibold">
                            Decision
                          </p>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                              isCritical
                                ? "bg-[#fef2f2] text-[#ef4444]"
                                : isHigh
                                ? "bg-[#fef3c7] text-[#d97706]"
                                : "bg-[#f1f5f9] text-[#475569]"
                            }`}
                          >
                            {alert.decision}
                          </span>
                        </div>
                        <div>
                          <p className="text-xs text-[#64748B] mb-1 uppercase tracking-wider font-semibold">
                            Severity
                          </p>
                          <p className="text-sm text-[#0f172a] font-medium">
                            {alert.severity}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-[#64748B] mb-1 uppercase tracking-wider font-semibold">
                            Status
                          </p>
                          <p className="text-sm text-[#0f172a] font-medium">
                            {alert.isRead ? "Resolved" : "Pending Action"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-[#64748B] mb-1 uppercase tracking-wider font-semibold">
                            Context
                          </p>
                          <p className="text-sm text-[#0f172a] font-medium">
                            {alert.decision === "DENY" ? "Voice Clone Gate" : "Similarity Check"}
                          </p>
                        </div>
                      </div>

                      <p className="text-sm text-[#64748B] leading-relaxed">
                        {alert.message ||
                          (alert.decision === "DENY"
                            ? "A highly similar voice print was detected attempting to authorize without matching consent."
                            : "Authentication attempt flagged for manual review due to borderline similarity threshold.")}
                      </p>
                    </div>

                    <div className="flex-shrink-0 self-start md:self-end md:ml-auto">
                      {!alert.isRead ? (
                        <button
                          onClick={() => handleMarkAsRead(alert.id)}
                          disabled={actionLoadingId === alert.id}
                          className="w-full md:w-auto px-5 py-2 bg-[#4648d4] hover:bg-[#6063ee] text-white rounded text-sm font-medium transition-colors shadow-sm disabled:opacity-50"
                        >
                          {actionLoadingId === alert.id
                            ? "Updating..."
                            : isCritical
                            ? "Acknowledge Alert"
                            : "Mark as Read"}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-[#10B981] font-semibold bg-[#10B981]/10 px-3 py-1 rounded-full">
                          <span className="material-symbols-outlined text-[14px]">
                            check_circle
                          </span>
                          Resolved
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
