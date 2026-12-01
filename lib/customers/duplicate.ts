import type { requireActiveOrganization } from "@/lib/organizations/active-organization";

type Client = Awaited<ReturnType<typeof requireActiveOrganization>>["supabase"];

export function normalizeCustomerIdentity(value: string) {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase("es");
}

export async function checkCustomerDuplicate(
  supabase: Client,
  organizationId: string,
  name: string,
  taxId: string | null,
  currentId?: string,
) {
  const pattern = name.trim().split(/\s+/).map(part => part.replace(/[%_\\]/g, ch => "\\" + ch)).join("%");
  const pageSize = 100;
  // Do not silently miss a duplicate when there are many similarly named contacts.
  for (let offset = 0; ; offset += pageSize) {
    let query = supabase.from("customers").select("id,name,tax_id")
      .eq("organization_id", organizationId).is("deleted_at", null).ilike("name", pattern);
    if (currentId) query = query.neq("id", currentId);
    const { data, error } = await query.order("id").range(offset, offset + pageSize - 1);
    if (error) return { duplicate: false, error: true };
    if (data?.some(c => normalizeCustomerIdentity(c.name) === normalizeCustomerIdentity(name)
      && (!taxId || !c.tax_id || normalizeCustomerIdentity(c.tax_id) === normalizeCustomerIdentity(taxId)))) {
      return { duplicate: true, error: false };
    }
    if (!data || data.length < pageSize) return { duplicate: false, error: false };
  }
}
