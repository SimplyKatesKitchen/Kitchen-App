import type { PopupEvent } from '../types';

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Parses human-friendly time strings like "9:00 AM", "1:30 pm", "14:00"
 * into { hours, minutes } (24-hour clock), or returns null if unparseable.
 */
function parseTimeLabel(raw?: string | null): { hours: number; minutes: number } | null {
  if (!raw || !raw.trim()) return null;
  const match = raw.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = match[2] ? Number(match[2]) : 0;
  const meridiem = match[3]?.toLowerCase();

  if (Number.isNaN(hours) || Number.isNaN(minutes) || minutes < 0 || minutes > 59) {
    return null;
  }

  if (meridiem === 'pm' && hours < 12) hours += 12;
  if (meridiem === 'am' && hours === 12) hours = 0;
  if (hours < 0 || hours > 23) return null;
  return { hours, minutes };
}

function formatUtcStamp(date: Date): string {
  return (
    date.getUTCFullYear().toString() +
    pad2(date.getUTCMonth() + 1) +
    pad2(date.getUTCDate()) +
    'T' +
    pad2(date.getUTCHours()) +
    pad2(date.getUTCMinutes()) +
    pad2(date.getUTCSeconds()) +
    'Z'
  );
}

function buildIcsContent(event: PopupEvent, businessName: string): string {
  const cleanDate = event.date.replace(/-/g, '');
  const startParsed = parseTimeLabel(event.startTime);
  const endParsed = parseTimeLabel(event.endTime);

  let dtStartLine: string;
  let dtEndLine: string;

  if (startParsed) {
    const startStamp = `${cleanDate}T${pad2(startParsed.hours)}${pad2(startParsed.minutes)}00`;
    let endHours = startParsed.hours + 2;
    let endMinutes = startParsed.minutes;
    if (endParsed) {
      endHours = endParsed.hours;
      endMinutes = endParsed.minutes;
    }
    if (endHours >= 24) {
      endHours = 23;
      endMinutes = 59;
    }
    const endStamp = `${cleanDate}T${pad2(endHours)}${pad2(endMinutes)}00`;
    dtStartLine = `DTSTART:${startStamp}`;
    dtEndLine = `DTEND:${endStamp}`;
  } else {
    // All-day event (DTEND is exclusive next day per RFC 5545)
    const [y, m, d] = event.date.split('-').map(Number);
    const nextDay = new Date(y, m - 1, d + 1);
    const nextDateStr =
      nextDay.getFullYear().toString() +
      pad2(nextDay.getMonth() + 1) +
      pad2(nextDay.getDate());
    dtStartLine = `DTSTART;VALUE=DATE:${cleanDate}`;
    dtEndLine = `DTEND;VALUE=DATE:${nextDateStr}`;
  }

  const locationParts = [event.locationName, event.locationAddress]
    .filter((p): p is string => Boolean(p && p.trim()))
    .join(', ');

  const summary = `${businessName}: ${event.title}`;
  const description = [
    event.description || `Join ${businessName} at ${event.locationName}.`,
    event.preorderEnabled ? 'Pop-up preordering is open in the Simply Kate’s app.' : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Simply Kates LLC//Kitchen App//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.id}@simplykates.app`,
    `DTSTAMP:${formatUtcStamp(new Date())}`,
    dtStartLine,
    dtEndLine,
    `SUMMARY:${escapeIcsText(summary)}`,
    locationParts ? `LOCATION:${escapeIcsText(locationParts)}` : '',
    `DESCRIPTION:${escapeIcsText(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);

  return `${lines.join('\r\n')}\r\n`;
}

export function downloadEventIcs(event: PopupEvent, businessName = "Simply Kate's"): void {
  const ics = buildIcsContent(event, businessName);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const slug = event.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${slug || 'simply-kates-event'}-${event.date}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
