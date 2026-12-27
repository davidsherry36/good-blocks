import type { Block, Timer } from "./types";

export function blockDurationMs(block: Pick<Block, "startedAt" | "endedAt" | "pauseMs">): number {
  const start = new Date(block.startedAt).getTime();
  const end = new Date(block.endedAt).getTime();
  return Math.max(0, end - start - (block.pauseMs || 0));
}

export function timerElapsedMs(timer: Timer, now: number): number {
  const start = new Date(timer.startedAt).getTime();
  const end = timer.pausedAt ? new Date(timer.pausedAt).getTime() : now;
  return Math.max(0, end - start - timer.accumulatedPauseMs);
}

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  if (h > 0) return `${h}:${mm}:${ss}`;
  return `${mm}:${ss}`;
}

export function formatClockHms(ms: number): { hours: string; minutes: string; seconds: string } {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return {
    hours: String(h).padStart(2, "0"),
    minutes: String(m).padStart(2, "0"),
    seconds: String(s).padStart(2, "0"),
  };
}

export function formatDuration(ms: number): string {
  if (ms <= 0) return "0m";
  const totalMin = Math.round(ms / 60000);
  if (totalMin < 1) return "<1m";
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function startOfWeek(date: Date): Date {
  const day = startOfDay(date);
  const weekday = day.getDay();
  const diff = weekday === 0 ? 6 : weekday - 1;
  return addDays(day, -diff);
}

export function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function zonedDayKey(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "1970";
  const month = parts.find((part) => part.type === "month")?.value ?? "01";
  const day = parts.find((part) => part.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

function zoneOffsetMs(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? "0");
  const asUtc = Date.UTC(value("year"), value("month") - 1, value("day"), value("hour") % 24, value("minute"), value("second"));
  return asUtc - date.getTime();
}

export function zonedLocalTime(timeZone: string, now: Date, dayOffset: number, hour: number, minute: number): Date {
  const [year, month, day] = zonedDayKey(now, timeZone).split("-").map(Number);
  const utcGuess = Date.UTC(year!, month! - 1, day! + dayOffset, hour, minute, 0);
  const offset = zoneOffsetMs(new Date(utcGuess), timeZone);
  return new Date(utcGuess - offset);
}

export function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDayKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function formatBannerDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", { weekday: "long", month: "short", day: "numeric" }).format(date);
}

export function formatShortDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
}

export function formatWeekRange(start: Date): string {
  const end = addDays(start, 6);
  const sameMonth = start.getMonth() === end.getMonth();
  const left = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(start);
  const right = sameMonth
    ? String(end.getDate())
    : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(end);
  return `${left} – ${right}`;
}

export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(date);
}

export function formatStartLabel(date: Date, now = new Date()): string {
  const time = formatTime(date);
  if (sameDay(date, now)) return `Today, ${time}`;
  const yesterday = addDays(startOfDay(now), -1);
  if (sameDay(date, yesterday)) return `Yesterday, ${time}`;
  const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
  return `${day}, ${time}`;
}

export function formatStartedAgo(startedAt: Date, now = new Date()): string {
  const minutes = Math.max(0, Math.round((now.getTime() - startedAt.getTime()) / 60_000));
  if (minutes < 1) return "Started just now";
  if (minutes === 1) return "Started 1 min ago";
  if (minutes < 60) return `Started ${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (rest === 0) return hours === 1 ? "Started 1 hr ago" : `Started ${hours} hr ago`;
  return hours === 1 ? `Started 1 hr ${rest} min ago` : `Started ${hours} hr ${rest} min ago`;
}

export function clampTimerStart(startedAt: Date, now: Date, pausedAt?: Date | null): Date {
  const limit = pausedAt && pausedAt.getTime() < now.getTime() ? pausedAt : now;
  const earliest = new Date(limit.getTime() - 24 * 60 * 60_000);
  if (startedAt.getTime() > limit.getTime()) return new Date(limit);
  if (startedAt.getTime() < earliest.getTime()) return earliest;
  return startedAt;
}

export function toDateTimeLocal(date: Date): string {
  return `${toDateInput(date)}T${toTimeInput(date)}`;
}

export function fromDateTimeLocal(value: string): Date | null {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(value);
  if (!match) return null;
  return combineLocal(match[1]!, match[2]!);
}

export function durationMinutesBetween(start: Date, end: Date): number {
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000));
}

export function formatRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const startText = formatTime(start);
  const endText = formatTime(end);
  const startPeriod = startText.slice(-2);
  const endPeriod = endText.slice(-2);
  if (startPeriod === endPeriod && sameDay(start, end)) {
    return `${startText.replace(/\s?[AP]M$/, "")}–${endText}`;
  }
  if (!sameDay(start, end)) return `${startText} – ${formatShortDate(end)} ${endText}`;
  return `${startText} – ${endText}`;
}

export function calendarDaysAgo(from: Date, to: Date): number {
  const a = startOfDay(from).getTime();
  const b = startOfDay(to).getTime();
  return Math.round((b - a) / 86400000);
}

export function lastDoneLabel(last: Date | null, now: Date): string {
  if (!last) return "Not logged yet";
  const days = calendarDaysAgo(last, now);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${days}d ago`;
}

export function formatSinceLast(last: Date | null, now: Date): string {
  if (!last) return "";
  const minutes = Math.max(0, Math.round((now.getTime() - last.getTime()) / 60_000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24 && sameDay(last, now)) return `${hours}h ago`;
  if (calendarDaysAgo(last, now) === 1) return "Yesterday";
  const days = calendarDaysAgo(last, now);
  if (days < 7) return `${days}d ago`;
  return formatShortDate(last);
}

export function tileLastLabel(opts: {
  running: boolean;
  paused: boolean;
  lastStartedAt: string | null;
  todayMs: number;
  now: Date;
}): string {
  if (opts.running) return opts.paused ? "Paused" : "Running now";
  if (!opts.lastStartedAt) return "Not logged yet";
  const last = new Date(opts.lastStartedAt);
  if (sameDay(last, opts.now) || opts.todayMs > 0) return `Today · ${formatDuration(opts.todayMs)}`;
  const days = calendarDaysAgo(last, opts.now);
  if (days === 1) return "Last: 1d ago";
  return `Last: ${days}d ago`;
}

export function toDateInput(date: Date): string {
  return dayKey(date);
}

export function toTimeInput(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function combineLocal(dateValue: string, timeValue: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue) || !/^\d{2}:\d{2}$/.test(timeValue)) return null;
  const [y, m, d] = dateValue.split("-").map(Number);
  const [hh, mm] = timeValue.split(":").map(Number);
  const date = new Date(y, m - 1, d, hh, mm, 0, 0);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

export function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
}

export function zonedParts(date: Date, timeZone: string) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const map = Object.fromEntries(fmt.formatToParts(date).map((part) => [part.type, part.value]));
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour),
    minute: Number(map.minute),
    second: Number(map.second),
  };
}

export function zonedLocalToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string,
): Date {
  const wanted = Date.UTC(year, month - 1, day, hour, minute, 0);
  let utc = wanted;
  for (let i = 0; i < 3; i += 1) {
    const parts = zonedParts(new Date(utc), timeZone);
    const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
    utc += wanted - asUtc;
  }
  return new Date(utc);
}

export function addCalendarDays(year: number, month: number, day: number, delta: number) {
  const date = new Date(Date.UTC(year, month - 1, day + delta));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}
