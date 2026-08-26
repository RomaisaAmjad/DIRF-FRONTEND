export default function Dashboard() {
  return (
    <div className="min-h-screen flex bg-background-subtle">
      {/* Sidebar */}
      <aside className="w-[260px] bg-white border-r border-border-subtle flex flex-col justify-between py-6 px-4">
        <div>
          <div className="flex items-center gap-2 mb-8 px-2">
            <div className="h-8 w-8 rounded-full bg-primary" />
            <div>
              <div className="font-semibold text-on-surface text-sm">DIRF Gateway</div>
              <div className="text-xs text-text-muted">Digital Identity Rights</div>
            </div>
          </div>

          <button className="w-full mb-6 py-2 px-4 rounded-md bg-primary text-on-primary font-medium hover:bg-primary-container transition-colors">
            + New Permission
          </button>

          <nav className="space-y-1">
            {[
              { label: "Dashboard", active: true },
              { label: "Identity Registry" },
              { label: "Framework Rights" },
              { label: "Compliance Log" },
              { label: "Integrations" },
              { label: "Settings" },
            ].map((item) => (
              <a
                key={item.label}
                href="#"
                className={`block px-3 py-2 rounded-md text-sm font-medium ${
                  item.active
                    ? "bg-primary/10 text-primary border-l-2 border-primary"
                    : "text-text-muted hover:bg-surface-container-low"
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="space-y-1 text-sm text-text-muted">
          <a href="#" className="block px-3 py-2 hover:bg-surface-container-low rounded-md">
            Support
          </a>
          <a href="#" className="block px-3 py-2 hover:bg-surface-container-low rounded-md">
            Documentation
          </a>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-on-surface">Dashboard</h1>
          <p className="text-text-muted mt-1">
            Manage your digital identity permissions and activity.
          </p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          {[
            { label: "Identity Status", value: "Protected", accent: "text-status-success" },
            { label: "Active Permissions", value: "3" },
            { label: "Pending Alerts", value: "2", tag: "Requires Attention" },
            { label: "Audit Events (24h)", value: "12" },
          ].map((card) => (
            <div key={card.label} className="bg-white border border-border-subtle rounded-2xl p-5">
              <div className="text-sm text-text-muted mb-2">{card.label}</div>
              <div className={`text-2xl font-bold ${card.accent ?? "text-on-surface"}`}>
                {card.value}
              </div>
              {card.tag && (
                <span className="inline-block mt-2 text-xs font-medium bg-status-error/10 text-status-error px-2 py-1 rounded-full">
                  {card.tag}
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Alerts + Activity */}
        <div className="grid grid-cols-2 gap-6">
          <div>
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-semibold text-on-surface">Alerts</h2>
              <a href="#" className="text-sm text-primary">View All</a>
            </div>

            <div className="space-y-3">
              <div className="bg-white border-l-4 border-orange-400 border border-border-subtle rounded-xl p-4">
                <div className="font-medium text-on-surface mb-1">Consent Expiring</div>
                <p className="text-sm text-text-muted mb-2">
                  Your permission for &apos;Data Analytics Engine&apos; is about to expire in 3 days.
                </p>
                <button className="text-xs font-medium bg-surface-container-low px-3 py-1 rounded-md">
                  Review Consent
                </button>
              </div>

              <div className="bg-white border-l-4 border-status-error border border-border-subtle rounded-xl p-4">
                <div className="font-medium text-on-surface mb-1">Unusual Activity</div>
                <p className="text-sm text-text-muted mb-2">
                  An unusual identity access event was detected from a new IP address.
                </p>
                <button className="text-xs font-medium bg-surface-container-low px-3 py-1 rounded-md">
                  Investigate
                </button>
              </div>
            </div>
          </div>

          <div>
            <h2 className="font-semibold text-on-surface mb-3">Recent Audit Activity</h2>
            <div className="bg-white border border-border-subtle rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="text-text-muted border-b border-border-subtle">
                  <tr>
                    <th className="text-left px-4 py-2 font-medium">Time</th>
                    <th className="text-left px-4 py-2 font-medium">Action</th>
                    <th className="text-left px-4 py-2 font-medium">Application</th>
                    <th className="text-left px-4 py-2 font-medium">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {[
                    { time: "10:42 AM", action: "Token Request", app: "HR Portal", status: "Granted" },
                    { time: "09:15 AM", action: "Profile Read", app: "Marketing CRM", status: "Granted" },
                    { time: "Yesterday", action: "Consent Revoked", app: "Legacy App", status: "Revoked" },
                    { time: "Yesterday", action: "Admin Login", app: "Gateway Console", status: "Success" },
                  ].map((row, i) => (
                    <tr key={i} className="border-b border-border-subtle last:border-0">
                      <td className="px-4 py-3 text-text-muted">{row.time}</td>
                      <td className="px-4 py-3 font-medium text-on-surface">{row.action}</td>
                      <td className="px-4 py-3 text-text-muted">{row.app}</td>
                      <td className="px-4 py-3">
                        <span className="text-xs font-medium bg-status-success/10 text-status-success px-2 py-1 rounded-full">
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}