// The current LiaGo A&M tenant, not a name/slug that another tenant can claim.
export const AYM_STUDIO_ORGANIZATION_ID = "7369c304-d00d-4a13-bf59-3c9bb201bfef";
export const AYM_STUDIO_PATH = "/estudio-fotografico";

export function isAymStudioOrganization(organizationId: string) {
  return organizationId === AYM_STUDIO_ORGANIZATION_ID;
}
