export type PaginationMeta = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
};

export function buildScopedPaginatedUrl(
  basePath: string,
  {
    consentId,
    page = 1,
    limit = 10,
  }: {
    consentId?: string | null;
    page?: number;
    limit?: number;
  },
): string {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(limit));
  if (consentId && consentId.trim() !== "") {
    params.set("consentId", consentId.trim());
  }
  return `${basePath}?${params.toString()}`;
}

export function paginateLocalArray<T>(items: T[], page: number, limit: number) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * limit;
  const sliced = items.slice(start, start + limit);

  return {
    items: sliced,
    total,
    pagination: {
      total,
      page: safePage,
      limit,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPrevPage: safePage > 1,
    } satisfies PaginationMeta,
  };
}
