# Changelog

## v1.5.3 - Quick Resolve retries and background tabs

- Try Continue immediately. When F95 asks for another attempt or returns the waiting form, honor its declared delay and retry once with the fresh form.
- Open resolved destinations in a background tab so the F95 thread keeps focus.

## v1.5.2 - Datanodes free-download update

- Target Datanodes' free-download button instead of the premium lane, and wait five seconds after clicking before download feedback or optional self-close.

## v1.5.0 - Quick Resolve returns

- Restore red Resolve buttons with a core-independent GET/POST flow, enabled by default and configurable in the core add-on panel.
- Open destinations in a new tab and turn successful controls into green Resolved links. Normal links remain unchanged and verification stays manual.

Approve the new GM.openInTab permission when updating.

## v1.4.1 - hCaptcha verification

- Prevent premature Continue clicks on F95 download pages requiring hCaptcha; leave verification and continuation to the user. Thanks to EndzE for the fix.

## v1.4.0 - New host support and automation engine improvements

- Add qu.ax and Akirabox support.
- Simplify and optimize the automation engine: consolidate host metadata and shared tools, reduce redundant scanning, and improve cancellation and cleanup.

## v1.3.0 - The fall of managed downloads and the new F95 download page

- Adapt to F95's new download page: optionally skip its countdown with one native Continue click after a 250ms delay. This intermediate page never self-closes.
- Managed f95zone downlaoads are now deprecated. Now the addon exist only on standalone mode the core role is just to change addon configuration and skip the new masked page.
- Retire old masked-link resolving, CAPTCHA fallback, Resolve/Direct DL buttons and origin-controlled download tabs. Keep the existing script name and storage identity.
- Show best-effort generic host feedback in a focused F95 tab with core. Download initiation is not proof that a file finished saving.
- Existing policy upgrades need one ordinary F95 page visit with core to refresh saved settings. Unsupported host routes, including Pixeldrain lists, remain manual.

Note : The addon will no longer support managed downloads for f95zone. If some day i figure it out simplest way to do it, i will add it back. For now, the addon will only support standalone mode for direct downloads. Hey, at least now the addon is half of its original size and complexity, so it should be easier to maintain and less likely to break with future F95 changes.

## v1.2.4 - Shared core readiness

- Retry core readiness for up to 10 seconds instead of losing startup when the initial ping arrives before core is ready. Ping starts are spaced 750 ms apart, with a 500-ms per-attempt timeout.
- Use the shared bounded readiness helper; normal API action timeouts and add-on behavior remain unchanged.

## v1.2.3 - CAPTCHA and download reliability

- Extended the shared core handshake wait to 5 seconds for slow pages and verbose development builds; normal API action timeouts are unchanged.
- Rendered each CAPTCHA operation into its own element and removed that element when the operation ends or the controller is disposed, allowing repeated CAPTCHA challenges on the same page.
- Restricted resolved download links to HTTP(S) URLs, URL-encoded CAPTCHA tokens in resolution requests, and hardened masked-page error rendering, timeout handling, and operation completion.
- Removed the ineffective Datanodes timer patch.

# v1.2.1 - Gofile update

- Update Gofile automation with its new ui.

## v1.2.0 - Expanded standalone host automation

- Run approved download-host automation automatically when F95UE core is not
  available, without changing the user's saved core-managed preference.
- Expand standalone automation across Buzzheavier/Bzzhr, Gofile, Google Drive,
  KrakenFiles, MixDrop, UploadHaven, UploadNow, Pixeldrain, Datanodes, DelaFil,
  download.gg, Vik1ngFile/VikingFile, MediaFire, and Workupload.
- Preserve exact route checks, one-shot guards, challenge recovery, and staged
  continuation ownership while keeping standalone outcomes local.
- Improve Google Drive confirmation handling and continuation recovery for
  Datanodes, VikingFile, and Workupload.
- Centralize exact host aliases and shared host/path classification without
  changing host-specific automation behavior.

## v1.1.3 - Buzzheavier download button fix

- Support the new signed `download-btn gay-button` HTMX action used by
  Buzzheavier and Bzzhr.
- Wait for the dynamically rendered `.download-row` primary action and exclude
  alternate mirror and preview HTMX links.
- Trigger the host-owned action exactly once instead of prefetching its signed
  endpoint before the click.
- Make the shared click helper prefer each element's own `click()` method so
  page-owned behavior runs correctly across userscript realm boundaries.

## v1.1.2 - Limited standalone automation

- Allow approved download-host routes to automate when standalone policy
  permits it, while keeping exact managed requests authoritative.
- Keep standalone outcomes local: no origin signal, managed close, or managed
  request mutation.
- Let `/masked/*` resolve without core through bare navigation; thread Resolve
  buttons remain core-owned.
- Guard masked resolution as one abortable operation with bounded captcha
  readiness, one retry, validation, and late-commit cleanup.
- Preserve both saved preferences through probing, recovery, and expiry.

## v1.1.1 - vik1ngfile bugfix

- Fixed vik1ngfile direct-download flow.

## v1.1.0 - Expand and stabilize direct-download support

- Add DelaFil, download.gg, Google Drive, KrakenFiles, MixDrop, UploadHaven,
  UploadNow, and Vik1ngFile/VikingFile support.
- Restore the masked-page reCAPTCHA fallback.
- Isolate simultaneous downloads by request and preserve exact ownership
  through host redirects that remove add-on markers.
- Pause and resume supported host automation around Cloudflare verification.
- Report success, failure, challenges, and manual-action requirements to the
  originating F95 tab through core-owned notifications.
- Replace ineffective download detection with configurable post-trigger
  managed-tab closing and host-specific settling delays.
- Keep Google Drive and download.gg URLs clean while retaining request identity.
- Improve Datanodes redirect recovery and refuse ambiguous multi-request
  matches safely.

## v1.0.0 - Separate core and standalone runtime contexts

- Classify matched routes as F95 core, external standalone, or unsupported before bootstrap.
- Keep external download-host automation independent from core registration and core API events.
- Move F95 composition, the core adaptor, and route/cross-host repositories into explicit ownership boundaries.
- Preserve already-open external download flows after an F95-side disable; disabling prevents new F95 handoffs but does not remotely cancel a host tab that already owns a request.
- Preserve all userscript matches, grants, storage keys, route fields, selectors, and timing constants.

## v0.3.44 - Improve Workupload and Datanodes download handling

- Treat Workupload `/start/*` pages as a successful download handoff instead of a detector failure.
- Add managed tab closing for download-host tabs opened with `GM_openInTab`, with `window.close()` kept as a fallback.
- Replace the staged Datanodes flow with an opportunistic frame-budgeted scanner that clicks the best visible download action.
- Wait briefly after confirmed downloads before closing host tabs, giving browser dialogs and download managers time to attach.

## v0.3.39 - Improve Datanodes reliability and parallel direct-download handling

- Share host DOM helpers across direct-download hosts.
- Add parallel direct-download handling for Datanodes and other hosts that support multiple download buttons on the same page, so when multiple process download buttons are clicked, the add-on will handle them in parallel.

## v0.3.29 - Add Workupload support

- Add Workupload direct-download routing for `workupload.com/file/*` pages.
- Preserve add-on automation markers when moving from Workupload file pages to `/start/*`.
- Leave Workupload start pages open and warn the user when the download cannot be confirmed before timeout.

## v0.3.26 - Park Vik1ngFile host research

- Remove Vik1ngFile from active host metadata, userscript matches, settings, and public supported-host docs.
- Keep the Vik1ngFile host source parked for future research, because the current host flow is gated by Cloudflare human verification and should not be advertised as supported automation.

## v0.3.23 - Centralize supported host metadata

- Add a supported-host metadata registry for canonical host matching, setting defaults, and settings UI rows.
- Move direct-download host handler wiring into a host handler registry.
- Stop hardcoding supported host branches in main settings, download-page detection, and direct-download routing.

## v0.3.22 - Share host DOM helpers

- Move repeated host text and element-state helpers into `src/hosts/shared/dom.js`.
- Reuse the shared helpers in Datanodes and Vik1ngFile host handlers.

## v0.3.21 - Adopt Vik1ngFile host support

- Add `vik1ngfile.site/f/*` direct-download automation behind its own host toggle.
- Add extra MediaFire fallback selectors from the reference downloader script.
- Keep MediaFire folder-page UI out of the add-on because folder picking is separate from masked/direct host automation.

## v0.3.20 - Fix direct download and part ways with core for toast

- Add Buzzheavier short-domain support for `bzzhr.to`.
- Rework direct-download notifications. It now uses this add-on own GM storage event bus and only asks core for local toast display on F95 pages.
- Send direct-download success/failure toasts back to the originating F95 tab instead of relying on download host pages to update core status.
- Reinforce Datanodes flow again. The main problem was the first step silently failing when the target element was not there yet; now it waits for page readiness and target buttons more carefully before continuing.

## v0.3.14 - Fix download detector

- Download detector now wont close tab when its not triggered by this addon.

## v0.3.12 - Fix delay config and improve download handling

- add download detector to close the tab after download is triggered.
- fix the delay config for auto close, now it should work as expected.
- fix datanodes steps to trigger download more reliably.

## v0.3.7 - confiureablee auto close

- remove unecessary toast call when this addon failing.
- add configureable auto close timing and increase the default auto close tab to 3500ms to avoid tab cosed too fast.

## v0.2.9 - more host support + bugfixes

- Added support for mediafire.com direct-download flow.
- Fix datanodes.to always gets triggered because of my mistake
- other code improvement for development and future maintenance

No core update required.

## v0.2.1 - Core Add-on API Update + Gofile Fix

- Migrated all host-page UI styles to core CSS registry (`ui.style.register` / `ui.style.unregister`).
- Transient download-flow UI is now routed through core slot and mount API; core owns DOM placement.
- Teardown now fully removes all route hooks, intervals, and observers on disable; no UI residue left on page transitions.
- Fixed Gofile automation: updated flow to work again with current Gofile page structure.
- Restored masked-link and direct-download flows across all supported host pages after API migration.

## v0.1.6 - Buzzheavier Automation Restored

- Restored Buzzheavier direct-download automation.
- Adds host-side handler that clicks native Download button directly.
- Adds failure warning paths for missing button, bad endpoint, and unavailable file.
- Adds root and wildcard Buzzheavier userscript matches.
- Keeps tab auto-close behavior when download is successfully triggered.

## v0.1.0 - Initial Release

- First public add-on release.
- Combines masked-link resolver and direct-download routing in one add-on.
- Includes host flows for Gofile, Pixeldrain, and Datanodes.
- Adds page-aware automation gate and direct-download safety messaging.
- Adds settings for host package toggles in Add-ons panel.
