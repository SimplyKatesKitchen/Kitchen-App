// Find the UTC instant of local midnight even on daylight-saving transitions.
export function pacificStart(now = new Date()) {
  const fmt = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const day = fmt.format(now);
  const utc = Date.parse(day + "T00:00:00Z");
  return new Date(
    utc + (fmt.format(new Date(utc + 7 * 3600000)) === day ? 7 : 8) * 3600000,
  );
}
export function capacity(count: number, reference: number) {
  const percent = (100 * count) / reference;
  return { percent: percent.toFixed(1), warning: percent >= 80 };
}
