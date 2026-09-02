"use client";

import React, { useState } from "react";

export type AlertItem = {
  id: string;
  decision: "DENY" | "BORDERLINE";
  severity: "CRITICAL" | "HIGH";
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
};

// Mock data representing Module 4's decision rules
const INITIAL_MOCK_ALERTS: AlertItem[] = [
  {
    id: "alert-001",
    decision: "DENY",
    severity: "CRITICAL",
    title: "Unauthorized Voice Clone Detected",
    message: "An unauthorized clone synthesis attempt was detected and blocked by the Clone Detection Engine.",
    timestamp: "12 mins ago",
    isRead: false,
  },
  {
    id: "alert-002",
    decision: "BORDERLINE",
    severity: "HIGH",
    title: "Borderline Similarity Score Flagged",
    message: "Voice fingerprint comparison confidence was 0.58 (near threshold). Manual audit recommended.",
    timestamp: "1 hour ago",
    isRead: false,
  },
];

export default function AlertsSection() {
  const [alerts, setAlerts] = useState<AlertItem[]>(INITIAL_MOCK_ALERTS);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const markAsRead = (id: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, isRead: true } : a))
    );
  };

  const filteredAlerts = filter === "unread" ? alerts.filter((a) => !a.isRead) : alerts;
  const unreadCount = alerts.filter((a) => !a.isRead).length;

  return (
    <section className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-sm flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-bold text-[#1E293B]">Security Alerts</h3>
          {unreadCount > 0 && (
            <span className="bg-[#EF4444]/10 text-[#EF4444] text-xs font-semibold px-2 py-0.5 rounded-full">
              {unreadCount} New
            </span>
          )}
        </div>

        {/* Filter Toggle */}
        <div className="flex gap-2 text-xs font-medium">
          <button
            onClick={() => setFilter("all")}
            className={`px-2.5 py-1 rounded-md transition-colors ${
              filter === "all"
                ? "bg-[#4648d4] text-white"
                : "text-[#5c5f61] hover:bg-[#f2f3ff]"
            }`}
          >
            All
          </button>
          <button
            onClick={() => setFilter("unread")}
            className={`px-2.5 py-1 rounded-md transition-colors ${
              filter === "unread"
                ? "bg-[#4648d4] text-white"
                : "text-[#5c5f61] hover:bg-[#f2f3ff]"
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>
      </div>

      {/* Alert List */}
      <div className="flex flex-col gap-3">
        {filteredAlerts.length === 0 ? (
          <p className="text-sm text-[#5c5f61] py-4 text-center">No alerts to display.</p>
        ) : (
          filteredAlerts.map((alert) => {
            const isCritical = alert.severity === "CRITICAL";

            return (
              <div
                key={alert.id}
                className={`rounded-lg border-l-4 p-4 shadow-sm transition-all ${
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
                      <div className="flex items-center gap-2 mb-1">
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
                          {alert.title}
                        </h4>
                      </div>
                      <p className="text-xs text-[#5c5f61] leading-relaxed mb-2">
                        {alert.message}
                      </p>
                      <span className="text-[11px] text-[#94A3B8] block">
                        {alert.timestamp}
                      </span>
                    </div>
                  </div>

                  {/* Mark as read button */}
                  {!alert.isRead ? (
                    <button
                      onClick={() => markAsRead(alert.id)}
                      className="text-xs text-[#4648d4] hover:underline font-medium whitespace-nowrap"
                    >
                      Mark as read
                    </button>
                  ) : (
                    <span className="text-xs text-[#94A3B8]">Read</span>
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