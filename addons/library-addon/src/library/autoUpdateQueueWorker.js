import { LIBRARY_MIN_UPDATE_SPACING_MS } from "../constants.js";
import { normalizeAutoUpdateConfig } from "./autoUpdateRepository.js";
import {
  getDurableRetryDelay,
  getUpdateDelay,
  getNextCycleRunAt,
  getLocalDayKey,
  getNextLocalDayAt,
  isTerminalQueueFailure,
  SITE_BLOCK_PAUSE_MS,
  getChallengePauseMs,
  SITE_BLOCK_REASONS,
} from "./autoUpdatePolicy.js";

function wait(ms, signal) {
  return new Promise((resolve) => {
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, Math.max(0, Number(ms) || 0));
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export function createAutoUpdateQueueWorker({
  repository,
  getRecord,
  checkRecords,
  commitResults,
  now = Date.now,
  random = Math.random,
  waitFor = wait,
  setIntervalFn = setInterval,
  clearIntervalFn = clearInterval,
}) {
  async function run({
    owner,
    config,
    signal = null,
    stillOwn = async () => true,
    renewOwnership = async () => true,
    onCycleChange = () => {},
  }) {
    config = { ...config, checksPerDay: normalizeAutoUpdateConfig(config, config.entryCount).checksPerDay };
    const spacingMs = Math.max(
      LIBRARY_MIN_UPDATE_SPACING_MS,
      Number.isFinite(Number(config.spacingMs)) ? Number(config.spacingMs) : LIBRARY_MIN_UPDATE_SPACING_MS,
    );
    let cycle = await repository.getCycle();
    if (!cycle) return { ok: false, reason: "cycle_missing" };
    if (cycle.status === "paused") return { ok: false, reason: "paused", cycle };
    if (cycle.status === "completed") return { ok: true, cycle };
    if (cycle.blockedUntil > now()) return { ok: true, cycle, waiting: true, reason: "site_blocked" };

    async function updateCycle(patch, options) {
      const result = await repository.putCycle({
        ...cycle,
        ...patch,
        updatedAt: now(),
      }, options);
      if (result?.ok) cycle = result.value;
      if (result?.ok) onCycleChange(cycle);
      return result;
    }

    async function owned(threadId = "") {
      return !signal?.aborted && Boolean(await stillOwn(threadId));
    }

    async function ownsClaim(item) {
      return await owned(item.threadId) &&
        repository.ownsQueueItem(item.id, owner, now());
    }

    if (!(await owned())) return { ok: false, reason: "lease_lost", cycle };
    await updateCycle({ status: "recovering" });
    const recovered = await repository.recoverStaleProcessing(cycle.cycleId, now());
    if (!recovered?.ok) return { ...recovered, cycle };

    // Reconcile retry rows written by older versions without deleting the cycle.
    // In particular, an access-denied row must not keep every future cycle waiting.
    let retryCursor = null;
    let repairedRetries = 0;
    do {
      if (!(await owned())) return { ok: false, reason: "lease_lost", cycle };
      const page = await repository.queryCycleItems({
        cycleId: cycle.cycleId,
        queueStatus: "retry",
        limit: 500,
        cursor: retryCursor,
      });
      if (!page?.ok) return { ...page, cycle };
      for (const { value: item } of page.items) {
        const terminal = isTerminalQueueFailure(item.lastErrorCode, item.attempts);
        const cappedAt = Number(item.lastAttemptAt || 0) + getDurableRetryDelay(item.attempts);
        if (!terminal && (!item.lastAttemptAt || item.nextAttemptAt <= cappedAt)) continue;
        if (!(await owned(item.threadId))) return { ok: false, reason: "lease_lost", cycle };
        const written = await repository.putQueueItem({
          ...item,
          status: terminal ? "failed" : "retry",
          nextAttemptAt: terminal ? 0 : cappedAt,
        });
        if (!written?.ok) return { ...written, cycle };
        repairedRetries += 1;
      }
      retryCursor = page.hasMore ? page.nextCursor : null;
    } while (retryCursor);
    if (repairedRetries) {
      const counts = await repository.getCycleStatusCounts(cycle.cycleId);
      if (!counts?.ok) return { ...counts, cycle };
      const updated = await updateCycle({
        retryPending: counts.counts.retry,
        failed: counts.counts.failed,
      });
      if (!updated?.ok) return { ...updated, cycle };
    }

    async function settleSkipped(item, reason) {
      const claimed = await repository.claimQueueItem(item, {
        owner,
        expiresAt: now() + config.leaseTtlMs,
      });
      if (!claimed?.ok) return claimed;
      const settled = await repository.settleQueueItem(claimed.value, {
        owner,
        status: "completed",
        completedAt: now(),
        lastErrorCode: reason,
      });
      if (!settled?.ok) return settled;
      return updateCycle({
        attempted: cycle.attempted + 1,
        completed: cycle.completed + 1,
        skipped: cycle.skipped + 1,
        currentThreadId: "",
        currentPosition: item.position,
      });
    }

    async function withHeartbeat(item, task) {
      let activeItem = item;
      let heartbeatBusy = false;
      let claimLost = false;
      const heartbeatMs = Math.max(5_000, Math.floor(config.leaseTtlMs / 3));
      const heartbeat = async () => {
        if (heartbeatBusy || signal?.aborted) return;
        heartbeatBusy = true;
        try {
          await renewOwnership(activeItem.threadId);
          const refreshed = await repository.renewQueueItemClaim(
            activeItem.id,
            owner,
            now() + config.leaseTtlMs,
          );
          if (refreshed?.ok) activeItem = refreshed.value;
          else claimLost = true;
        } catch {
          claimLost = true;
        } finally {
          heartbeatBusy = false;
        }
      };
      const timer = setIntervalFn(() => void heartbeat(), heartbeatMs);
      timer?.unref?.();
      try {
        const value = await task(() => activeItem);
        return { value, item: activeItem, claimLost };
      } finally {
        clearIntervalFn(timer);
      }
    }

    const initialDayKey = getLocalDayKey(now());
    const rolled = await repository.rolloverDailyAllowance(cycle, initialDayKey);
    if (!rolled?.ok) return { ...rolled, cycle };
    cycle = rolled.value;
    await updateCycle({ status: "running", checksPerDay: config.checksPerDay || cycle.checksPerDay });
    for (;;) {
      if (!(await owned())) {
        await updateCycle({ status: signal?.aborted ? "paused" : "waiting" });
        return { ok: false, reason: signal?.aborted ? "cancelled" : "lease_lost", cycle };
      }
      const next = await repository.getNextActionableItem(cycle.cycleId, now());
      if (!next?.ok) return { ...next, cycle };
      if (!next.item) {
        const counts = await repository.getCycleStatusCounts(cycle.cycleId);
        if (!counts?.ok) return { ...counts, cycle };
        const unfinished = counts.counts.pending + counts.counts.processing + counts.counts.retry;
        const status = unfinished === 0 ? "completed" : "waiting";
        const nextRunAt = status === "completed"
          ? getNextCycleRunAt(cycle, now(), config.intervalMs, config.runHour)
          : next.waitingForRetryAt || cycle.nextRunAt;
        const updated = await updateCycle({
          status,
          completedAt: status === "completed" ? now() : 0,
          retryPending: counts.counts.retry,
          failed: counts.counts.failed,
          currentThreadId: "",
          nextRunAt,
        });
        return updated?.ok
          ? { ok: true, cycle, waiting: status === "waiting" }
          : { ...updated, cycle };
      }

      const item = next.item;
      const record = await getRecord(item.threadId);
      if (!record) {
        const skipped = await settleSkipped(item, "entry_removed");
        if (!skipped?.ok) return { ...skipped, cycle };
        continue;
      }
      if (record.updateCheck?.enabled === false) {
        const skipped = await settleSkipped(item, "auto_update_disabled");
        if (!skipped?.ok) return { ...skipped, cycle };
        continue;
      }

      const dayKey = getLocalDayKey(now());
      if (cycle.dailyKey !== dayKey) {
        const daily = await repository.rolloverDailyAllowance(cycle, dayKey);
        if (!daily?.ok) return { ...daily, cycle };
        cycle = daily.value;
      }
      const consumesAllowance = item.attemptedDayKey !== dayKey;
      const dailyLimit = cycle.checksPerDay;
      if (consumesAllowance && cycle.dailyAttempted >= dailyLimit) {
        const waiting = await updateCycle({
          status: "waiting",
          currentThreadId: "",
          nextRunAt: getNextLocalDayAt(now(), config.runHour),
        });
        return waiting?.ok
          ? { ok: true, cycle, waiting: true, reason: "daily_allowance_exhausted" }
          : { ...waiting, cycle };
      }

      const claim = await repository.claimQueueItem(item, {
        owner,
        expiresAt: now() + config.leaseTtlMs,
        dailyKey: dayKey,
      });
      if (!claim?.ok) return { ...claim, cycle };
      const claimedCycle = await updateCycle({
        dailyAttempted: cycle.dailyAttempted + (consumesAllowance ? 1 : 0),
        currentThreadId: item.threadId,
        currentPosition: item.position,
      });
      if (!claimedCycle?.ok) return { ...claimedCycle, cycle };

      const checked = await withHeartbeat(claim.value, (getActiveItem) =>
        checkRecords([item.threadId], {
          signal,
          stillOwn: () => ownsClaim(getActiveItem()),
          updateConfig: config,
          spacingMs,
          jitterMs: config.jitterMs,
          timeoutMs: config.timeoutMs,
          retryLimit: config.retryLimit,
          maxRecords: 1,
        }),
      );
      const preview = checked.value;
      const activeClaim = checked.item;
      const check = preview?.results?.[0] || null;
      if (checked.claimLost || !(await ownsClaim(activeClaim))) {
        await updateCycle({ status: signal?.aborted ? "paused" : "waiting" });
        return { ok: false, reason: signal?.aborted ? "cancelled" : "lease_lost", cycle };
      }
      const latest = await getRecord(item.threadId);
      if (!latest || latest.updateCheck?.enabled === false) {
        const settled = await repository.settleQueueItem(activeClaim, {
          owner,
          status: "completed",
          completedAt: now(),
          attempts: claim.value.attempts + Math.max(0, Number(check?.attempts || 1) - 1),
          lastErrorCode: latest ? "auto_update_disabled" : "entry_removed",
        });
        if (!settled?.ok) return { ...settled, cycle };
        await updateCycle({
          attempted: cycle.attempted + 1,
          completed: cycle.completed + 1,
          skipped: cycle.skipped + 1,
          networkRetries: cycle.networkRetries + Math.max(0, Number(check?.attempts || 1) - 1),
          currentThreadId: "",
        });
        continue;
      }
      if (preview?.deferredReason) {
        const released = await repository.settleQueueItem({ ...activeClaim, attemptedDayKey: item.attemptedDayKey }, {
          owner, status: item.status, attempts: item.attempts, nextAttemptAt: item.nextAttemptAt,
          lastErrorCode: preview.deferredReason,
        });
        if (!released?.ok) return { ...released, cycle };
        const delayed = await updateCycle({
          status: "waiting", currentThreadId: "",
          dailyAttempted: Math.max(0, cycle.dailyAttempted - (consumesAllowance ? 1 : 0)),
          nextRunAt: Math.max(now() + 60000, Number(preview.retryAt) || 0),
          ...(preview.blockedReason ? { blockedUntil: preview.retryAt, blockedReason: preview.blockedReason } : {}),
        }, { allowDailyRefund: consumesAllowance });
        return delayed?.ok ? { ok: false, reason: preview.deferredReason, cycle, waiting: true } : { ...delayed, cycle };
      }
      if (!check) {
        await updateCycle({ status: "paused", currentThreadId: "" });
        return { ok: false, reason: "check_result_missing", cycle };
      }

      if (!(await ownsClaim(activeClaim))) {
        await updateCycle({ status: "waiting", currentThreadId: "" });
        return { ok: false, reason: "lease_lost", cycle };
      }

      if (!check.ok && SITE_BLOCK_REASONS.has(check.reason)) {
        // The thread was never checked, so the item goes back exactly as it was
        // claimed and the daily check it used is refunded.
        const released = await repository.settleQueueItem(
          { ...activeClaim, attemptedDayKey: item.attemptedDayKey },
          {
            owner,
            status: item.status,
            attempts: item.attempts,
            nextAttemptAt: item.nextAttemptAt,
            lastErrorCode: check.reason,
          },
        );
        if (!released?.ok) return { ...released, cycle };
        const challengeStreak = check.reason === "challenge_page"
          ? Math.min(3, (cycle.challengeStreak || 0) + 1)
          : cycle.challengeStreak;
        const blockedUntil = now() + (check.reason === "challenge_page"
          ? getChallengePauseMs(challengeStreak) : SITE_BLOCK_PAUSE_MS);
        const blocked = await updateCycle({
          status: "waiting",
          currentThreadId: "",
          dailyAttempted: Math.max(0, cycle.dailyAttempted - (consumesAllowance ? 1 : 0)),
          blockedUntil,
          blockedReason: check.reason,
          challengeStreak,
          nextRunAt: blockedUntil,
        }, { allowDailyRefund: consumesAllowance });
        return blocked?.ok
          ? { ok: true, cycle, waiting: true, reason: "site_blocked" }
          : { ...blocked, cycle };
      }
      const committed = await commitResults(preview, {
        shouldCancel: () => Boolean(signal?.aborted),
        stillOwn: () => ownsClaim(activeClaim),
        scheduleIntervalMs: config.intervalMs,
        nextCheckAt: cycle.nextRunAt,
      });
      if (signal?.aborted || committed?.cancelled || !(await owned(item.threadId))) {
        await updateCycle({ status: "paused", currentThreadId: "" });
        return { ok: false, reason: "cancelled", cycle };
      }

      if (check.ok && (committed?.ok === false || Number(committed?.failed) > 0)) {
        const released = await repository.settleQueueItem(activeClaim, {
          owner, status: "retry", attempts: claim.value.attempts,
          nextAttemptAt: now() + getDurableRetryDelay(claim.value.attempts), lastErrorCode: "commit_failed",
        });
        if (!released?.ok) return { ...released, cycle };
        await updateCycle({ status: "waiting", currentThreadId: "", nextRunAt: now() + 60000,
          retryPending: cycle.retryPending + (item.status === "retry" ? 0 : 1) });
        return { ok: false, reason: "commit_failed", cycle, waiting: true };
      }

      const requestAttempts = Math.max(1, Number(check.attempts || 1));
      const totalAttempts = claim.value.attempts + requestAttempts - 1;
      const wasRetry = item.status === "retry";
      if (!check.ok) {
        const terminal = isTerminalQueueFailure(check.reason, totalAttempts);
        const settled = await repository.settleQueueItem(activeClaim, {
          owner,
          status: terminal ? "failed" : "retry",
          attempts: totalAttempts,
          nextAttemptAt: terminal
            ? 0
            : now() + getDurableRetryDelay(totalAttempts),
          lastErrorCode: check.reason || "unknown_error",
        });
        if (!settled?.ok) return { ...settled, cycle };
        await updateCycle({
          attempted: cycle.attempted + 1,
          failed: cycle.failed + (terminal ? 1 : 0),
          retryPending: Math.max(
            0,
            cycle.retryPending + (terminal ? (wasRetry ? -1 : 0) : (wasRetry ? 0 : 1)),
          ),
          networkRetries: cycle.networkRetries + requestAttempts - 1,
          currentThreadId: "",
        });
      } else {
        const settled = await repository.settleQueueItem(activeClaim, {
          owner,
          status: "completed",
          completedAt: now(),
          attempts: totalAttempts,
          lastErrorCode: "",
        });
        if (!settled?.ok) return { ...settled, cycle };
        await updateCycle({
          challengeStreak: 0,
          attempted: cycle.attempted + 1,
          completed: cycle.completed + 1,
          current: cycle.current + Number(committed.current || 0),
          changed: cycle.changed + Number(committed.changed || 0),
          retryPending: Math.max(0, cycle.retryPending - (wasRetry ? 1 : 0)),
          networkRetries: cycle.networkRetries + requestAttempts - 1,
          currentThreadId: "",
        });
      }
      await renewOwnership(item.threadId);
      await waitFor(getUpdateDelay(spacingMs, config.jitterMs, random), signal);
    }
  }

  return { run };
}
