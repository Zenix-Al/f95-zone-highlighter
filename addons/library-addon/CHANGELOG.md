# Changelog

## v1.5.2 - Search and browser-check cooldowns

- Exclude `for` from Latest API search terms.
- Back off for 5, 15, then 30 minutes on repeated Cloudflare challenges. A successful response resets that source's backoff; rate-limit handling is unchanged.

## v1.5.1 - Update check and search fixes

- Scale the daily-check ceiling with Library size and show the maximum beside Checks per day, without resetting consumed checks or raising the saved allowance automatically.
- Exclude “that” from Latest API search terms.

## v1.5.0 - Library new feature

- Added a Library-only book toggle beside Latest's Auto Refresh control, using the site's cards and the existing overlay, hover highlights, and Library status markers.
- Keep covers, screenshots, and other card metadata supplied by normal API checks. Older entries use placeholders until enriched, with no extra backfill requests or image-change history.
- New update history no longer records tag changes or stores historical tag lists. Current tags and existing history are preserved.
- Reload collection data on entry and show a changed hint after local edits or updater commits. Cards refresh on the next native redraw or toggle, without forcing extra requests after every write.

Note : not fully tested yet, please report any issues you encounter.

## v1.4.2 - Update check optimizations

- Optimized update check to pause if daily allowance is reached, only resume when allowance is reset and exceeded the configured Update hour.

## v1.4.1 - API search fixes

- Improved API searches by removing more unreliable search words and single-letter fragments while keeping numbers, including single digits.
- Omit empty title or creator filters. When both are empty, use thread HTML directly without spending an API request.

## v1.4.0 - Hybrid update checks

- Normal waiting, daily-limit waits, manual pauses and completed updates now leave activity buttons neutral. Yellow is reserved for an active site cooldown; live work stays green and updater failures stay red.
- Added optional Prefer Latest API for automatic and manual checks, with thread-ID matching and thread HTML fallback. It is off by default.
- Improved API searches with cleaned title/creator terms, whole-word 30-character limits, `%20` spaces and cache-busting to reduce ignored searches and unnecessary HTML fallbacks.
- Both check modes share an 80-request clock-hour API allowance across tabs. Failed API attempts count too. API cooldowns allow HTML fallback; HTML browser checks/rate limits pause both sources.
- Made the automatic daily budget strict: Checks per day stays within 1–150, with no Continue another batch or bonus allowance. Manual checks do not use this daily budget, but still share API limits, spacing and cooldowns.
- Increased minimum spacing to 15 seconds and fixed missing automatic jitter (normally 15–17 seconds between records, plus processing).
- Added API usage, cooldown and fallback details, plus the 20 most recent API/HTML errors in Copy diagnostics. New API errors include the title/developer and actual search terms for troubleshooting.
- Improved save reliability and restored the search text when reopening Library Manager.

Note : core v5.4.8 or above is required for its new api updater.

## v1.3.11 - Update pacing, daily allowance and activity indicators

- Fixed the current updater mistaking its own renewed lease for a previous process. no more "yep, there's lease" check only.
- Show Played this version when a known current version has no last-played version yet. acknowledgement and personal status remain independent.
- Fixed daily update allowance resetting when a completed cycle was replaced, including replacement by another tab.
- Show a gently pulsing green ring on Library's dock button and the Manager's Auto update button while the local updater works. Waiting/paused states use yellow; updater-level errors use red. Completed/idle states return to normal. Reduced-motion users get steady green.
- I notice the site enforce cloudflare browser checks that might affect the add-on's automatic update checks. To avoid this addon contributing to the problem, the addon min spacing time is 10s between checks, thank you for your understanding.

Note : this update is driven by cloudflare browser checks that being enforced on the site. also core v5.4.7 or above is required for the new pulsing colors on button during automatic update checks.

## v1.3.10 - Shared core readiness

- Retry core readiness for up to 10 seconds instead of losing startup when the initial ping arrives before core is ready. Ping starts are spaced 750 ms apart, with a 500-ms per-attempt timeout.
- Use the shared bounded readiness helper; normal API action timeouts and add-on behavior remain unchanged.

## v1.3.9 - Update-check and Manager reliability

- Extended the shared core handshake wait to 5 seconds for slow pages and verbose development builds; normal API action timeouts are unchanged.
- Detected browser-check bodies on HTTP 403/503 responses and rate limiting on HTTP 429. Manual batches stop, while automatic checks pause for 30 minutes without consuming the blocked item's attempt or daily allowance.
- Displayed browser-check/rate-limit pauses and their diagnostics in Auto Update, with a Retry now action after resolving the site block. Known follow-up: this action still needs worker-lease protection before clearing persisted block state.
- Treated equivalent demo-version labels as the same version during update checks, avoiding false update notices.
- Ignored private, missing, and error thread pages during visit-triggered observation so they cannot replace saved thread details.
- Reloaded records and My Rating when the Manager opens, including reopening an already-open Manager, and added a Refresh button for changes made in another tab.
- Improved automatic-update queue heartbeat recovery and retry accounting, and kept the scheduler running after a thrown check.
- Corrected cancelled-import counts and progress so successfully written batches remain reported; improved Manager refresh after import.

## v1.3.8 - Clearer Library bulk actions and import progress

- Replaced the unstyled import progress display and invisible bulk indicator with one styled progress dialog for import and bulk status, pin, auto-update, and remove actions.
- Added live record counts and a visible progress bar. Cancelling a bulk action stops between records while keeping changes already made.
- Improved bulk-action pacing under the core request limit and kept large import batches efficient.

## v1.3.6 - Latest status bridge and compact Full Edit histories

- Connected Library to the core Latest marker bridge, showing Saved, Backlog, Playing, Paused, Completed, or Dropped status on saved cards.
- Library status is enabled by default in the updated core, respects an explicitly disabled preference, and replaces the site's native watched icon while active.
- Made Recent updates and Recent activity independently collapsible, collapsed by default with entry counts, keeping personal fields and actions ahead of long histories.

Note : Requires the updated core v5.4.2 build for Latest markers; older cores continue to support Library's normal UI without this integration.

## v1.3.4 - Consistent library state and thread context

- Unified every user-initiated status change behind one activity-aware command, so inline Manager controls, Full Edit, bulk actions, and thread-page actions keep status history and transition timestamps consistent.
- Added immediate thread-title status chips for every Library status, including `Saved`, and kept them synchronized after saves, changes, imports, removals, and route changes.
- Separated unacknowledged-update and unplayed-current-version state: each now has its own indicator and action, so acknowledging an update never marks its version played.
- Prioritized the current saved thread at the top of the first Manager page without changing pins, persisted order, filters, or the selected sort.
- Preserved compatibility with existing Library records and import/export history.

## v1.3.3 - Automatic update retry scheduling

- Fixed failed update retries holding the entire automatic-update queue until their backoff expired, allowing other eligible records to continue processing.

## v1.3.2 - Responsive Library UI

- Aligned the Library Manager, Updates Inbox, and Auto Update dialog with the core Settings palette, controls, focus treatment, disabled states, and scrollbar styling.
- Kept the dense desktop Manager table while reflowing the same semantic rows into touch-friendly cards on mobile, with compact filters, reachable actions, stable pagination, and no document-level horizontal overflow down to 320px.
- Rebuilt the Updates Inbox around one bounded list scroller, direct safe thread links, responsive actions, and a footer that never obscures the final entry.
- Reworked Auto Update into a bounded dialog with one internal body scroller, responsive settings and activity sections, and live patches that preserve disclosure state, inputs, focus, and scroll position.
- Improved keyboard and touch access for menus, disclosures, notes, ratings, copy controls, selection, Full Edit stacking, and reduced-motion users.

## v1.3.1 - Import identity hardening

- Validated imported thread IDs and F95Zone thread URLs, rejecting malformed or mismatched identities before database writes.
- Kept malformed legacy rows visible but made their identity-bound links and actions inert instead of rendering unsafe attributes.
- Forwarded selected and filtered export scopes consistently through the manager API.

## v1.3.0 - Durable automatic updates and search fixes

- Replaced capped one-session updates with a durable IndexedDB queue that resumes after refresh, survives daily rollover, coordinates one worker across tabs, and recovers interrupted or retryable work.
- Added configurable checks per day, local scheduling, pause/resume, controlled extra batches, restart confirmation, live progress, bounded diagnostics, and safe legacy metadata/upgrade handling.
- Fixed advanced Library filters under every sort mode, including Title and Rating; added `rating>=4`, `public-rating>=4`, quoted values, `version:`, `prefix:`, `update:`, `check:`, and `has:progress` while retaining `score` as a personal-rating alias.
- Added `backlog` and `paused` status options and replaced the native search title tooltip with a visible hover/focus help panel.
- Improved dock mounting by retrying with a longer delay while waiting for slow core responses, so page controls mount reliably on slow connections.

## v1.2.2 - Update-check and dock reliability

- Improved dock mounting reliability when many tabs initialize at once by retrying until the core confirms the mount.
- Unified live and fetched thread-title parsing so automatic checks use the thread heading and exclude prefix, version, and developer labels.
- Fixed Retry failed now incorrectly moving the next scheduled automatic-update time.
- Limited update and activity history to the newest 20 entries per thread, including imported history, to prevent false detections from bloating the database.

## v1.2.1 - Dialog layout fixes

- Fixed Library Manager horizontal/vertical overflow and removed the unusable blank area exposed by the updated core dialog host.
- Fixed Full Edit and automatic-update settings sizing so each dialog owns its intended scroll area and action layout.

## v1.2.0 - Update inbox and bugfix

- Added a durable Updates inbox with an exact manager count, bounded newest-first pages, per-entry Edit and Acknowledge actions, and bounded Acknowledge all.
- Added one immediate in-memory update-detected toast per page session across manual, automatic, and opportunistic checks.
- Repaired Full Edit acknowledgement and played-version actions so canonical records, drafts, dialog identity, and stale-completion guards remain consistent.

## v1.1.0 - Personal Library and automatic updates

- Added automatic and manual update checks with configurable pacing, retry controls, live progress, and clear current/changed/failed states.
- Added personal ratings, played versions, progress notes, activity history, and per-thread version history to the themed Full Edit dialog.
- Added background thread observation while preserving personal fields, tags, prefixes, and other existing metadata.
- Improved the manager with keyset pagination, compact rows and controls, accurate page totals, and pinned entries ordered first.
- Added personal-status and new-version chips beside saved thread titles, backed by a bounded short-lived record cache.
- Upgraded Library exports with update and activity history while retaining compatibility with older imports.
- Coordinate background checks safely across tabs and prevent stale, duplicate, or interrupted work from committing.
- Fixed large update selections, failed-check retries, logged-out response detection, empty editor dates, and database marker writes.
- Safely upgrade released and development Library data to the new personal-library and pin-ordering schema.

## v1.0.1 - Restore manager reopening

- Fixed the Library dock button failing to reopen the manager after it was closed.
- Keep one lifecycle owner for the manager instead of replacing it and immediately invoking stale dialog cleanup.

## v1.0.0 - Canonical runtime ownership

- Moved registration, lifecycle, dock, manager, and cancellation ownership behind the canonical app/API/adaptor boundaries.
- Preserved the site-wide F95Zone scope and existing Library database, storage, legacy-record, and import/export contracts.
- Prevented disabled or superseded imports and manager work from committing late UI updates.

Note : require core v5.2.0 or above

## v0.3.52 - Improve UI lifecycle

- addon now retry when fail to attach ui.

## v0.3.51 - Improve UI lifecycle

- ui.close now wait core response for successful close.

## v0.3.50 - Import update and maintain codebase

- Updated the import process to use the new core import API which provides better feedback and error handling during import.
- Updated import flow to more robustly handle large imports, now importing is 100x faster and more reliable.
- Refactored the codebase to improve maintainability and readability, including better separation of concerns and more consistent coding style.

Note : core v4.19.18 or above Might be required for the new import API, but the old import method is still supported as a fallback.

## v0.3.44 - Import fix

- Fixed an issue with import function where not all threads were being imported due to throttle core api. Now added a delay ensure the core did not throttle the import process.
- Added an import dialog during importing to provide feedback and prevent user from closing the page during the import process.

## v0.3.36 - Inline Editing Refactor

- Removed the Details Editor panel and moved editing directly into the table.
- Change status in-place from the Status chip dropdown.
- Edit notes inline with auto-save (debounced) to keep things fast.
- Added a compact row actions menu (⋮) with Update (when on the same thread) and Remove.
- Developer chip now supports quick copy.

## v0.3.30 - hotfix

- Fix the get prefix function failed to recognize some prefixes such as Java.

## v0.3.28 - Thread Metadata + Better Table UI

- Fixed thread title parsing so the saved title no longer includes prefix labels (e.g. "RPGM", "Completed").
- Added Prefixes, Version, and Developer columns, rendered as compact chips for easier scanning.
- Tags are now rendered as chips and respect your core tag preferences/colors (preferred / excluded / marked).
- Added a Note column with a short preview + hover to read the full note.
- Added an Update button in the page dock so you can refresh a saved thread from the thread page without opening the manager.

Note : core v4.18.5 or above required for tag color support

## v0.3.10 - Toast and UI Improvements

- using createEl to create ui elements for better consistency and future maintainability.
- centralized toast calls and removal of redundant addon created showToast function in favor of core toast action for better consistency and styling across the UI.

## v0.2.2 - tinyupdate

- use `ui.confirm` from core instead of `window.confirm` for consistent dialog styling and behavior.

Note : core v4.17.0 or above required

## v0.2.1 - Core Add-on API Update

- Migrated dock and quick-action button rendering to core mount API (`ui.mount`); core now owns the DOM lifecycle.
- Migrated all inline style injection to core CSS registry (`ui.style.register` / `ui.style.unregister`).
- Library Manager dialog is now opened and closed via core dialog host; ESC, backdrop click, and focus trap are core-managed.
- Fixed dock button click detection using `event.composedPath()` to cross shadow DOM boundaries reliably.
- Prevented stale disable teardown from destroying a re-enabled add-on (core `cancelTeardown` race fix).
- Library dataset remains exclusively in IndexedDB; no library records are written to core config storage.
- Add-on disable/enable lifecycle no longer unbinds the command listener, keeping the add-on responsive after re-enable without a page reload.

## v0.1.0 - Initial Release

- First public add-on release.
- Adds thread library system with quick save and remove actions.
- Adds dedicated Library Manager modal for browsing and editing entries.
- Supports status, note, score, pinned state, tags, and version metadata.
- Adds import or export JSON flow for backup and migration.
- Supports bulk actions and advanced search filters in manager UI.
- Integrates with core add-on panel and page dock controls.
