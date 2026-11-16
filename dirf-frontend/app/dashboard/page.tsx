"use client";

import { useState, useEffect, useCallback } from "react";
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
      if (qUser) setUrlUserId(qUser);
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

  const fetchDashboardStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      // Calculate active permissions
      let activePerms = 0;
      if (voiceVerification) activePerms++;
      if (aiTraining) activePerms++;
      if (commercialUse) activePerms++;

      // Fetch alert stats
      let pendingAlerts = 0;
      try {
        const alertStatsRes = await fetch(
          `/api/alerts/stats?userId=${encodeURIComponent(activeUserId)}`,
          { cache: "no-store" }
        );
        if (alertStatsRes.ok) {
          const json = await alertStatsRes.json();
          if (json?.success && json?.data) {
            pendingAlerts = Number(json.data.unread) || 0;
          }
        }
      } catch (e) {
        console.error("Failed to fetch alert stats", e);
      }
      setUnreadAlertsCount(pendingAlerts);

      // Fetch audit events for last 24h
      let auditCount24h = 0;
      try {
        const auditRes = await fetch("/api/audit-log", { cache: "no-store" });
        if (auditRes.ok) {
          const auditJson = await auditRes.json();
          if (Array.isArray(auditJson?.logs)) {
            const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
            auditCount24h = auditJson.logs.filter((l: any) => l.createdAt && new Date(l.createdAt).getTime() >= dayAgo).length;
          } else if (typeof auditJson?.count === "number") {
            auditCount24h = auditJson.count;
          }
        }
      } catch (e) {
        console.error("Failed to fetch audit log", e);
      }

      const isProtected = activePerms > 0;
      setStats({
        identityStatus: isProtected ? "Protected" : "Inactive",
        isIdentityProtected: isProtected,
        activePermissionsCount: activePerms,
        pendingAlertsCount: pendingAlerts,
        auditEvents24h: auditCount24h,
      });
    } catch (e) {
      console.error(e);
    } finally {
      setStatsLoading(false);
    }
  }, [activeUserId, voiceVerification, aiTraining, commercialUse]);

  useEffect(() => {
    fetchDashboardStats();
  }, [fetchDashboardStats]);

  const handleUnreadCountChange = useCallback((count: number) => {
    setUnreadAlertsCount((prev) => (prev === count ? prev : count));
    setStats((prev) => (prev.pendingAlertsCount === count ? prev : { ...prev, pendingAlertsCount: count }));
  }, []);

  const logoUrl = "https://lh3.googleusercontent.com/aida-public/AB6AXuAVflrJ2ebcQ3qr7Y2_Fb9bQdVRERpkGRXxecZmwjH093oAPVWSMAqyUrNHgXc-kHRGNdYFRxMh8e43dU0KhLeqtA10cumRUPTSsApzl2CX0au2oDF8V38QWjvK4S_e0o1KbSAXT69j_p_0pVvbZYe98vruylAqDGK_zzdcu7_IWxIDDd_ps1Ug75MSnmisJ__ddSzJmmlnUulWimgHa7Wjd8xuWHN47L8731-UHzwuXFozU-Aesxpb9GrAY7vPrCWLIA";

  return (
    <div className="bg-[#F8F9FC] text-[#1E293B] font-sans antialiased flex min-h-screen overflow-x-hidden">
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 md:hidden backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)} />
      )}
      <aside className={`fixed h-full w-[260px] left-0 top-0 border-r border-[#E2E8F0] shadow-sm bg-white flex flex-col py-4 px-3 overflow-y-auto z-50 transition-transform duration-300 ease-in-out ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}>
        <div className="px-4 mb-6 flex items-center justify-between">
          <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)}>
            <img src={logoUrl} alt="DIRF Gateway Logo" className="h-12 w-auto object-contain cursor-pointer" />
          </Link>
          <button onClick={() => setMobileMenuOpen(false)} className="md:hidden text-[#5c5f61] p-1 rounded hover-bg-[#f2f3ff]">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        <div className="px-4 mb-6">
          <Link href="/consent" onClick={() => setMobileMenuOpen(false)} className="w-full bg-[#4648d4] hover:bg-[#6063ee] text-white py-2 px-4 rounded-md text-sm font-medium transition-colors duration-200 shadow-sm flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-[18px]">add</span>
            New Permission
          </Link>
        </div>
        <nav className="flex-1 space-y-[2px]">
          <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-4 py-2 rounded-md text-sm font-bold border-l-4 border-[#4648d4] bg-[#f2f3ff] text-[#4648d4]">
            <span className="material-symbols-outlined text-[20px]">dashboard</span>
            Dashboard
          </Link>
          <Link href="/consent" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-4 py-2 rounded-md text-sm font-medium text-[#5c5f61] hover:bg-[#f2f3ff]">
            <span className="material-symbols-outlined text-[20px]">fingerprint</span>
            Identity Registry
          </Link>
          <Link href="/alerts" onClick={() => setMobileMenuOpen(false)} className="flex items-center justify-between px-4 py-2 rounded-md text-sm font-medium text-[#5c5f61] hover:bg-[#f2f3ff]">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[20px]">security</span>
              Security Alerts
            </div>
            {unreadAlertsCount > 0 && (
              <span className="bg-[#EF4444] text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">{unreadAlertsCount}</span>
            )}
          </Link>
          <Link href="/ownership-tag" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-4 py-2 rounded-md text-sm font-medium text-[#5c5f61] hover:bg-[#f2f3ff]">
            <span className="material-symbols-outlined text-[20px]">sell</span>
            Provenance Tags
          </Link>
          <Link href="/training-authorization" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-4 py-2 rounded-md text-sm font-medium text-[#5c5f61] hover:bg-[#f2f3ff]">
            <span className="material-symbols-outlined text-[20px]">model_training</span>
            AI Training Gate
          </Link>
          {[{ icon: "gavel", label: "Framework Rights" }, { icon: "fact_check", label: "Compliance Log" }, { icon: "hub", label: "Integrations" }, { icon: "settings", label: "Settings" }].map((item) => (
            <Link key={item.label} href="#" className="flex items-center gap-3 px-4 py-2 rounded-md text-sm font-medium text-[#5c5f61] hover:bg-[#f2f3ff]">
              <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto pt-4 border-t border-[#E2E8F0] space-y-[2px]">
          {[{ icon: "help", label: "Support" }, { icon: "description", label: "Documentation" }].map((item) => (
            <a key={item.label} href="#" className="flex items-center gap-3 px-4 py-2 rounded-md text-sm font-medium text-[#5c5f61] hover:bg-[#f2f3ff]">
              <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
              {item.label}
            </a>
          ))}
        </div>
      </aside>
      <div className="flex-1 flex flex-col md:ml-[260px] min-h-screen overflow-x-hidden">
        <header className="sticky top-0 w-full z-40 border-b border-[#E2E8F0] bg-white flex items-center justify-between px-4 sm:px-6 h-16 shadow-sm">
          <div className="flex-1 flex items-center gap-3">
            <button onClick={() => setMobileMenuOpen(true)} className="md:hidden text-[#5c5f61] hover:text-[#4648d4] p-1.5 rounded hover:bg-[#f2f3ff]" aria-label="Open sidebar">
              <span className="material-symbols-outlined text-[24px]">menu</span>
            </button>
            <div className="relative w-full max-w-xs sm:max-w-sm">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#5c5f61] text-[20px]">search</span>
              <input type="text" placeholder="Search..." className="w-full pl-10 pr-3 py-1.5 rounded border border-[#E2E8F0] bg-white focus:ring-2 focus:ring-[#4648d4]/20 outline-none text-sm text-[#1E293B] placeholder:text-[#c5c6c9]" />
            </div>
          </div>
          <nav className="hidden lg:flex flex-1 justify-center gap-8 h-full items-end">
            {["Overview", "Reports", "Audits"].map((item, i) => (
              <a key={item} href="#" className={`text-sm font-medium pb-3 border-b-2 ${i===0 ? "text-[#4648d4] border-[#4648d4]" : "text-[#5c5f61] border-transparent hover:border-[#4648d4]/50 hover:text-[#4648d4]"}`}>{item}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/alerts" title={`${unreadAlertsCount} unread security alerts`} className="text-[#5c5f61] hover:text-[#4648d4] p-1.5 rounded-full hover:bg-[#f2f3ff] relative">
              <span className="material-symbols-outlined text-[22px]">notifications</span>
              {unreadAlertsCount > 0 && (
                <span className="absolute top-0 right-0 min-w-[16px] h-[16px] px-1 bg-[#EF4444] text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">{unreadAlertsCount}</span>
              )}
            </Link>
            <button className="text-[#5c5f61] hover:text-[#4648d4] p-1.5 rounded-full hover:bg-[#f2f3ff] hidden sm:inline-flex">
              <span className="material-symbols-outlined text-[22px]">help_outline</span>
            </button>
            <button className="bg-white border border-[#E2E8F0] text-[#1E293B] px-3 sm:px-4 py-1.5 rounded text-xs sm:text-sm font-medium hover:bg-[#f2f3ff] shadow-sm hidden sm:inline-flex">
              Invite Team
            </button>
          </div>
        </header>
        <main className="flex-1 p-6 overflow-y-auto">
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            <div className="p-4 bg-white rounded-lg shadow">
              <h3 className="text-sm font-medium text-[#5c5f61] mb-2">Identity Status</h3>
              <p className="text-lg font-semibold text-[#1E293B]">{stats.identityStatus}</p>
            </div>
            <div className="p-4 bg-white rounded-lg shadow">
              <h3 className="text-sm font-medium text-[#5c5f61] mb-2">Active Permissions</h3>
              <p className="text-lg font-semibold text-[#1E293B]">{stats.activePermissionsCount}</p>
            </div>
            <div className="p-4 bg-white rounded-lg shadow">
              <h3 className="text-sm font-medium text-[#5c5f61] mb-2">Pending Alerts</h3>
              <p className="text-lg font-semibold text-[#1E293B]">{stats.pendingAlertsCount}</p>
            </div>
            <div className="p-4 bg-white rounded-lg shadow">
              <h3 className="text-sm font-medium text-[#5c5f61] mb-2">Audit Events (24h)</h3>
              <p className="text-lg font-semibold text-[#1E293B]">{stats.auditEvents24h}</p>
            </div>
          </section>
          <section className="mb-6">
            <AlertsSection userId={activeUserId} onUnreadCountChange={handleUnreadCountChange} />
          </section>
          <section>
            <RoyaltyLedgerCard userId={activeUserId} />
          </section>
        </main>
      </div>
    </div>
  );
}
