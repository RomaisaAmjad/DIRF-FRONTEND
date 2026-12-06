import { NextRequest } from "next/server";
import { getMutationLedger } from "../../_lib/auditStore";
import { proxyAuditEndpoint } from "../../_lib/auditProxy";
import { paginateLocalArray } from "../../../lib/pagination";

export async function GET(request: NextRequest) {
  return proxyAuditEndpoint(
    request,
    "/api/audit-log/data-access",
    (consentId, page, limit) => {
      const allMutations = getMutationLedger();
      const filtered = consentId
        ? allMutations.filter((entry) => entry.recordId === consentId)
        : allMutations;
      const paged = paginateLocalArray(filtered, page, limit);

      return {
        count: paged.items.length,
        total: paged.total,
        pagination: paged.pagination,
        consentId,
        logs: paged.items,
      };
    },
    "Audit mutation",
  );
}
