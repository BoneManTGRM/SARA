# AS-3 · SARA Studio skyline and agent evidence

Local Genome Lab candidate on `codex/sara-skyline` from f5bd30b. Improve
the existing workflow so the owner can both see and inspect the work
without searching a separate report. Preserve the authenticated boundary,
the original Deck, the real CR-1 receipt and the read-only preview.

## Mandatory local acceptance checks

1. Network depicts work in motion, including simultaneous agents and visible
   handoffs. Timing is illustrative. Idle agents cannot claim work. Preserve
   Deck, pause, seek, speed, looping, reduced motion and selection.
2. Tapping any agent exposes the role's actual results or an explicit standby
   state. File links lead to the right entry. Switching between parallel
   agents works. Dismissal, a new selection and focus return remain usable.
3. An owner can find files and suggested tests in the report, isolate manual
   work and recover from empty results. Search never mutates the source.
4. Private results stay inside owner access. Repeated taps make no new jobs
   or network requests. Reject corrupt responses, clear on logout and verify
   no duplicate external actions on the real workflow.
5. Pass focused checks on desktop and narrow touch layouts. Inspect captured
   motion and measure redraws. Run the repository gate separately. Stay local,
   with no new services, dependencies, deployment or site routing changes.

## Use the studio

Tap the caption to hold the current frame and inspect its evidence. Tap a
robot, an agent card or an event to jump straight to that handoff. The
inspector arrows step through individual receipts, including Nova and Atlas
separately. Close the panel with its X or Escape. Playback stays paused
until you press Play. The transport arrows move between work phases.
Parallel work shares a single two-color section of the playback bar.
Switch to Deck to follow the same review in the original workshop.

Nova shows changed files. Atlas shows the suggested tests linked to their
files. Select a row to open that exact report entry. Search the report by
path, test or review area, or choose Manual review to isolate unmatched
files. Reset clears both filters. The report does not run the suggested tests.
Iris's four checks establish that the review brief matches the input and plan.

## Reproduce

Use a SARA checkout with Git history, Node 24 and Linux flock. See the
[local setup](mission-control.md#local-rerun) and the
[team workflow](../CHANGE_REVIEW.md) for requirements and role prompts.

```sh
node scripts/change-review/run.ts tasks/pr-200.json
mkdir -p .cache/studio
node --experimental-transform-types --import ./proof/studio-without-compiler.mjs scripts/preview-agent-studio.ts > .cache/studio/session.json
```

Use a second terminal to read the loopback URL and temporary directory
from `.cache/studio/session.json`. The directory's private `access` file is
for the local Owner access dialog only. Never log or send its contents.
The server accepts only local GET requests and stops after 20 minutes or
Ctrl+C. Omit the import when using installed project dependencies. The
fixture only provides syntax-kind constants on otherwise blocked imports.
It cannot compile or typecheck code.

## Design

This update runs entirely in the same opt-in Studio. The existing launcher
revalidates the report against Git and prepares a frozen matching receipt.
The browser verifies both digests before rendering the private content.
No additional API routes, source data, cookies, external fonts or telemetry.

```mermaid
flowchart LR
  A[Authenticated review GET] --> B{Both digests valid?}
  B -->|No| X[Clear private state]
  X -->|Owner retries read| A
  B -->|Yes| C[Group concurrent handoffs]
  C --> D[Network or Deck replay]
  D -->|Select an agent or the current step| E[Pause and inspect evidence]
  E -->|Previous or next| E
  E -->|File or suggested test| F[Clear filters and open exact file]
  E -->|Dismiss| D
  D -->|View report| G[Search and filter]
  F --> G
  G -->|Back to studio| D
  D -->|Disconnect| X
```

`src/agent-studio.ts` composes the local HTML, styles and scripts.
`skyline.js` paints the sky and city in a cached layer. `network.js` projects
the tower, highlights both floors during parallel work and animates the
agents' workstations, symbols and signal paths. `studio.js` shares a single
playhead across both views, the inspector and the phase bar. `inspector.js`
uses the confirmed receipt order. `report.js` binds each search result and
deep link to the immutable list of reviewed files. The three stylesheets
and studio template cover the two layouts and the original workspace.

The tower, traffic, holograms and time scale illustrate a recorded workflow.
They do not measure service activity. Only recorded roles receive an
assignment. The original PR #200 run took 67 ms. The six recorded handoffs
occupy five replay phases, with no extra step for standby reliability.

## Verification record

1. **PASS**. The browser proof checked the real replay, two concurrent
   roles in one chapter, direct sprite taps, preserved playhead on caption
   inspection, phase controls, end-of-replay, switching views, scrub,
   expand, pause, speed, loop and reduced motion. A separate layout sweep
   found no text overlap with the controls or horizontal page overflow
   across 11 widths and heights, both views and five phase samples.
2. **PASS**. Six agent inspections, exact Nova file paths and Atlas links,
   four Iris checks, keyboard return, inspector wraparound and Bolt standby.
   Six synthetic browser variants (reuse and one or two repairs at two sizes)
   returned the expected handoff count and standby assignments.
3. **PASS**. The file, test, review area and case-insensitive queries
   returned their expected entries. Empty-state reset, manual-only filter,
   clearing stale filters and opening the exact linked entry all passed.
   Two entries needed manual review. Nine suggested tests for the historical
   change are distinct from the focused test run below.
4. **PASS**. Unauthenticated requests returned 401. Double taps used one
   authenticated review GET per session. A simulated 503, altered file,
   altered metric, altered handoff and late reply after lock exposed no
   review. Disconnecting during inspection cleared the private content.
   Two consecutive CLI checks reused the saved brief, each with zero
   collections, zero repairs, zero external actions and four checks passed.
   Their parsed reports were equal. The SHA-256 for both was
   `0e03e05cb1c91d2c53f96fbf76b7f62a74bca60446e9f9bd335744bf8936356b`.
   The runs took 54 and 52 ms with 60,476 and 60,444 KiB peak RSS.
5. **PASS** for local scope. Chromium 1440×960, 1024×860, 390×844 and
   320×680, the four invalid responses, delayed lock and six historical
   variants all passed. The phone walkthrough uses a simulated mobile
   viewport, 2× playback and inspection pauses. The desktop recording shows
   the 36-second loop at 1×. Both use browser frames sampled at controlled
   positions. The recordings and accelerated GIF decoded successfully.
   Physical iPhone and Safari remain UNVERIFIED.

The idle loop from AS-2 checked playback state every animation frame. AS-3
stops scheduling frames when paused, locked, hidden or away from Studio.
A three-second sample using the same headless Chromium setup as AS-2
counted 88 Network background draws in 3,016 ms at 1440 pixels wide
and 91 in 3,008 ms at 390 pixels wide, with zero draws during each
500 ms pause. The earlier samples were 79 in 3,029 ms and 91 in 3,001 ms.
These single local samples cannot establish a device performance gain.
No new paid integrations or services. Session billing and reviewer time
saved were not measured.

### Commands

The following commands exited 0. The first two test suites are included
in the 24-test run. The browser proof needs the launcher above, Python
Playwright and Chromium at /usr/bin/chromium.

```sh
for f in src/agent-studio/*.js; do node --check "$f"; done
node --experimental-transform-types --test tests/change-review.test.ts tests/second-brain-ui-race.test.ts
node --experimental-strip-types --test --test-name-pattern='projection|delivery' tests/change-review-view.test.ts
node --experimental-transform-types --import ./proof/studio-without-compiler.mjs --test tests/change-review-view.test.ts tests/second-brain-ui-race.test.ts tests/second-brain-http.test.ts tests/project-report.test.ts tests/change-review.test.ts
python3 -u proof/agent-studio-browser.py
node scripts/change-review/run.ts tasks/pr-200.json
node scripts/change-review/run.ts tasks/pr-200.json
```

Native tests passed 10/10 and 6/6. Combined tests passed 24/24 using
the read-only compiler fixture. Repository qualification remains BLOCKED.
`npm run verify` exited 1 as all 272 files failed to load missing tsx.
`npm run typecheck` exited 127 because tsc is absent. No installation
was authorized. Candidate digest from
`git diff --binary f5bd30b HEAD -- src proof | sha256sum` is
`9a6b853d0e21434372fb662bc9527db0f2a642e5fc744e9f4d90a9ee07c3c2ab`.

## Release status and rollback

Team and Studio are DESIGNED, IMPLEMENTED, LOCALLY TESTED and INTEGRATION
VERIFIED for the scoped workflow. Neither is DEPLOYED or PRODUCTION VERIFIED.
The public site remains unchanged. See the [hosting findings](agent-studio.md)
and [release requirements](mission-control.md#release-and-rollback).
The domain's origin project, repository and triggers still need confirmation.
Restore dependencies with approval, pass the full repository gate, test a
physical iPhone and obtain target-specific owner approval before release.
No hosted preview, remote push, production changes, DNS changes or scheduling.

Stop the loopback launcher. In a clean checkout, `git switch codex/sara-mission-control`
restores AS-2. Keep the current branch and evidence. The seven-day review
plan and unscheduled weekly prompt remain in the [team handoff](../CHANGE_REVIEW.md).
