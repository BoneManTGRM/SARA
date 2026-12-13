# AS-1 · Agent studio

Local Genome Lab candidate on top of CR-1 (56ffeeb). Owner requests an animated
whole-page redesign to follow the team doing real work. The public domain
currently serves Silver Screen, with no verified link to this checkout.
Work only in SARA. Preserve the existing workspace, links, owner authentication
and controls. No new backend, billing, deployment, publish or DNS changes.

Mandatory checks before local handoff

1. Use the real verified local change review. Distinguish replay from live
   execution. Show six moving roles, their handoffs and the actual result.
2. Signed-out views and failed requests cannot disclose task data. Repeated
   taps and replay never start a job. Retain access to the original workspace.
3. Test phone-sized and desktop layouts in Chromium, with reduced motion,
   role selection, pause, resume and evidence inspection.
4. Fix stale repair export on failed refresh and double submission. Reproduce
   on the old code, test the fix and preserve draft retry.
5. Keep local and production status separate. Record missing dependencies,
   test limitations, verification and rollback in the handoff.

## Local handoff · 2026-12-13

Branch `codex/sara-agent-studio` extends `56ffeeb` on `codex/sara-change-review`.
This supersedes the earlier website decision in CR-1. The existing server's
root optionally composes a full studio around the owner workspace. The normal
startup has no snapshot and keeps serving the original shell. Nothing was
published, deployed or scheduled. No production settings or DNS were changed.

The six original pixel robots illustrate responsibilities from a real local
review of PR #200. The deck is an original generated background. The crew,
walk cycles, blinks, tablets, instruments, data transfers, lights and timeline
are authored in Canvas and JavaScript. A 36-second loop visualizes the recorded
work with illustrative timing. The two parallel reads are shown in receipt order.
The reliability role summarizes run metrics. This is not live AI telemetry.
There are no job-start controls. Playback controls, the named characters
and crew list seek within a verified replay. Report shows the four artifact
checks, all nine files and suggested tests. Workspace opens the existing UI.
The isolated preview blocks all writes, including submissions from Workspace.

## Reproduce locally

In a clean SARA checkout with history, Linux, Node 24, Git and flock, run

```sh
mkdir -p .cache/studio
node --experimental-transform-types --import ./proof/studio-without-compiler.mjs scripts/preview-agent-studio.ts > .cache/studio/session.json
```

Use a separate local terminal for `python3 proof/agent-studio-browser.py`.
It expects preinstalled Python Playwright and /usr/bin/chromium. The printed
session file identifies the loopback URL and a unique scratch directory.
Use Owner access with the temporary value from the private access file in
that directory only on that local page. Never put it into messages, logs or Git.
The preview uses isolated state, reads a verified snapshot and ends after
20 minutes or Ctrl+C. It does not start the production runtime. To review a
different pinned range, append a task JSON path to the launcher command.
The browser proof's golden assertions expect PR #200.

The local test fixture supplies syntax-kind names only when the TypeScript
dependency is unavailable. It cannot compile code. Omit the --import option
when using installed project dependencies. Do not use this fixture for
production, compiler checks or full-suite qualification.

## Verification

1. PASS. Rechecked the real artifact against Git and its matching receipt at
   startup. The authenticated browser recomputes the canonical report SHA-256
   before display. A deliberately modified response was rejected.
2. PASS. Existing owner auth returned 401 for missing and incorrect tokens.
   No-store, no snapshot by default, disallowed job parameters, POST refusal,
   GET replay and unchanged job count were covered. Three viewport runs saw
   one review GET each after double taps on all six roles. HTTP 503 displayed
   a retry, the retry fetched the report, and logout removed private content.
3. PASS. `python3 proof/agent-studio-browser.py` exited 0 on Chromium at
   1440×960, 390×844 and 320×680, including seek, pause, speed, loop, expand,
   role selection, report, return to workspace and reduced-motion checks.
   These are simulated sizes, with no physical iPhone or Safari test.
4. PASS. The two new VM regressions failed against 56ffeeb. Saving an update
   now clears the old selection before the write, prevents concurrent submits,
   preserves a failed draft and resets the previous relationship on success.
   `node --experimental-transform-types --test tests/change-review.test.ts tests/second-brain-ui-race.test.ts`
   exited 0, 10/10. `node --experimental-transform-types proof/change-review-pr200.ts`
   exited 0 and returned all four stale indicators false for the current source.
5. PASS for isolation. `node --experimental-transform-types --import ./proof/studio-without-compiler.mjs --test tests/second-brain-ui-race.test.ts tests/change-review-view.test.ts tests/second-brain-http.test.ts tests/project-report.test.ts`
   exited 0, 15/15 with the compiler fixture, including the real server, kernel
   and auth. This overlaps the three UI regressions above. `npm run verify`
   exited 1 because tsx was missing. Strict typecheck and full gate BLOCKED.
   No new software installed. The locked dependency installation needs owner permission.

Candidate digest from `git diff --binary 56ffeeb HEAD -- src scripts tests proof | sha256sum`
is `d0777e60717175e321c8af45b2a1a8aabd25d4cd53b395b9c723ad09fa454e01`.

## Release hold and rollback

The public GET on saraseed.app returned HTML titled Silver Screen. The Railway
Silver Screen service lists a different source repository with no matching
custom domain. Connected Vercel domain and alias checks did not identify it.
Cloudflare DNS alone does not establish the origin. No verified deployment
trigger links this SARA branch to the live site. Read access to the actual
Cloudflare routing and linked host deployment mapping is the next prerequisite.
Preserve the live public pages. Confirm scoped owner approval separately for
hosted previews, pushes, CANARY, production and any DNS changes.

For rollback, stop the preview. With a clean working tree,
`git switch codex/sara-change-review` restores CR-1. Keep both branches
and local evidence. No deployed systems need rollback.
