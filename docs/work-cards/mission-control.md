# AS-2 · SARA mission control

Local Genome Lab candidate following AS-1 (e008de8). Owner requested a visual
improvement informed by screenshots of connected agents, a tower, evidence
and verification gates. Preserve the pixel crew, workspace and local scope.

All five checks are mandatory for this increment.

1. Animated network and prior deck share playback, seeking and selection.
   Give reduced-motion users a still alternative.
2. Derive activity from a real run. Parallel components share a phase.
   Standby roles and replay times cannot imply work that did not happen.
3. Expose the receipt, measured duration, report checks, suggested tests and
   manual work. Bind the recorded metadata and report to checked digests.
4. No state before authentication, after logout or upon failed validation.
   Repeated taps cannot create work. Keep reads on the existing owner route.
5. Verify desktop and phone layouts, capture a local animation and keep all
   work in SARA. No production, new dependencies, hosted preview or DNS changes.

## Owner guide

**Local integration verified. Release on hold.** Branch
`codex/sara-mission-control` builds on `e008de85ccc23a08bd5c281b737d80421519b3f9`.
The original main revision is `dcfb6ac3df4bc02ffeaf8c1ef566c619e1e0d630`.
See the [team and workflow](../CHANGE_REVIEW.md) and
[first studio](agent-studio.md). The six roles use the same review workflow.

Open Studio, connect with Owner access and tap a robot or a handoff to jump
to the corresponding work. Network shows the shared review as a tower.
The lights and floors are illustrative. Deck shows the original workshop.
Both views keep the current position, pause, speed and loop settings.
The four checks apply to the report. Under Needs your review, select either
path to open its entry in Report. Workspace returns to the original UI.

The 36-second replay illustrates the actual PR #200 local workflow. The
original run took 67 ms. The job records ordered handoffs and one total
duration. It records no per-agent times or live activity. The scene uses
original Canvas geometry, sprites and animation. There is no ongoing job,
polling, remote model, third-party script or job-start control in this view.

| Agent | What the replay shows |
|---|---|
| Sage | Pin the input and deliver the verified report for owner review |
| Nova | Collect changed paths |
| Atlas | Index target tests in parallel with Nova |
| Pico | Combine both results into the review brief |
| Iris | Verify the report, including a separate recheck when reused |
| Bolt | Show recorded checkpoint recovery, otherwise stand by |

## Local rerun

Use a trusted, clean local SARA checkout with full history and the correct
Git origin. Tested on Linux with Git, flock and Node 24.22.3. From the root run

```sh
mkdir -p .cache/studio
node --experimental-transform-types --import ./proof/studio-without-compiler.mjs scripts/preview-agent-studio.ts > .cache/studio/session.json
```

Leave the launcher running. In a second terminal, read the URL and temporary
directory name in `.cache/studio/session.json`. Open that loopback URL locally.
Use the value in the directory's private `access` file for Owner access only
on that page. Keep it out of logs, screenshots, Git and chat. Ctrl+C or the
20-minute timeout ends the preview. The optional task path goes after the
script name. The browser proof expects the default PR #200.

This local preview uses the existing SARA server with isolated kernel state
and GET-only transport. The default application is unchanged. The explicit
fixture supplies syntax-kind constants for a missing compiler import on
read-only paths. Omit the import when dependencies are installed. Never use
the fixture for compilation, production or repository qualification.

## Architecture and recovery

```mermaid
flowchart TD
  A[Local launcher and pinned task] --> B[Run CR-1 and inspect saved report against Git]
  B --> C{Matching verified receipt?}
  C -->|No| D[Stop before serving, preserve evidence]
  C -->|Yes| E[Prepare immutable view with report and snapshot digests]
  E --> F{Authenticated owner GET?}
  F -->|No| G[Locked shell, no review]
  F -->|Yes| H{Response and both digests valid?}
  H -->|No or timeout| I[Clear private view and offer retry]
  I -->|Owner retries the read| F
  H -->|Yes| J[Replay recorded handoffs and report checks]
  J --> K[Owner inspects files and suggested tests]
  J -->|Disconnect| G
  K --> L[Stop at owner review]
```

The launcher reads matching receipts one at a time with a 32 KiB cap per
file. It prefers the earliest valid original run, then a valid reuse if
necessary. It ignores incomplete and corrupt siblings. It never attributes
a later cache hit's timing to the original. Each response is checked against
its canonical content in the browser. A digest detects accidental corruption.
It does not authenticate a hostile server. Owner authentication is enforced
separately in the server. Only a successful, rechecked report is eligible.
The CLI retains evidence of unresolved failures.

## Evidence

All five local acceptance checks passed on this revision. The separate
repository-wide gate remains blocked.

1. **PASS**. A sprite tap selected Nova and Atlas in the same interval.
   Switching views preserved pause state and position. Speed, looping,
   expansion, keyboard exit, scrubbing and reduced motion passed.
2. **PASS**. Browser handoffs matched the stored run. Six additional
   synthetic cases exercised reused reports and one or two recovered
   checkpoints at two viewport sizes. Cached runs showed two Iris checks and
   four standby agents. The CLI also passed process interruption and real
   checkpoint repair tests in isolated local fixtures.
3. **PASS**. PR #200 produced 9 changed paths, 9 distinct suggested tests,
   4 passed report checks and 2 manual links. Both links opened the correct
   file. A second CLI invocation verified the same report with 0 new
   collections and 0 external actions in 54 ms at 59,616 KiB peak RSS.
   Its SHA-256 was `0e03e05cb1c91d2c53f96fbf76b7f62a74bca60446e9f9bd335744bf8936356b`.
4. **PASS**. Missing or incorrect credentials returned 401. Repeated taps
   across all roles and both views used a single authenticated review GET per
   session. POST was refused. Job counts were unchanged. A 503, a changed
   file, an altered duration and a modified handoff all cleared the view.
   A GET retry recovered. A late response after disconnect stayed locked.
5. **PASS**. Headless Chromium at 1440×960, 1024×860, 390×844 and 320×680.
   Touch was simulated at phone sizes. A geometry check reproduced obscured
   names in both views on small phones. Moving the switch and caption outside
   narrow scenes cleared all six labels across all eight layout combinations.
   Phone and desktop recordings were captured by seeking the browser in
   50 ms steps. Each H.264 file has 720 frames and a 36-second duration.
   No physical iPhone or Safari was tested.

A separate three-second headless Chromium sample counted 79 Network
background draws in 3,029 ms on desktop and 91 in 3,001 ms at phone size.
Both had zero draws during a subsequent 500 ms pause. These are browser
draw calls, not physical device frame rates. No new services, installs,
API calls to paid models or recurring costs. Human time saved and session
billing are unknown.

### Commands and gate status

From the SARA root, these focused commands exited 0. The first two suites
are subsets of the 24-test run. Run the browser proof with the launcher above
and preinstalled Python Playwright and /usr/bin/chromium.

```sh
node scripts/change-review/run.ts tasks/pr-200.json
node --experimental-transform-types --test tests/change-review.test.ts tests/second-brain-ui-race.test.ts
node --experimental-strip-types --test --test-name-pattern='projection|delivery' tests/change-review-view.test.ts
node --experimental-transform-types --import ./proof/studio-without-compiler.mjs --test tests/change-review-view.test.ts tests/second-brain-ui-race.test.ts tests/second-brain-http.test.ts tests/project-report.test.ts tests/change-review.test.ts
python3 -u proof/agent-studio-browser.py
```

The native runs passed 10/10 and 6/6. The combined run passed 24/24 with
the compiler fixture. The browser proof passed all four sizes, fault variants,
delayed logout and six recovery scenarios. `npm run verify` exited 1 because
all 272 test files failed to load the missing tsx package. `npm run typecheck`
exited 127 because tsc is absent. No installation was authorized.

Candidate hash from
`git diff --binary e008de8 HEAD -- src scripts tests proof | sha256sum`
is `69fe8578b85c36266523086be0abad5611984bb3aaef3fd8f23ad9dad11d0598`.

## Release and rollback

The offline team and owner studio are DESIGNED, IMPLEMENTED, LOCALLY TESTED
and INTEGRATION VERIFIED within the scope above. Neither is DEPLOYED or
PRODUCTION VERIFIED. The earlier [hosting investigation](agent-studio.md)
found Silver Screen at saraseed.app and no verified connection to SARA.

Before any release, identify the actual Cloudflare routing, origin project,
repository and build triggers with read access. Preserve public content
and links. Restore locked dependencies only with approval and rerun all
gates. Test on a physical iPhone and check signed-out access again. Obtain
specific authorization for a hosted preview, push or deployment and use
SARA's approved CANARY process for the exact target. Check live pages,
owner auth, existing links, handoff integrity and rollback after an approved
release. DNS stays untouched absent separate authorization.

To roll back this local change, stop the preview, check `git status --short`
and switch a clean checkout with `git switch codex/sara-agent-studio`.
Keep the candidate branch for comparison. No deployed system needs rollback.
Nothing was scheduled. The seven-day plan and weekly review prompt remain in
[the owner handoff](../CHANGE_REVIEW.md). For day four, use a real iPhone to
compare both views and repeat the tap, offline and logout checks when available.
