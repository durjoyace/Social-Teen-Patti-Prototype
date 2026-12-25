import type { Circle, Night } from "../services/api";

// Work in the host's wall clock, so the weekly event keeps its hour across DST.
export function calendarEvent(circle: Circle, night: Night, now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: night.zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  const date = new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day));
  const offset = (night.day - date.getUTCDay() + 7) % 7;
  date.setUTCDate(
    date.getUTCDate() +
      (offset === 0 && night.time <= parts.hour + ":" + parts.minute
        ? 7
        : offset),
  );
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").slice(0, 15);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Teen Patti Social//Game Night//EN",
    "BEGIN:VEVENT",
    "UID:" + circle.id + "@teen-patti.social",
    "DTSTAMP:" + stamp(now) + "Z",
    "DTSTART;TZID=" +
      night.zone +
      ":" +
      stamp(date).slice(0, 8) +
      "T" +
      night.time.replace(":", "") +
      "00",
    "DURATION:PT1H",
    "RRULE:FREQ=WEEKLY",
    "SUMMARY:Teen Patti - " + circle.name,
    "URL:" + location.origin + "/",
    "BEGIN:VALARM",
    "TRIGGER:-PT30M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Game night starts in 30 minutes",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
