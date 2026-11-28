# Library deferred fixes

Reviewed against the current v1.5.2 source. The original report targeted v1.5.1.
No production fixes have been applied.

- [ ] **Clearing a personal rating preserves the old value.** Reproduced with
  the current `mergePersonalState()`: an explicit `personal.rating: null`
  leaves 4.5 intact. The full editor produces null for a blank rating. Preserve
  the distinction between an omitted rating and an explicit clear, and cover
  both editors.
- [ ] **Repeated version transitions can disappear from history.** Reproduced
  identical event IDs for the same transition at two different timestamps.
  `observeThreadFacts()` skips the history write if that ID already exists, so
  a rollback and rerelease can lose the second transition if the first event
  is still retained. Keep retries idempotent without merging separate occurrences.
- [ ] **HTML checks can discard a newly discovered version.** Reproduced that
  unknown → known does not count as a version change. In the HTML commit path,
  when no other facts, tags, or card metadata change, the observation returns
  the old record and the final write retains its old version. The Latest API
  commit separately merges the version, so this is not a blanket updater bug.
  Persist the discovery without necessarily adding an update notification.
- [ ] **Large JSON exports silently truncate.** Confirmed by tracing the export
  and core IndexedDB query paths. Records are capped at 10,000 and each
  500-record application page re-fetches and sorts the same capped result.
  Update and activity history are each fetched with a separate 10,000-event
  cap, before filtering to the exported records. Use database pagination and
  verify completeness past each boundary.
- [ ] **An updater write can clobber a concurrent personal edit.** Confirmed
  the non-atomic read/write window in source; not reproduced in a browser.
  The updater *does* read fresh before committing, but then writes the whole
  record, so an edit saved after that read can still be overwritten. Personal
  patches also read through the per-instance cache (15 seconds by default),
  making the reverse overwrite possible across tabs. Test both write orders
  with controlled interleaving before choosing a fix.
