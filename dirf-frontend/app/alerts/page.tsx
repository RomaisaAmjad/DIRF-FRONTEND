"use client";

import React, { useState } from "react";
import Link from "next/navigation";
import { useRouter } from "next/navigation";

export default function SecurityAlertsPage() {
  const router = useRouter();

  // Module 4: Real-time Alert Engine Mock Data (wired to Lubaba's design)
  const [alerts, setAlerts] = useState([
    {
      id: "alert-1",
      type: "critical",
      title: "Possible Clone Detected",
      timestamp: "Today 10:42 AM",
      decision: "DENY",
      similarity: "91%",
      confidence: "High",
      sourceOrContext: "External API",
      label: "SOURCE",
      description:
        "A highly similar voice print was detected attempting to authorize a transaction. Automatic denial protocol engaged due to high confidence threshold.",
      buttonText: "View Details",
      isRead: false,
    },
    {
      id: "alert-2",
      type: "warning",
      title: "Borderline Detection",
      timestamp: "Yesterday 4:15 PM",
      decision: "BORDERLINE",
      similarity: "65%",
      confidence: "Medium",
      sourceOrContext: "New Device",
      label: "CONTEXT",
      description:
        "Authentication attempt flagged for manual review. Similarity score falls within the borderline threshold. Pending administrative action.",
      buttonText: "Review Action",
      isRead: false,
    },
    {
      id: "alert-3",
      type: "info",
      title: "Authorized Activity",
      timestamp: "Oct 24, 2:00 PM",
      status: "COMPLETED",
      description:
        "Voice Profile access granted to Authorized Service. Routine access logged in compliance with asset rights policy.",
      isRead: true,
    },
  ]);

  const handleAction = (id: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, isRead: true } : a))
    );
  };

  const unreadCount = alerts.filter((a) => !a.isRead).length;

  return (
    <div className="bg-[#f8fafc] text-[#0f172a] font-sans antialiased min-h-screen flex">
      {/* ===== SIDEBAR ===== */}
      <aside className="fixed left-0 top-0 h-full w-[260px] bg-white border-r border-[#e2e8f0] shadow-sm flex flex-col py-6 px-4 z-50">
        <div className="px-3 mb-8">
          <img
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuDqn1QQVKdUfvC97yPqfZsSrwBTiOQoYDzx6_jkiYuIa-pllNomVFk_XLCqKsiemLg0YG0jk392Q-6o8FrwSuoYjnR97iswi6Ms5Lje9J2l-oCNcna40dDsGMj7_-C-uahvlYhGEwdvFewvgzbJMX-E28VGXZ4FJLTNrRCYKDmFmw-X1r7g8qmAoyGHTGGT_YxBo60LnY1_Lb2qDlIqRFIOw3T3DfetFuCzVpk-JBo3tWymhBywn03SzWxnTWhICpWmqA"
            alt="DIRF Gateway Logo"
            className="h-8 w-auto object-contain"
          />
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto space-y-1">
          <button
            onClick={() => router.push("/dashboard")}
            className="w-full flex items-center gap-3 px-3 py-2 text-[#475569] text-sm font-medium hover:bg-[#f1f5f9] rounded transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">dashboard</span>
            Dashboard
          </button>

          <button
            className="w-full flex items-center gap-3 px-3 py-2 text-[#4648d4] font-bold border-l-4 border-[#4648d4] bg-[#4648d4]/10 text-sm rounded-r transition-colors"
          >
            <span className="material-symbols-outlined text-[20px] text-[#4648d4]">
              security
            </span>
            Security Alerts
          </button>

          {[
            { icon: "history", label: "Activity & Transparency" },
            { icon: "verified_user", label: "Asset Rights" },
            { icon: "school", label: "Training Authorization" },
            { icon: "account_balance", label: "Source Ownership" },
          ].map((item) => (
            <a
              key={item.label}
              href="#"
              className="flex items-center gap-3 px-3 py-2 text-[#475569] text-sm font-medium hover:bg-[#f1f5f9] rounded transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">
                {item.icon}
              </span>
              {item.label}
            </a>
          ))}
        </nav>

        {/* Footer */}
        <div className="pt-4 border-t border-[#e2e8f0] space-y-2 mt-auto">
          <button className="w-full flex items-center justify-center gap-2 bg-[#4648d4] hover:bg-[#6063ee] text-white py-2 px-4 rounded text-sm font-medium transition-colors shadow-sm mb-2">
            <span className="material-symbols-outlined text-sm">download</span>
            Privacy Report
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
              {["Overview", "Reports", "Compliance"].map((item, idx) => (
                <a
                  key={item}
                  href="#"
                  className={`text-sm font-medium py-1 ${
                    idx === 0 ? "text-[#4648d4]" : "text-[#475569] hover:text-[#4648d4]"
                  } transition-colors`}
                >
                  {item}
                </a>
              ))}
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
              />
            </div>

            {/* Notifications Bell */}
            <button className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-[#f1f5f9] transition-colors text-[#475569] relative">
              <span className="material-symbols-outlined text-[20px]">notifications</span>
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-[#ef4444] rounded-full border-2 border-white"></span>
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

          <div className="grid grid-cols-1 gap-6">
            {/* Card 1: High Severity / Possible Clone Detected (DENY) */}
            <div
              className={`bg-white rounded-lg border border-l-4 border-l-[#ef4444] border-[#e2e8f0] shadow-sm p-6 flex flex-col md:flex-row md:items-start gap-6 hover:shadow-md transition-all ${
                alerts[0].isRead ? "opacity-60" : "opacity-100"
              }`}
            >
              <div className="flex-shrink-0 mt-1">
                <div className="w-10 h-10 rounded-full bg-[#fef2f2] flex items-center justify-center text-[#ef4444]">
                  <span className="material-symbols-outlined text-xl">warning</span>
                </div>
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-lg text-[#0f172a] font-semibold">
                    {alerts[0].title}
                  </h3>
                  <span className="text-xs text-[#64748B]">{alerts[0].timestamp}</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
                  <div>
                    <p className="text-xs text-[#64748B] mb-1 uppercase tracking-wider font-semibold">
                      Decision
                    </p>
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-[#fef2f2] text-[#ef4444]">
                      {alerts[0].decision}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-[#64748B] mb-1 uppercase tracking-wider font-semibold">
                      Similarity
                    </p>
                    <p className="text-sm text-[#0f172a] font-medium">{alerts[0].similarity}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#64748B] mb-1 uppercase tracking-wider font-semibold">
                      Confidence
                    </p>
                    <p className="text-sm text-[#0f172a] font-medium">{alerts[0].confidence}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#64748B] mb-1 uppercase tracking-wider font-semibold">
                      Source
                    </p>
                    <p className="text-sm text-[#0f172a] font-medium">
                      {alerts[0].sourceOrContext}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-[#64748B] leading-relaxed">
                  {alerts[0].description}
                </p>
              </div>
              <div className="flex-shrink-0 self-start md:self-end md:ml-auto">
                <button
                  onClick={() => handleAction(alerts[0].id)}
                  className="w-full md:w-auto px-5 py-2 bg-[#4648d4] hover:bg-[#6063ee] text-white rounded text-sm font-medium transition-colors shadow-sm"
                >
                  {alerts[0].isRead ? "Resolved" : alerts[0].buttonText}
                </button>
              </div>
            </div>

            {/* Card 2: Warning / Borderline Detection (BORDERLINE) */}
            <div
              className={`bg-white rounded-lg border border-l-4 border-l-[#d97706] border-[#e2e8f0] shadow-sm p-6 flex flex-col md:flex-row md:items-start gap-6 hover:shadow-md transition-all ${
                alerts[1].isRead ? "opacity-60" : "opacity-100"
              }`}
            >
              <div className="flex-shrink-0 mt-1">
                <div className="w-10 h-10 rounded-full bg-[#fef3c7] flex items-center justify-center text-[#d97706]">
                  <span className="material-symbols-outlined text-xl">policy</span>
                </div>
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-lg text-[#0f172a] font-semibold">
                    {alerts[1].title}
                  </h3>
                  <span className="text-xs text-[#64748B]">{alerts[1].timestamp}</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
                  <div>
                    <p className="text-xs text-[#64748B] mb-1 uppercase tracking-wider font-semibold">
                      Decision
                    </p>
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-[#fef3c7] text-[#d97706]">
                      {alerts[1].decision}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-[#64748B] mb-1 uppercase tracking-wider font-semibold">
                      Similarity
                    </p>
                    <p className="text-sm text-[#0f172a] font-medium">{alerts[1].similarity}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#64748B] mb-1 uppercase tracking-wider font-semibold">
                      Confidence
                    </p>
                    <p className="text-sm text-[#0f172a] font-medium">{alerts[1].confidence}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#64748B] mb-1 uppercase tracking-wider font-semibold">
                      Context
                    </p>
                    <p className="text-sm text-[#0f172a] font-medium">
                      {alerts[1].sourceOrContext}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-[#64748B] leading-relaxed">
                  {alerts[1].description}
                </p>
              </div>
              <div className="flex-shrink-0 self-start md:self-end md:ml-auto">
                <button
                  onClick={() => handleAction(alerts[1].id)}
                  className="w-full md:w-auto px-5 py-2 bg-white text-[#1E293B] border border-[#e2e8f0] hover:bg-[#f8fafc] rounded text-sm font-medium transition-colors shadow-sm"
                >
                  {alerts[1].isRead ? "Reviewed" : alerts[1].buttonText}
                </button>
              </div>
            </div>

            {/* Card 3: Info / Authorized Activity */}
            <div className="bg-white rounded-lg border border-l-4 border-l-[#4648d4] border-[#e2e8f0] shadow-sm p-6 flex flex-col md:flex-row md:items-start gap-6 hover:shadow-md transition-shadow">
              <div className="flex-shrink-0 mt-1">
                <div className="w-10 h-10 rounded-full bg-[#4648d4]/10 flex items-center justify-center text-[#4648d4]">
                  <span className="material-symbols-outlined text-xl">info</span>
                </div>
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-lg text-[#0f172a] font-semibold">
                    {alerts[2].title}
                  </h3>
                  <span className="text-xs text-[#64748B]">{alerts[2].timestamp}</span>
                </div>
                <div className="flex items-center gap-4 mb-3">
                  <div>
                    <p className="text-xs text-[#64748B] mb-1 uppercase tracking-wider font-semibold">
                      Status
                    </p>
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-[#10B981]/10 text-[#10B981]">
                      {alerts[2].status}
                    </span>
                  </div>
                </div>
                <p className="text-sm font-medium text-[#0f172a] mb-1">
                  Voice Profile access granted to Authorized Service
                </p>
                <p className="text-sm text-[#64748B] leading-relaxed">
                  {alerts[2].description}
                </p>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}