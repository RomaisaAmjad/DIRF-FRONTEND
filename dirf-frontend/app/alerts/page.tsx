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

export default function SecurityAlertsPage() {
  const router = useRouter();
  const storeSubjectId = useAppStore((state) => state.subjectId);
  const token = useAppStore((state) => state.token);
  const consentRecord = useAppStore((state) => state.consentRecord);
  const setSubjectId = useAppStore((state) => state.setSubjectId);

  const activeUserId = storeSubjectId || consentRecord?.subjectId || "";

  const [alerts, setAlerts] = useState<AlertRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<"ALL" | "CRITICAL" | "HIGH" | "UNREAD">(
    "ALL"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  useEffect(() => {
    if (activeUserId) return;

    let cancelled = false;
    async function resolveSubject() {
      try {
        const activeToken = token || localStorage.getItem("accessToken");
        if (!activeToken) throw new Error("Please sign in to load your alerts.");
        const response = await fetch("/api/consent", {
          headers: { Authorization: `Bearer ${activeToken}` },
          cache: "no-store",
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "Unable to resolve your voice subject.");
        if (!data.subjectId) throw new Error("No voice enrollment is registered for this account.");
        if (!cancelled) setSubjectId(data.subjectId);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unable to resolve your voice subject.");
      }
    }

    resolveSubject();
    return () => {
      cancelled = true;
    };
  }, [activeUserId, token, setSubjectId]);

  const fetchAlerts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      if (!activeUserId) {
        setAlerts([]);
        setLoading(false);
        return;
      }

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
      if (severityFilter === "CRITICAL" && alert.severity !== "CRITICAL") return false;
      if (severityFilter === "HIGH" && alert.severity !== "HIGH") return false;
      if (severityFilter === "UNREAD" && alert.isRead) return false;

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
              alt="Aegis Gateway Logo"
              className="h-8 w-auto object-contain cursor-pointer"
            />
          </Link>
        </div>
        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto space-y-1">
          {[
            { icon: "dashboard", label: "Dashboard", href: "/dashboard" },
            { icon: "warning", label: "Security Alerts", href: "/alerts", active: true },
            { icon: "gavel", label: "Provenance Tags", href: "/ownership-tag" },
            { icon: "fact_check", label: "AI Training Gate", href: "/training-authorization" },
          ].map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded transition-colors ${
                item.active
                  ? "text-[#4648d4] font-bold border-l-4 border-[#4648d4] bg-[#4648d4]/10 rounded-r"
                  : "text-[#475569] font-medium hover:bg-[#f1f5f9]"
              }`}
            >
              <span className={`material-symbols-outlined text-[20px] ${item.active ? "text-[#4648d4]" : ""}`}>
                {item.icon}
              </span>
              {item.label}
            </Link>
          ))}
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
              <span className="text-sm font-medium text-[#4648d4] py-1 border-b-2 border-[#4648d4]">Live Stream</span>
              <span className="text-sm text-[#475569] hover:text-[#4648d4] py-1 cursor-pointer">History</span>
              <span className="text-sm text-[#475569] hover:text-[#4648d4] py-1 cursor-pointer">Policies</span>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            {/* Search */}
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] text-sm">search</span>
              <input
                className="pl-9 pr-4 py-1.5 text-sm rounded bg-[#f8fafc] border border-[#e2e8f0] focus:outline-none focus:ring-2 focus:ring-[#4648d4]/20 w-64 text-[#0f172a] placeholder:text-[#64748B]"
                placeholder="Search alerts..."
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            {/* Notifications Bell */}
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
              Alerts notify you about important identity events, clone detections, and authorization changes. Review and take action to maintain your security posture.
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
                      severityFilter === "UNREAD" ? "bg-white text-[#4648d4]" : "bg-[#ef4444] text-white"
                    }`}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Alerts List */}
          {loading ? (
            <p>Loading alerts...</p>
          ) : error ? (
            <p className="text-red-600">{error}</p>
          ) : filteredAlerts.length === 0 ? (
            <p>No alerts to display.</p>
          ) : (
            <ul className="space-y-4">
              {filteredAlerts.map((alert) => (
                <li
                  key={alert.id}
                  className="p-4 bg-white rounded shadow flex items-start justify-between"
                >
                  <div>
                    <p className="font-medium">{alert.decision}</p>
                    <p className="text-sm text-[#64748B]">{alert.message}</p>
                    <p className="text-xs text-[#9ca3af] mt-1">{new Date(alert.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-medium ${
                        alert.severity === "CRITICAL"
                          ? "bg-red-600 text-white"
                          : alert.severity === "HIGH"
                          ? "bg-orange-500 text-white"
                          : "bg-gray-200 text-gray-800"
                      }`}
                    >
                      {alert.severity}
                    </span>
                    {!alert.isRead && (
                      <button
                        onClick={() => handleMarkAsRead(alert.id)}
                        disabled={actionLoadingId === alert.id}
                        className="text-[#4648d4] hover:underline"
                      >
                        {actionLoadingId === alert.id ? "Marking..." : "Mark as read"}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </main>
      </div>
    </div>
  );
}
