# SITE-1 · SARA replay for the existing site

This is the historical local checkpoint. See the [release record](sara-release.md) for current status.

Local Genome Lab candidate on `codex/sara-site-replay`, based on
`fe3fdaf0fb85e25d0bd7b70184ff924ed7288b39`. The requested update is a
way to follow agents at work on saraseed.app from a phone. Reuse the
Studio's Network and Deck, with playback controls only. Keep the actual
owner interface and all private results on the authenticated server.

## Release target

Read-only checks on 2026-12-13 identified the active custom domain and TLS
in the existing ChatGPT Sites project. The public homepage returned HTTP 200, Silver Screen.
Version 70 has a successful publish deployment. The Sites version and publish operation
serve this domain. The managed source is separate from this GitHub checkout.
Pushing SARA would not update the site. This supersedes the earlier open
question about the host in the Studio work cards.

Do not write to the separate project without the owner's specific exception.
The proposed integration is a link from the existing homepage to /sara,
retaining Silver Screen, its private Studio launcher, offline link and
all other routes. Keep the same audience, hosting project and DNS.
No hosted preview, additional website, service, scheduler or installation.

## Mandatory local checks

1. Recheck the pinned CR-1 sample and reject a failed or altered handoff.
   Emit only the recorded workflow sequence, generic role labels and
   successful check categories. No paths, revision IDs, report, private
   metrics, token handling, requests, storage or job execution in the asset.
2. Use the existing artwork and playback logic. Test phone and desktop
   sizes, sign entry, return, parallel roles, inspection, repeated taps,
   a failed load, reduced motion and preservation of playback position.
3. Rebuild and compare the exact asset, inspect content and browser requests.
   Verify the signed-out boundary and unchanged owner behavior separately.
4. Run focused tests and the repository gate and keep their results distinct.
   A local replay is never evidence of a deployment.

## Rerun on Node 24

From the root of the full SARA checkout, use the committed PR #200 input.
Linux flock and local Git history are required. This reads the verified
review and records a local CR-1 receipt. An incomplete or reused-only
recording cannot stand in for the original run.

```sh
mkdir -p .cache/site-replay
node --experimental-strip-types scripts/site-replay.ts > .cache/site-replay/sara.html
node --experimental-strip-types scripts/site-replay.ts > .cache/site-replay/repeat.html
cmp .cache/site-replay/sara.html .cache/site-replay/repeat.html
node --experimental-strip-types proof/site-replay.ts
python3 -u proof/site-replay-browser.py
```

The existing Studio shares its stage, animation, inspector frame and
playback controller with the route asset. The dedicated adapter maps the
six verified event indexes to generic labels. Bolt remains on standby.
The completed checks apply to the review report. No test execution or
deployment is implied. The build never bundles the owner's controller,
report, evidence links, kernel, access dialog or receipts. Only the single
generated HTML file is a candidate for the new route. Never serve the
cache directory or point a web request at the build command.

## Evidence on 2026-12-13

1. **PASS**. The build and proof commands above exited 0. The same checker
   rejected eight separate altered inputs including a reassigned handoff,
   a failed handoff, a reordered sequence and a stale checksum. The source
   snapshot remained unchanged. Private identifiers and paths were excluded.
2. **PASS**. The independent Playwright proof used a locally intercepted
   origin in Chromium. 1440×960, 390×844 and 320×680 passed. Keyboard,
   touch simulation, both views, all six inspectors, the parallel pair,
   double taps and reduced-motion pixel equality were checked. A simulated
   503 made no automatic retry. One manual reload recovered the page.
   No Safari, physical iPhone, hosted preview or production test.
3. **PASS**. Both builds were byte-identical at 3,536,591 bytes, SHA-256
   `7fdf438d275e4f99b0d30f0e1cf516c5fa5c1fa3a870e21b9d63fdf4689c7a5a`.
   The proof checked the inline script hash. No browser subrequests,
   cookies or persistent storage writes. All 15 separate authenticated
   Studio browser scenarios passed, including signed-out access and
   late responses. The owner proof used the [AS-4 commands](biosphere.md)
   with session and image output redirected into .cache/site-replay.
4. **PASS** for the focused checks below, exit 0 and 24/24 tests with the
   local compiler fixture. **BLOCKED** for repository release checks.
   `npm run verify` exited 1 at 272 test files missing the tsx loader.
   `npm run typecheck` exited 127 with tsc missing. No dependencies were
   installed and no release gates changed.

```sh
for f in src/agent-studio/*.js; do node --check "$f"; done
node --experimental-transform-types --import ./proof/studio-without-compiler.mjs --test tests/change-review-view.test.ts tests/second-brain-ui-race.test.ts tests/second-brain-http.test.ts tests/project-report.test.ts tests/change-review.test.ts
git diff --check fe3fdaf HEAD
git diff --binary fe3fdaf HEAD -- src scripts proof | sha256sum
```

Candidate digest
`6c13b69841eae7aeb4166726254a8950ef190d55ee21fe40f72d0c6bd93bab7f`.

## Integration and rollback

At 17:21 UTC the live root was Silver Screen and GET /sara returned 404.
The existing project remains unchanged. Reconfirm the current version,
source and route availability before any approved integration. Inspect
the existing worker's router, asset limits, headers and homepage in its
own checkout only within the authorized scope. Preserve its current
access boundaries. Test the exact route and back link with the existing
pages and both launchers before any target-approved canary or release.
Recheck the live homepage, /sara and public links after release. Do not
enable any private SARA endpoints in the public project.

For local rollback, first confirm a clean working tree and switch to
`codex/sara-biosphere`. For a future approved release, record the actual
pre-release version first. If rollback is needed, obtain target-bound
authorization to restore that version via the existing Sites project.
Do not overwrite intervening changes or change DNS.
