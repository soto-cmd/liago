export const studioClientServices={fotografia:"Fotografía",informatica:"Informática",ingles:"Inglés"} as const;
export type ServiceKey=keyof typeof studioClientServices;
export const commercialOrgIds=["7369c304-d00d-4a13-bf59-3c9bb201bfef","905621ed-2cfa-48a0-8b9a-c381bf9faf65"] as const;
export type Profile={customer_id:string;services:ServiceKey[];birthday:string|null;children:string;source_date:string|null;source_date_kind:"evento"|"sin_verificar"|null;source_url:string|null};
export type DirectoryCustomer={id:string;name:string;organization_id:string;status:string;customer_code:string|null};
export function serviceFilters(value: unknown):ServiceKey[] {
  return [...new Set(Array.isArray(value)?value.filter((x): x is ServiceKey=>typeof x==="string"&&Object.hasOwn(studioClientServices,x)):[])];
}
export function dateOnly(value:string){
  if(!/^\d{4}-\d\d-\d\d$/.test(value)||value<"1900-01-01")return false;
  const d=new Date(value+"T00:00:00Z");
  return !Number.isNaN(+d)&&d.toISOString().slice(0,10)===value;
}
