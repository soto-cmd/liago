export const googleViews = { MONTH: "Mes", WEEK: "Semana", AGENDA: "Agenda" } as const;
export type GoogleView = keyof typeof googleViews;
export type GoogleSource = "ambos" | "eventos" | "adrian";
const groupPattern = /^[a-z0-9._%+\-]{1,150}@group\.calendar\.google\.com$/i;
const ownerPattern = /^[a-z0-9._%+\-]{1,64}@gmail\.com$/i;

export function studioGoogleEmbed(events: unknown, owner: unknown, source: GoogleSource, mode: GoogleView): string | null {
  if (!Object.hasOwn(googleViews,mode) || !["ambos", "eventos", "adrian"].includes(source)) return null;
  const sources = [
    { id: typeof events === "string" && groupPattern.test(events) ? events : null, source: "eventos", color: "#0b8043" },
    { id: typeof owner === "string" && ownerPattern.test(owner) ? owner : null, source: "adrian", color: "#1a73e8" },
  ];
  const picks = sources.filter(item => item.id && (source === "ambos" || source === item.source));
  if (!picks.length) return null;
  const params = new URLSearchParams({
    ctz: "America/Asuncion", hl: "es", mode, showTitle: "0", showPrint: "0", showCalendars: "0", wkst: "2",
    showNav: "1", showDate: "1", showTabs: "0", showTz: "0",
  });
  for (const {id,color} of picks) { params.append("src",id!); params.append("color",color); }
  return "https://calendar.google.com/calendar/embed?" + params.toString();
}
