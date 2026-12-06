import { NextRequest } from "next/server";
import { getAuditLedger, verifyAuditLedger } from "../_lib/auditStore";
import { proxyAuditEndpoint } from "../_lib/auditProxy";
import { paginateLocalArray } from "../../lib/pagination";

export async function GET(request: NextRequest) {
  return proxyAuditEndpoint(
    request,
    "/api/audit-log",
    (consentId, page, limit) => {
      const allLogs = getAuditLedger();
      const filtered = consentId
        ? allLogs.filter((entry) => entry.entityId === consentId)
        : allLogs;
      const ordered = [...filtered].reverse();
      const paged = paginateLocalArray(ordered, page, limit);

      return {
        count: paged.items.length,
        total: paged.total,
        pagination: paged.pagination,
        consentId,
        ...verifyAuditLedger(allLogs),
        logs: paged.items,
      };
    },
    "Audit",
  );
}
