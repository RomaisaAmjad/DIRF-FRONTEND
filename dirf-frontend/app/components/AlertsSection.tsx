// "use client";

// import React, { useEffect, useState } from "react";

// export type AlertItem = {
//   id: string;
//   decision: "DENY" | "BORDERLINE";
//   severity: "CRITICAL" | "HIGH";
//   message: string;
//   isRead: boolean;
//   createdAt: string;
// };

// // TEMPORARY: hardcoded until real login/auth wiring is in place.
// // This is the same test user ID created during Module 4 backend testing.
// const TEMP_USER_ID = "b304b4a9-1953-4991-9b1b-8fae8fdc382f";

// const API_BASE = "http://localhost:5000/api";

// export default function AlertsSection() {
//   const [alerts, setAlerts] = useState<AlertItem[]>([]);
//   const [filter, setFilter] = useState<"all" | "unread">("all");
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);

//   const fetchAlerts = async () => {
//     try {
//       setLoading(true);
//       setError(null);

//       const res = await fetch(`${API_BASE}/alerts?userId=${TEMP_USER_ID}`);
//       const json = await res.json();

//       if (!json.success) {
//         throw new Error(json.error || "Failed to load alerts");
//       }

//       // Backend returns snake_case fields (user_id, is_read, created_at)
//       const mapped: AlertItem[] = json.data.map((a: any) => ({
//         id: a.id,
//         decision: a.decision,
//         severity: a.severity,
//         message: a.message,
//         isRead: a.is_read,
//         createdAt: a.created_at || a.createdAt,
//       }));

//       setAlerts(mapped);
//     } catch (err: any) {
//       setError(err.message || "Something went wrong");
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     fetchAlerts();
//   }, []);

//   const markAsRead = async (id: string) => {
//     try {
//       await fetch(`${API_BASE}/alerts/${id}/read`, { method: "PATCH" });
//       setAlerts((prev) =>
//         prev.map((a) => (a.id === id ? { ...a, isRead: true } : a))
//       );
//     } catch (err) {
//       console.error("Failed to mark alert as read:", err);
//     }
//   };

//   const filteredAlerts = filter === "unread" ? alerts.filter((a) => !a.isRead) : alerts;
//   const unreadCount = alerts.filter((a) => !a.isRead).length;

//   return (
//     <section className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-sm flex flex-col gap-4">
//       <div className="flex items-center justify-between">
//         <div className="flex items-center gap-2">
//           <h3 className="text-lg font-bold text-[#1E293B]">Security Alerts</h3>
//           {unreadCount > 0 && (
//             <span className="bg-[#EF4444]/10 text-[#EF4444] text-xs font-semibold px-2 py-0.5 rounded-full">
//               {unreadCount} New
//             </span>
//           )}
//         </div>

//         <div className="flex gap-2 text-xs font-medium">
//           <button
//             onClick={() => setFilter("all")}
//             className={`px-2.5 py-1 rounded-md transition-colors ${
//               filter === "all" ? "bg-[#4648d4] text-white" : "text-[#5c5f61] hover:bg-[#f2f3ff]"
//             }`}
//           >
//             All
//           </button>
//           <button
//             onClick={() => setFilter("unread")}
//             className={`px-2.5 py-1 rounded-md transition-colors ${
//               filter === "unread" ? "bg-[#4648d4] text-white" : "text-[#5c5f61] hover:bg-[#f2f3ff]"
//             }`}
//           >
//             Unread ({unreadCount})
//           </button>
//         </div>
//       </div>

//       <div className="flex flex-col gap-3">
//         {loading ? (
//           <p className="text-sm text-[#5c5f61] py-4 text-center">Loading alerts...</p>
//         ) : error ? (
//           <p className="text-sm text-[#EF4444] py-4 text-center">Error: {error}</p>
//         ) : filteredAlerts.length === 0 ? (
//           <p className="text-sm text-[#5c5f61] py-4 text-center">No alerts to display.</p>
//         ) : (
//           filteredAlerts.map((alert) => {
//             const isCritical = alert.severity === "CRITICAL";

//             return (
//               <div
//                 key={alert.id}
//                 className={`rounded-lg border-l-4 p-4 shadow-sm transition-all ${
//                   isCritical
//                     ? "border-l-[#EF4444] bg-[#FEF2F2]/40 border-y border-r border-[#E2E8F0]"
//                     : "border-l-[#F59E0B] bg-[#FFFBEB]/40 border-y border-r border-[#E2E8F0]"
//                 } ${alert.isRead ? "opacity-60" : "opacity-100"}`}
//               >
//                 <div className="flex items-start justify-between gap-2">
//                   <div className="flex items-start gap-3">
//                     <span
//                       className={`material-symbols-outlined mt-0.5 text-[20px] ${
//                         isCritical ? "text-[#EF4444]" : "text-[#F59E0B]"
//                       }`}
//                     >
//                       {isCritical ? "gpp_bad" : "warning"}
//                     </span>
//                     <div>
//                       <div className="flex items-center gap-2 mb-1">
//                         <span
//                           className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
//                             isCritical ? "bg-[#EF4444] text-white" : "bg-[#F59E0B] text-white"
//                           }`}
//                         >
//                           {alert.severity}
//                         </span>
//                         <h4 className="text-sm font-semibold text-[#1E293B]">
//                           {alert.decision === "DENY" ? "Unauthorized Voice Clone Detected" : "Borderline Similarity Flagged"}
//                         </h4>
//                       </div>
//                       <p className="text-xs text-[#5c5f61] leading-relaxed mb-2">
//                         {alert.message || "No additional details provided."}
//                       </p>
//                       <span className="text-[11px] text-[#94A3B8] block">
//                         {new Date(alert.createdAt).toLocaleString()}
//                       </span>
//                     </div>
//                   </div>

//                   {!alert.isRead ? (
//                     <button
//                       onClick={() => markAsRead(alert.id)}
//                       className="text-xs text-[#4648d4] hover:underline font-medium whitespace-nowrap"
//                     >
//                       Mark as read
//                     </button>
//                   ) : (
//                     <span className="text-xs text-[#94A3B8]">Read</span>
//                   )}
//                 </div>
//               </div>
//             );
//           })
//         )}
//       </div>
//     </section>
//   );
// }

"use client";

import React, { useEffect, useState } from "react";

export type AlertItem = {
  id: string;
  decision: "DENY" | "BORDERLINE";
  severity: "CRITICAL" | "HIGH";
  message: string;
  isRead: boolean;
  createdAt: string;
};

// TEMPORARY: hardcoded until real login/auth wiring is in place.
// This is the same test user ID created during Module 4 backend testing.
const TEMP_USER_ID = "b304b4a9-1953-4991-9b1b-8fae8fdc382f";

const API_BASE = "http://localhost:5000/api";

export default function AlertsSection() {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await fetch(`${API_BASE}/alerts?userId=${TEMP_USER_ID}`);
      const json = await res.json();

      if (!json.success) {
        throw new Error(json.error || "Failed to load alerts");
      }

      // Backend returns snake_case fields (user_id, is_read, created_at)
      const mapped: AlertItem[] = json.data.map((a: any) => ({
        id: a.id,
        decision: a.decision,
        severity: a.severity,
        message: a.message,
        isRead: a.is_read,
        createdAt: a.created_at || a.createdAt,
      }));

      setAlerts(mapped);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  const markAsRead = async (id: string) => {
    try {
      await fetch(`${API_BASE}/alerts/${id}/read`, { method: "PATCH" });
      setAlerts((prev) =>
        prev.map((a) => (a.id === id ? { ...a, isRead: true } : a))
      );
    } catch (err) {
      console.error("Failed to mark alert as read:", err);
    }
  };

  const filteredAlerts = filter === "unread" ? alerts.filter((a) => !a.isRead) : alerts;
  const unreadCount = alerts.filter((a) => !a.isRead).length;

  return (
    <section className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-sm flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-bold text-[#1E293B]">Security Alerts</h3>
          {unreadCount > 0 && (
            <span className="bg-[#EF4444]/10 text-[#EF4444] text-xs font-semibold px-2 py-0.5 rounded-full">
              {unreadCount} New
            </span>
          )}
        </div>

        <div className="flex gap-2 text-xs font-medium">
          <button
            onClick={() => setFilter("all")}
            className={`px-2.5 py-1 rounded-md transition-colors ${
              filter === "all" ? "bg-[#4648d4] text-white" : "text-[#5c5f61] hover:bg-[#f2f3ff]"
            }`}
          >
            All
          </button>
          <button
            onClick={() => setFilter("unread")}
            className={`px-2.5 py-1 rounded-md transition-colors ${
              filter === "unread" ? "bg-[#4648d4] text-white" : "text-[#5c5f61] hover:bg-[#f2f3ff]"
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {loading ? (
          <>
            {[1, 2].map((i) => (
              <div key={i} className="rounded-lg border border-[#E2E8F0] p-4 animate-pulse">
                <div className="h-3 w-16 bg-gray-200 rounded mb-2"></div>
                <div className="h-4 w-3/4 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 w-1/2 bg-gray-200 rounded"></div>
              </div>
            ))}
          </>
        ) : error ? (
          <div className="flex flex-col items-center py-6 text-center gap-2">
            <p className="text-sm text-[#EF4444]">Couldn't load alerts: {error}</p>
            <button onClick={fetchAlerts} className="text-xs text-[#4648d4] hover:underline font-medium">
              Try again
            </button>
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <span className="material-symbols-outlined text-[32px] text-[#94A3B8] mb-2">verified_user</span>
            <p className="text-sm text-[#5c5f61]">
              {filter === "unread" ? "No unread alerts — you're all caught up." : "No security alerts right now."}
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
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                            isCritical ? "bg-[#EF4444] text-white" : "bg-[#F59E0B] text-white"
                          }`}
                        >
                          {alert.severity}
                        </span>
                        <h4 className="text-sm font-semibold text-[#1E293B]">
                          {alert.decision === "DENY" ? "Unauthorized Voice Clone Detected" : "Borderline Similarity Flagged"}
                        </h4>
                      </div>
                      <p className="text-xs text-[#5c5f61] leading-relaxed mb-2">
                        {alert.message || "No additional details provided."}
                      </p>
                      <span className="text-[11px] text-[#94A3B8] block">
                        {new Date(alert.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>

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