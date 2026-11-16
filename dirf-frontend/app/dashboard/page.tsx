"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import AlertsSection from "../components/AlertsSection";
import RoyaltyLedgerCard from "../components/RoyaltyLedgerCard";
import { useAppStore } from "../store/useAppStore";

const DEFAULT_USER_ID = "afab7626-3584-4162-9315-c180478b8ec4";

type StatsData = {
  identityStatus: string;
  isIdentityProtected: boolean;
  activePermissionsCount: number;
  pendingAlertsCount: number;
  auditEvents24h: number;
};

export default function DashboardPage() {
  const storeIdNumber = useAppStore((state) => state.idNumber);
  const voiceVerification = useAppStore((state) => state.permissions.voiceVerification);
  const aiTraining = useAppStore((state) => state.permissions.aiTraining);
  const commercialUse = useAppStore((state) => state.permissions.commercialUse);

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

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [statsLoading, setStatsLoading] = useState(true);
  const [unreadAlertsCount, setUnreadAlertsCount] = useState<number>(0);
  const [stats, setStats] = useState<StatsData>({
    identityStatus: "Protected",
    isIdentityProtected: true,
    activePermissionsCount: 0,
    pendingAlertsCount: 0,
    auditEvents24h: 0,
  });

  const logoUrl =
    "https://lh3.googleusercontent.com/aida-public/AB6AXuAVflrJ2ebcQ3qr7Y2_Fb9bQdVRERpkGRXxecZmwjH093oAPVWSMAqyUrNHgXc-kHRGNdYFRxMh8e43dU0KhLeqtA10cumRUPTSsApzl2CX0au2oDF8V38QWjvK4S_e0o1KbSAXT69j_p_0pVvbZYe98vruylAqDGK_zzdcu7_IWxIDDd_ps1Ug75MSnmisJ__ddSzJmmlnUulWimgHa7Wjd8xuWHN47L8731-UHzwuXFozU-Aesxpb9GrAY7vPrCWLIA";

  const fetchDashboardStats = useCallback(async () => {
    try {
      setStatsLoading(true);

      // 1. Calculate Active Permissions from individual store permissions
      let activePerms = 0;
      if (voiceVerification) activePerms++;
      if (aiTraining) activePerms++;
      if (commercialUse) activePerms++;

      // 2. Fetch Alert Stats from real backend API route
      let pendingAlerts = 0;
      try {
        const alertStatsRes = await fetch(
          `/api/alerts/stats?userId=${encodeURIComponent(activeUserId)}`,
          { cache: "no-store" }
        );
        if (alertStatsRes.ok) {
          const statsJson = await alertStatsRes.json();
          if (statsJson?.success && statsJson?.data) {
            pendingAlerts = Number(statsJson.data.unread) || 0;
          }
        }
      } catch (err) {
        console.error("Failed to fetch alert stats:", err);
      }

      setUnreadAlertsCount(pendingAlerts);

      // 3. Fetch Audit Events for last 24h
      let auditCount24h = 0;
      try {
        const auditRes = await fetch("/api/audit-log", { cache: "no-store" });
        if (auditRes.ok) {
          const auditJson = await auditRes.json();
          if (Array.isArray(auditJson?.logs)) {
            const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
            auditCount24h = auditJson.logs.filter((log: { createdAt?: string }) => {
              if (!log.createdAt) return false;
              return new Date(log.createdAt).getTime() >= dayAgo;
            }).length;
          } else if (typeof auditJson?.count === "number") {
            auditCount24h = auditJson.count;
          }
        }
      } catch (err) {
        console.error("Failed to fetch audit log stats:", err);
      }

      // Identity protection is active if at least one permission is active and user is enrolled
      const isProtected = activePerms > 0;

      setStats({
        identityStatus: isProtected ? "Protected" : "Inactive",
        isIdentityProtected: isProtected,
        activePermissionsCount: activePerms,
        pendingAlertsCount: pendingAlerts,
        auditEvents24h: auditCount24h,
      });
    } catch (error) {
      console.error("Error loading dashboard statistics:", error);
    } finally {
      setStatsLoading(false);
    }
  }, [activeUserId, voiceVerification, aiTraining, commercialUse]);

  useEffect(() => {
    fetchDashboardStats();
  }, [fetchDashboardStats]);

  const handleUnreadCountChange = useCallback((count: number) => {
    setUnreadAlertsCount((prev) => (prev === count ? prev : count));
    setStats((prev) =>
      prev.pendingAlertsCount === count
        ? prev
        : { ...prev, pendingAlertsCount: count }
    );
  }, []);

  return (
    <div className="bg-[#F8F9FC] text-[#1E293B] font-sans antialiased flex min-h-screen overflow-x-hidden">
      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden backdrop-blur-xs"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* ===== SIDEBAR ===== */}
      <aside
        className={`fixed h-full w-[260px] left-0 top-0 border-r border-[#E2E8F0] shadow-sm bg-white flex flex-col py-4 px-3 overflow-y-auto z-50 transition-transform duration-300 ease-in-out ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        {/* Logo */}
        <div className="px-4 mb-6 flex items-center justify-between">
          <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)}>
            <img
              src={logoUrl}
              alt="DIRF Gateway Logo"
              className="h-12 w-auto object-contain cursor-pointer"
            />
          </Link>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden text-[#5c5f61] p-1 rounded hover:bg-[#f2f3ff]"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* New Permission Button */}
        <div className="px-4 mb-6">
          <Link
            href="/consent"
            onClick={() => setMobileMenuOpen(false)}
            className="w-full bg-[#4648d4] hover:bg-[#6063ee] text-white py-2 px-4 rounded-md text-sm font-medium transition-colors duration-200 shadow-sm flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            New Permission
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-[2px]">
          {/* Required: Dashboard */}
          <Link
            href="/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-4 py-2 rounded-md text-sm font-bold border-l-4 border-[#4648d4] bg-[#f2f3ff] text-[#4648d4] transition-colors duration-200"
          >
            <span className="material-symbols-outlined text-[20px]">dashboard</span>
            Dashboard
          </Link>

          {/* Required: Identity Registry */}
          <Link
            href="/consent"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-4 py-2 rounded-md text-sm font-medium text-[#5c5f61] hover:bg-[#f2f3ff] transition-colors duration-200"
          >
            <span className="material-symbols-outlined text-[20px]">fingerprint</span>
            Identity Registry
          </Link>

          {/* Required: Security Alerts */}
          <Link
            href="/alerts"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center justify-between px-4 py-2 rounded-md text-sm font-medium text-[#5c5f61] hover:bg-[#f2f3ff] transition-colors duration-200"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[20px]">security</span>
              Security Alerts
            </div>
            {unreadAlertsCount > 0 && (
              <span className="bg-[#EF4444] text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                {unreadAlertsCount}
              </span>
            )}
          </Link>

          {/* Required: Provenance Tags */}
          <Link
            href="/ownership-tag"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-4 py-2 rounded-md text-sm font-medium text-[#5c5f61] hover:bg-[#f2f3ff] transition-colors duration-200"
          >
            <span className="material-symbols-outlined text-[20px]">sell</span>
            Provenance Tags
          </Link>

          {/* Required: AI Training Gate */}
          <Link
            href="/training-authorization"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-4 py-2 rounded-md text-sm font-medium text-[#5c5f61] hover:bg-[#f2f3ff] transition-colors duration-200"
          >
            <span className="material-symbols-outlined text-[20px]">model_training</span>
            AI Training Gate
          </Link>

          {/* Preserved Unrelated Menu Items */}
          {[
            { icon: "gavel", label: "Framework Rights" },
            { icon: "fact_check", label: "Compliance Log" },
            { icon: "hub", label: "Integrations" },
            { icon: "settings", label: "Settings" },
          ].map((item) => (
            <a
              key={item.label}
              href="#"
              className="flex items-center gap-3 px-4 py-2 rounded-md text-sm font-medium text-[#5c5f61] hover:bg-[#f2f3ff] transition-colors duration-200"
            >
              <span className="material-symbols-outlined text-[20px]">
                {item.icon}
              </span>
              {item.label}
            </a>
          ))}
        </nav>

        {/* Footer Links */}
        <div className="mt-auto pt-4 border-t border-[#E2E8F0] space-y-[2px]">
          {[
            { icon: "help", label: "Support" },
            { icon: "description", label: "Documentation" },
          ].map((item) => (
            <a
              key={item.label}
              href="#"
              className="flex items-center gap-3 px-4 py-2 rounded-md text-sm font-medium text-[#5c5f61] hover:bg-[#f2f3ff] transition-colors duration-200"
            >
              <span className="material-symbols-outlined text-[20px]">
                {item.icon}
              </span>
              {item.label}
            </a>
          ))}
        </div>
      </aside>

      {/* ===== MAIN CONTENT ===== */}
      <div className="flex-1 flex flex-col md:ml-[260px] min-h-screen overflow-x-hidden">
        {/* ===== TOP BAR ===== */}
        <header className="sticky top-0 w-full z-40 border-b border-[#E2E8F0] bg-white flex items-center justify-between px-4 sm:px-6 h-16 shadow-sm">
          {/* Mobile Menu Toggle & Search */}
          <div className="flex-1 flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden text-[#5c5f61] hover:text-[#4648d4] p-1.5 rounded hover:bg-[#f2f3ff] transition-colors"
              aria-label="Open sidebar"
            >
              <span className="material-symbols-outlined text-[24px]">menu</span>
            </button>
            <div className="relative w-full max-w-xs sm:max-w-sm">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#5c5f61] text-[20px]">
                search
              </span>
              <input
                type="text"
                placeholder="Search..."
                className="w-full pl-10 pr-3 py-1.5 rounded border border-[#E2E8F0] bg-white focus:ring-2 focus:ring-[#4648d4]/20 outline-none text-sm text-[#1E293B] placeholder:text-[#c5c6c9] transition-all"
              />
            </div>
          </div>

          {/* Center: Nav Links */}
          <nav className="hidden lg:flex flex-1 justify-center gap-8 h-full items-end">
            {["Overview", "Reports", "Audits"].map((item, index) => (
              <a
                key={item}
                href="#"
                className={`text-sm font-medium pb-3 border-b-2 transition-all ${
                  index === 0
                    ? "text-[#4648d4] border-[#4648d4]"
                    : "text-[#5c5f61] border-transparent hover:border-[#4648d4]/50 hover:text-[#4648d4]"
                }`}
              >
                {item}
              </a>
            ))}
          </nav>

          {/* Right: Actions */}
          <div className="flex-1 flex items-center justify-end gap-2 sm:gap-3">
            {/* Notification Bell connected to live count */}
            <Link
              href="/alerts"
              title={`${unreadAlertsCount} unread security alerts`}
              className="text-[#5c5f61] hover:text-[#4648d4] p-1.5 rounded-full hover:bg-[#f2f3ff] transition-colors relative"
            >
              <span className="material-symbols-outlined text-[22px]">
                notifications
              </span>
              {unreadAlertsCount > 0 && (
                <span className="absolute top-0 right-0 min-w-[16px] h-[16px] px-1 bg-[#EF4444] text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                  {unreadAlertsCount}
                </span>
              )}
            </Link>

            <button className="text-[#5c5f61] hover:text-[#4648d4] p-1.5 rounded-full hover:bg-[#f2f3ff] transition-colors hidden sm:inline-flex">
              <span className="material-symbols-outlined text-[22px]">
                help_outline
              </span>
            </button>

            <button className="bg-white border border-[#E2E8F0] text-[#1E293B] px-3 sm:px-4 py-1.5 rounded text-xs sm:text-sm font-medium hover:bg-[#f2f3ff] transition-colors shadow-sm hidden sm:inline-flex">
              Invite Team
            </button>

            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuBxXhfhCe_IEfpQ2i6t2E6YkE0QXDN1Sh4jZmmY4bwXapIOsWhhVo8AcykjRFwXK97pxcO-0H9UQgARTolTxc0G8zLRWf57jEL_2TwIZYBiGQsNU-lJnDUAf-zFWPEp2-4S55RAVhGQeSqCaB-t0yCS5Re6l8TKyQTIqUNdrAk3zEdLjv2KV5DyWqsUe-_8qBobtk6mtCM5-tKHGaEjo5_eAbU__39GbjQ12ZrqTkGN-I0m_MRvSvE3"
              alt="Avatar"
              className="w-8 h-8 rounded-full border border-[#E2E8F0] object-cover shadow-sm cursor-pointer hover:opacity-90 transition-opacity"
            />
          </div>
        </header>

        {/* ===== MAIN CONTENT SCROLLABLE ===== */}
        <main className="flex-1 overflow-y-auto bg-[#F8F9FC] p-4 sm:p-6">
          <div className="max-w-[1280px] mx-auto space-y-6">
            {/* Page Header */}
            <div className="mb-4">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1E293B] tracking-tight mb-1">
                Dashboard
              </h2>
              <p className="text-base sm:text-lg text-[#5c5f61]">
                Manage your digital identity permissions and activity.
              </p>
            </div>

            {/* Dynamic Stats Grid */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {statsLoading ? (
                /* Stats Loading Skeletons */
                [1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="bg-white rounded-lg border border-[#E2E8F0] p-4 shadow-sm animate-pulse"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="h-4 w-28 bg-[#E2E8F0] rounded"></div>
                      <div className="h-5 w-5 bg-[#E2E8F0] rounded-full"></div>
                    </div>
                    <div className="h-8 w-16 bg-[#E2E8F0] rounded mt-1 mb-2"></div>
                    <div className="h-3 w-20 bg-[#E2E8F0] rounded"></div>
                  </div>
                ))
              ) : (
                /* Dynamic Stat Cards */
                [
                  {
                    label: "Identity Status",
                    icon: "verified_user",
                    value: stats.identityStatus,
                    color: stats.isIdentityProtected
                      ? "text-[#10B981]"
                      : "text-[#64748B]",
                    bg: stats.isIdentityProtected
                      ? "bg-[#10B981]/10"
                      : "bg-[#64748B]/10",
                    dot: stats.isIdentityProtected,
                  },
                  {
                    label: "Active Permissions",
                    icon: "key",
                    value: String(stats.activePermissionsCount),
                    color: "",
                    bg: "",
                    dot: false,
                  },
                  {
                    label: "Pending Alerts",
                    icon: "warning",
                    value: String(stats.pendingAlertsCount),
                    color: "text-[#b55d00]",
                    bg: "bg-[#b55d00]/10",
                    dot: false,
                    badge:
                      stats.pendingAlertsCount > 0 ? "Requires Attention" : undefined,
                  },
                  {
                    label: "Audit Events (24h)",
                    icon: "history",
                    value: String(stats.auditEvents24h),
                    color: "",
                    bg: "",
                    dot: false,
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="bg-white rounded-lg border border-[#E2E8F0] p-4 shadow-sm hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium text-[#5c5f61]">
                        {stat.label}
                      </span>
                      <span className="material-symbols-outlined text-[#5c5f61] text-[20px]">
                        {stat.icon}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {stat.dot && (
                        <div className="w-3 h-3 rounded-full bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.4)]"></div>
                      )}
                      <span className="text-3xl font-bold text-[#1E293B]">
                        {stat.value}
                      </span>
                    </div>
                    {stat.badge && (
                      <span
                        className={`text-xs font-medium ${stat.color} ${stat.bg} px-2 py-0.5 rounded mt-1 inline-block`}
                      >
                        {stat.badge}
                      </span>
                    )}
                  </div>
                ))
              )}
            </section>

            {/* Task 4: Royalty Ledger Section */}
            <RoyaltyLedgerCard subjectId={activeUserId} />

            {/* Alerts + Audit Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Task 2: Live AlertsSection */}
              <section className="lg:col-span-1">
                <AlertsSection
                  userId={activeUserId}
                  onUnreadCountChange={handleUnreadCountChange}
                />
              </section>

              {/* Audit Table */}
              <section className="lg:col-span-2 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-semibold text-[#1E293B]">
                    Recent Audit Activity
                  </h3>
                  <button className="p-1.5 text-[#5c5f61] border border-[#E2E8F0] rounded hover:bg-[#f2f3ff] transition-colors">
                    <span className="material-symbols-outlined text-[18px]">
                      filter_list
                    </span>
                  </button>
                </div>

                <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden shadow-sm flex-1">
                  <div className="overflow-x-auto w-full">
                    <table className="w-full text-left border-collapse min-w-[500px]">
                      <thead>
                        <tr className="bg-[#f2f3ff] border-b border-[#E2E8F0]">
                          {["Time", "Action", "Application", "Status"].map(
                            (heading) => (
                              <th
                                key={heading}
                                className="px-4 py-2 text-xs font-semibold text-[#5c5f61] uppercase tracking-wider"
                              >
                                {heading}
                              </th>
                            )
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          {
                            time: "10:42 AM",
                            action: "Token Request",
                            app: "HR Portal",
                            status: "Granted",
                            success: true,
                          },
                          {
                            time: "09:15 AM",
                            action: "Profile Read",
                            app: "Marketing CRM",
                            status: "Granted",
                            success: true,
                          },
                          {
                            time: "Yesterday",
                            action: "Consent Revoked",
                            app: "Legacy App",
                            status: "Revoked",
                            success: false,
                          },
                          {
                            time: "Yesterday",
                            action: "Admin Login",
                            app: "Gateway Console",
                            status: "Success",
                            success: true,
                          },
                        ].map((row, index) => (
                          <tr
                            key={index}
                            className="border-b border-[#E2E8F0] hover:bg-[#F8F9FC] transition-colors last:border-b-0"
                          >
                            <td className="px-4 py-3 text-sm text-[#5c5f61] whitespace-nowrap">
                              {row.time}
                            </td>
                            <td className="px-4 py-3 text-sm font-medium text-[#1E293B]">
                              {row.action}
                            </td>
                            <td className="px-4 py-3 text-sm text-[#5c5f61]">
                              {row.app}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${
                                  row.success
                                    ? "border border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]"
                                    : "border border-[#5c5f61]/30 bg-[#f2f3ff] text-[#5c5f61]"
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    row.success ? "bg-[#10B981]" : "bg-[#5c5f61]"
                                  }`}
                                ></span>
                                {row.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <Link
                  href="/alerts"
                  className="bg-white border border-[#E2E8F0] text-[#1E293B] px-6 py-2 rounded-md text-sm font-medium hover:bg-[#f2f3ff] transition-colors shadow-sm self-end"
                >
                  View Full Audit Log
                </Link>
              </section>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
