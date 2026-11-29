"use client";

import { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import { useRouter } from "next/navigation";

/** Helper for authenticated API calls */
async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const resp = await fetch(url, {
    credentials: "include",
    ...init,
  });
  if (!resp.ok) {
    const errBody = await resp.json().catch(() => ({}));
    const err = new Error(errBody?.message ?? `Request failed ${resp.status}`);
    // @ts-ignore attach details
    err.status = resp.status;
    // @ts-ignore attach payload
    err.payload = errBody;
    throw err;
  }
  return resp.json();
}

export default function AssetRightsPage() {
  const router = useRouter();
  const [subjectId, setSubjectId] = useState("");
  const [validUuid, setValidUuid] = useState(false);
  const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/;

  const [policy, setPolicy] = useState<any>(null);
  const [allowResale, setAllowResale] = useState(false);
  const [allowTransfer, setAllowTransfer] = useState(false);
  const [royaltyRequired, setRoyaltyRequired] = useState(false);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [msgType, setMsgType] = useState<"success" | "error">("success");

  // validate UUID on each change
  useEffect(() => {
    setValidUuid(uuidRegex.test(subjectId));
  }, [subjectId]);

  // Load current user policy on mount
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const data = await apiFetch<any>("/api/asset-rights/me");
        setPolicy(data);
        setAllowResale(data?.allowResale ?? false);
        setAllowTransfer(data?.allowTransfer ?? false);
        setRoyaltyRequired(data?.royaltyRequired ?? false);
        setNotes(data?.notes ?? "");
        setMsg("Current policy loaded");
        setMsgType("success");
      } catch (e: any) {
        setMsg(e.message);
        setMsgType("error");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const createPolicy = async () => {
    if (!validUuid) {
      setMsg("Enter a valid Subject UUID before creating a policy.");
      setMsgType("error");
      return;
    }
    setLoading(true);
    try {
      const payload = {
        subjectId,
        allowResale,
        allowTransfer,
        royaltyRequired,
        notes,
      };
      const data = await apiFetch<any>("/api/asset-rights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      setPolicy(data);
      setMsg("Policy created successfully.");
      setMsgType("success");
    } catch (e: any) {
      setMsg(e.message);
      setMsgType("error");
    } finally {
      setLoading(false);
    }
  };

  const updatePolicy = async () => {
    if (!policy?.id) {
      setMsg("Load a policy first before updating.");
      setMsgType("error");
      return;
    }
    setLoading(true);
    try {
      const payload = { allowResale, allowTransfer, royaltyRequired, notes };
      const data = await apiFetch<any>(`/api/asset-rights/${policy.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      setPolicy(data);
      setMsg(`Policy updated – version ${data.version}`);
      setMsgType("success");
    } catch (e: any) {
      setMsg(e.message);
      setMsgType("error");
    } finally {
      setLoading(false);
    }
  };

  const revokePolicy = async () => {
    if (!policy?.id) {
      setMsg("Load a policy first before revoking.");
      setMsgType("error");
      return;
    }
    if (!confirm("Are you sure you want to REVOKE this policy?")) return;
    setLoading(true);
    try {
      const data = await apiFetch<any>(`/api/asset-rights/${policy.id}/revoke`, {
        method: "PATCH",
      });
      setPolicy(data);
      setMsg("Policy revoked.");
      setMsgType("success");
    } catch (e: any) {
      setMsg(e.message);
      setMsgType("error");
    } finally {
      setLoading(false);
    }
  };

  const checkPermission = async (action: "resale" | "transfer") => {
    if (!validUuid) {
      setMsg("Enter a valid Subject UUID to test.");
      setMsgType("error");
      return;
    }
    setLoading(true);
    try {
      const resp = await apiFetch<any>("/api/asset-rights/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId, action }),
      });
      setMsg(`✅ ${action.toUpperCase()} allowed – ${resp.reason || ""}`);
      setMsgType("success");
    } catch (e: any) {
      setMsg(`❌ ${action.toUpperCase()} denied – ${e.message}`);
      setMsgType("error");
    } finally {
      setLoading(false);
    }
  };

  const enforceAction = async (action: "resale" | "transfer") => {
    if (!validUuid) {
      setMsg("Enter a valid Subject UUID first.");
      setMsgType("error");
      return;
    }
    setLoading(true);
    try {
      const endpoint = `/api/asset-rights/${subjectId}/${action}`;
      const resp = await apiFetch<any>(endpoint, { method: "POST" });
      setMsg(`✅ ${action.toUpperCase()} succeeded – ${resp.message || ""}`);
      setMsgType("success");
    } catch (e: any) {
      setMsg(`❌ ${action.toUpperCase()} failed – ${e.message}`);
      setMsgType("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#F8F9FC] text-[#1E293B] font-sans antialiased flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col ml-[260px] h-screen overflow-y-auto p-6">
        <header className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Asset Rights &amp; Resale Policy</h1>
        </header>

        {msg && (
          <div className={`mb-4 p-3 rounded ${msgType === "success" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`)}>{msg}</div>
        )}

        {/* Subject UUID */}
        <section className="mb-6 p-4 bg-white rounded shadow">
          <h2 className="text-lg font-medium mb-2">Subject Identification</h2>
          <input
            type="text"
            placeholder="Subject UUID"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value.trim())}
            className="w-full border rounded px-3 py-2 mb-2"
          />
          <div className={`font-medium ${validUuid ? "text-green-600" : "text-red-600"}`}>{validUuid ? "Valid UUID ✅" : "Invalid UUID"}</div>
        </section>

        {/* Policy Management */}
        <section className="mb-6 p-4 bg-white rounded shadow">
          <h2 className="text-lg font-medium mb-2">Policy Management</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-2">
            <label className="flex items-center space-x-2">
              <input type="checkbox" checked={allowResale} onChange={(e) => setAllowResale(e.target.checked)} />
              <span>Allow Resale</span>
            </label>
            <label className="flex items-center space-x-2">
              <input type="checkbox" checked={allowTransfer} onChange={(e) => setAllowTransfer(e.target.checked)} />
              <span>Allow Transfer</span>
            </label>
            <label className="flex items-center space-x-2">
              <input type="checkbox" checked={royaltyRequired} onChange={(e) => setRoyaltyRequired(e.target.checked)} />
              <span>Royalty Required</span>
            </label>
          </div>
          <textarea
            placeholder="Notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full border rounded px-3 py-2 mb-2"
            rows={3}
          />
          <div className="flex gap-2 mt-2">
            <button onClick={createPolicy} disabled={loading} className="bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700">Create Policy</button>
            <button onClick={updatePolicy} disabled={loading} className="bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700">Update Policy</button>
            <button onClick={revokePolicy} disabled={loading} className="bg-red-600 text-white py-2 px-4 rounded hover:bg-red-700">Revoke Policy</button>
          </div>
        </section>

        {/* Current Policy */}
        {policy && (
          <section className="mb-6 p-4 bg-white rounded shadow">
            <h2 className="text-lg font-medium mb-2">Current Policy</h2>
            <table className="w-full text-sm">
              <tbody>
                <tr><td className="font-medium py-1">Policy ID</td><td>{policy.id}</td></tr>
                <tr><td className="font-medium py-1">Subject ID</td><td>{policy.subjectId}</td></tr>
                <tr><td className="font-medium py-1">Resale</td><td>{policy.allowResale ? "✅ Yes" : "❌ No"}</td></tr>
                <tr><td className="font-medium py-1">Transfer</td><td>{policy.allowTransfer ? "✅ Yes" : "❌ No"}</td></tr>
                <tr><td className="font-medium py-1">Royalty Required</td><td>{policy.royaltyRequired ? "✅ Yes" : "❌ No"}</td></tr>
                <tr><td className="font-medium py-1">Status</td><td>{policy.revoked ? "Revoked" : "Active"}</td></tr>
                <tr><td className="font-medium py-1">Version</td><td>{policy.version ?? "1"}</td></tr>
                <tr><td className="font-medium py-1">Created</td><td>{new Date(policy.createdAt).toLocaleString()}</td></tr>
              </tbody>
            </table>
          </section>
        )}

        {/* Permission Testing */}
        <section className="mb-6 p-4 bg-white rounded shadow">
          <h2 className="text-lg font-medium mb-2">Permission Testing</h2>
          <div className="flex gap-2">
            <button onClick={() => checkPermission("resale")} disabled={loading} className="bg-indigo-600 text-white py-2 px-4 rounded hover:bg-indigo-700">Check Resale</button>
            <button onClick={() => checkPermission("transfer")} disabled={loading} className="bg-indigo-600 text-white py-2 px-4 rounded hover:bg-indigo-700">Check Transfer</button>
          </div>
        </section>

        {/* Enforcement Testing */}
        <section className="mb-6 p-4 bg-white rounded shadow">
          <h2 className="text-lg font-medium mb-2">Enforcement Testing</h2>
          <div className="flex gap-2">
            <button onClick={() => enforceAction("resale")} disabled={loading} className="bg-teal-600 text-white py-2 px-4 rounded hover:bg-teal-700">Test Resale</button>
            <button onClick={() => enforceAction("transfer")} disabled={loading} className="bg-teal-600 text-white py-2 px-4 rounded hover:bg-teal-700">Test Transfer</button>
          </div>
        </section>
      </div>
    </div>
  );
}
