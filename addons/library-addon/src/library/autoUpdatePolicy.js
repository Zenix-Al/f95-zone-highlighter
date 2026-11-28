export function getClaimJitter(jitterMs, random = Math.random) {
  const max = Math.max(0, Number(jitterMs || 0));
  return Math.min(max, Math.max(0, Math.floor(random() * (max + 1))));
}

export function getUpdateDelay(spacingMs, jitterMs, random = Math.random) {
  return Math.max(0, Number(spacingMs) || 0) + getClaimJitter(jitterMs, random);
}

export function getFailureDelay(intervalMs, consecutiveFailures) {
  const interval = Math.max(60_000, Number(intervalMs || 0));
  const failures = Math.max(1, Number(consecutiveFailures || 1));
  return interval * 2 ** Math.min(5, failures);
}

export const MAX_DURABLE_RETRY_ATTEMPTS = 3;

// A challenge or rate limit applies to every thread, so the whole run stops
// instead of failing items one by one.
export const SITE_BLOCK_REASONS = new Set(["challenge_page", "rate_limited"]);
export const SITE_BLOCK_PAUSE_MS = 30 * 60_000;
export const getChallengePauseMs = (streak) => [5, 15, 30][Math.min(2, streak - 1)] * 60_000;

export function getDurableRetryDelay(attempts) {
  const count = Math.max(1, Number(attempts) || 1);
  return Math.min(60 * 60_000, 5 * 60_000 * 2 ** Math.min(10, count - 1));
}

export function isTerminalQueueFailure(reason, attempts) {
  return ["http_403", "http_404", "thread_not_found", "entry_not_found"].includes(reason) ||
    Number(attempts) >= MAX_DURABLE_RETRY_ATTEMPTS;
}

export function getLocalDayKey(timestamp = Date.now()) {
  const date = new Date(Number(timestamp));
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getNextLocalDayAt(timestamp = Date.now(), runHour = 0) {
  const date = new Date(Number(timestamp));
  if (Number.isNaN(date.getTime())) return 0;
  date.setHours(24 + Math.min(23, Math.max(0, Math.trunc(Number(runHour) || 0))), 0, 0, 0);
  return date.getTime();
}

export function getNextScheduledAt(now, intervalMs, runHour = 0) {
  const current = new Date(Number(now));
  const interval = Math.max(60_000, Number(intervalMs || 0));
  const hour = Math.min(23, Math.max(0, Math.trunc(Number(runHour) || 0)));
  const anchor = new Date(current);
  anchor.setHours(hour, 0, 0, 0);
  if (anchor.getTime() > current.getTime()) return anchor.getTime();
  const slots = Math.floor((current.getTime() - anchor.getTime()) / interval) + 1;
  return anchor.getTime() + slots * interval;
}

export function getNextCycleRunAt(cycle, timestamp, intervalMs, runHour = 0) {
  const scheduledFor = Number(cycle?.scheduledFor || cycle?.startedAt || cycle?.createdAt || timestamp);
  const nextSlot = getNextScheduledAt(scheduledFor, intervalMs, runHour);
  return nextSlot <= timestamp ? timestamp : nextSlot;
}
