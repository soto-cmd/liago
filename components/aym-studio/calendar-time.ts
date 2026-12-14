export const STUDIO_ADMIN = "/estudio-fotografico/admin";

export function studioToday(now = new Date()) {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Asuncion", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const part = (key: string) => p.find((x) => x.type === key)?.value || "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function validWallTime(value: string) {
  if (!/^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return false;
  const check = new Date(value + ":00Z");
  return Number.isFinite(+check) && check.toISOString().slice(0, 16) === value;
}

export function studioMonth(value: unknown, today = studioToday()) {
  const key = typeof value === "string" && /^20\d{2}-(0[1-9]|1[0-2])$/.test(value) ? value : today.slice(0, 7);
  const y = Number(key.slice(0, 4)), m = Number(key.slice(5, 7)) - 1;
  const at = (offset: number) => new Date(Date.UTC(y, m + offset, 1));
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const begin = at(0), end = at(1);
  const offset = (begin.getUTCDay() + 6) % 7;
  const count = Math.round((+end - +begin) / 86400000);
  const slots = Array.from({ length: Math.ceil((count + offset) / 7) * 7 }, (_, i) => {
    const n = i - offset + 1;
    return n < 1 || n > count ? null : iso(new Date(Date.UTC(y, m, n)));
  });
  return { key, start: iso(begin), end: iso(end), prev: iso(at(-1)).slice(0, 7), next: iso(end).slice(0, 7), slots,
    label: new Intl.DateTimeFormat("es-PY", { month: "long", year: "numeric", timeZone: "UTC" }).format(begin) };
}

export function clockLabel(value: string) { return value.slice(11, 16); }
export function dateLabel(value: string) {
  return new Intl.DateTimeFormat("es-PY", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })
    .format(new Date(value.slice(0, 10) + "T12:00:00Z"));
}

export const STUDIO_MANAGEMENT = STUDIO_ADMIN + "/administracion";
