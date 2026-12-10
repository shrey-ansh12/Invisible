import { CharityEventResponse } from "./types";

/**
 * Escapes RFC 5545 text fields (`\`, `,`, `;`, newlines) so exported `.ics`
 * files open reliably across Google Calendar, Apple Calendar, and Outlook.
 */
function escapeIcsText(raw: string): string {
  return raw
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

/**
 * Parses `YYYY-MM-DD` + flexible `event_time` strings (`"10:00 AM"`, `"14:30"`,
 * etc.) into compact `YYYYMMDDTHHMMSS` (or `YYYYMMDD` all-day) start/end strings.
 */
function parseEventDateTime(
  eventDate: string,
  eventTime: string
): { start: string; end: string; isAllDay: boolean } | null {
  const dateMatch = eventDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!dateMatch) {
    return null;
  }

  const [, yyyy, mm, dd] = dateMatch;
  const compactDate = `${yyyy}${mm}${dd}`;

  const timeMatch = eventTime
    .trim()
    .match(/^(\d{1,2}):(\d{2})(?:\s*(am|pm))?$/i);

  if (!timeMatch) {
    return { start: compactDate, end: compactDate, isAllDay: true };
  }

  let hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);
  const meridiem = timeMatch[3]?.toLowerCase();

  if (meridiem === "pm" && hours < 12) hours += 12;
  if (meridiem === "am" && hours === 12) hours = 0;

  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return { start: compactDate, end: compactDate, isAllDay: true };
  }

  const pad = (n: number) => String(n).padStart(2, "0");
  const startLocal = `${compactDate}T${pad(hours)}${pad(minutes)}00`;

  // Default event block to 2 hours cleanly within valid clock bounds
  const endTotalMinutes = hours * 60 + minutes + 120;
  const endHours = Math.min(23, Math.floor(endTotalMinutes / 60));
  const endMinutes =
    endHours === 23 && Math.floor(endTotalMinutes / 60) >= 24
      ? 59
      : endTotalMinutes % 60;
  const endLocal = `${compactDate}T${pad(endHours)}${pad(endMinutes)}00`;

  return { start: startLocal, end: endLocal, isAllDay: false };
}

function buildIcsDateBlock(
  eventDate: string,
  eventTime: string
): { lines: string[] } {
  const parsed = parseEventDateTime(eventDate, eventTime);
  if (!parsed) {
    return { lines: [] };
  }
  if (parsed.isAllDay) {
    return {
      lines: [
        `DTSTART;VALUE=DATE:${parsed.start}`,
        `DTEND;VALUE=DATE:${parsed.end}`,
      ],
    };
  }
  return {
    lines: [`DTSTART:${parsed.start}`, `DTEND:${parsed.end}`],
  };
}

export interface CalendarEventInput {
  id: number;
  title: string;
  description?: string | null;
  event_date: string;
  event_time: string;
  location: string;
  cause: string;
  event_type: string;
  partner_ngo_name?: string | null;
}

/**
 * Generates an RFC 5545 `.ics` string for any Charity/Volunteering Event.
 */
export function buildEventIcsContent(event: CalendarEventInput): string {
  const { lines: dateLines } = buildIcsDateBlock(
    event.event_date,
    event.event_time
  );

  const nowStamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");

  const descParts = [
    `Cause: ${event.cause}`,
    `Type: ${event.event_type}`,
    `Scheduled time: ${event.event_time}`,
  ];
  if (event.partner_ngo_name) {
    descParts.push(`Partner organization: ${event.partner_ngo_name}`);
  }
  if (event.description) {
    descParts.push("", event.description);
  }

  const calLines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//INVISIBLE//Community Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:invisible-event-${event.id}@invisible.community`,
    `DTSTAMP:${nowStamp}`,
    ...dateLines,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `LOCATION:${escapeIcsText(event.location)}`,
    `DESCRIPTION:${escapeIcsText(descParts.join("\n"))}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `${calLines.join("\r\n")}\r\n`;
}

/**
 * Builds an optional Google Calendar template URL so users can save an event
 * without needing OAuth credentials or connecting their Google account.
 */
export function buildGoogleCalendarUrl(
  event: CharityEventResponse | CalendarEventInput
): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    location: event.location,
  });

  const parsed = parseEventDateTime(event.event_date, event.event_time);
  if (parsed) {
    params.set("dates", `${parsed.start}/${parsed.end}`);
  }

  const details = [
    `Cause: ${event.cause}`,
    `Type: ${event.event_type}`,
    `Scheduled time: ${event.event_time}`,
    event.partner_ngo_name
      ? `Partner organization: ${event.partner_ngo_name}`
      : null,
    event.description || null,
  ]
    .filter(Boolean)
    .join("\n");

  params.set("details", details);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Triggers a clean browser download for an event `.ics` calendar file.
 */
export function downloadEventIcs(
  event: CharityEventResponse | CalendarEventInput
): void {
  const content = buildEventIcsContent(event);
  const slug =
    event.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || `event-${event.id}`;

  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${slug}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
