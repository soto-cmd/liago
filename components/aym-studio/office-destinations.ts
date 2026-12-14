// Fixed internal destinations only. Never accept a redirect or tenant from a form.
const destination = {
  customers: "/app/customers",
  quotations: "/app/quotations",
  new_quote: "/app/quotations?tab=nueva",
  receipts: "/app/payments",
  new_receipt: "/app/sales?new=1",
} as const;

export function studioOfficeDestination(value: unknown) {
  if (typeof value !== "string" || !Object.hasOwn(destination, value)) return null;
  return destination[value as keyof typeof destination];
}

export function parseStudioClientFilters(q: unknown, page: unknown) {
  const term = typeof q === "string" ? q.trim().replace(/[%_\\*]/g, "").slice(0, 100) : "";
  const n = typeof page === "string" && /^\d{1,4}$/.test(page) ? Number(page) : 1;
  return { term, page: Math.min(Math.max(n, 1), 200) };
}
