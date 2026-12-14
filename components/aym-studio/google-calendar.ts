export function studioGoogleEmbed(calendarId: unknown, compact = false): string | null {
  if (typeof calendarId !== "string" || !/^[a-z0-9._%+\-]{1,150}@group\.calendar\.google\.com$/i.test(calendarId)) return null;
  const params = new URLSearchParams({
    src: calendarId, ctz: "America/Asuncion", hl: "es",
    mode: compact ? "AGENDA" : "MONTH", showTitle: "0", showPrint: "0", showCalendars: "0", wkst: "2",
  });
  return "https://calendar.google.com/calendar/embed?" + params.toString();
}
