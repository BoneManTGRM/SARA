# OPS-1 · Runtime and site readiness

This is the historical local checkpoint. See the [release record](sara-release.md) for current status.

Local Genome Lab candidate from cf8ed1f587d046e46823a70c08fbe6c3bc34b573
on codex/sara-operations. Preserve all current permissions and release gates.
The existing Sites project is outside the GitHub checkout. No pushes,
installs, external writes or production changes without specific approval.

## Mandatory checks defined before editing

1. The startup attestation must describe the kernel's actual state directory.
   Missing, empty, corrupt or mismatched boot evidence must never be reported
   as verified. Keep read-only empty fingerprint semantics intact.
2. The existing Studio and the display-only replay must retain desktop and
   phone playback, keyboard and touch controls, protected owner data, and
   single-request behavior. Fix confirmed focus and resource failure cases.
3. Rebuild the display asset against reverified Git input. Two runs from
   the same records must agree. Reject an incorrect sample. Verify signed-out,
   authorized and failed paths and distinguish fixture-backed checks.
4. Check the public hostname and assets, existing links and intended route
   by read-only requests. Confirm the actual SARA release independently of
   homepage availability. Require release-specific evidence for a live PASS.
5. Run focused suites and the unmodified repository gate. Keep missing
   dependencies, test failures and unverified deployment status distinct.

## Checkpoint, 2026-12-13 UTC

GitHub main was dcfb6ac3df4bc02ffeaf8c1ef566c619e1e0d630. The GitHub
connector returned no workflow runs for this SHA. Remote CI is UNVERIFIED.
The managed [site mapping](site-replay.md#release-target) still showed
a successful publish of Silver Screen version 70 and active domain and TLS.
The release here is local. The owner controls remain on the authenticated
Studio. The proposed public page is a recorded review with playback only.

| Required outcome | Result and evidence |
| --- | --- |
| State identity | PASS for the reader. The old startup path defaulted to ./state while the kernel used .sara-state. The wrapper now consumes the path directly from main and checks a nonempty audit, Constitution version and digest. Four native tests pass, including tampering, wrong identity and absent evidence. The running local preview had three audit events and the empty sibling was rejected. Full process-level test with tsx BLOCKED. |
| Playback and owner access | PASS locally. All 15 owner scenarios passed with the read-only compiler fixture. Keyboard focus stays in the expanded player and returns on Escape. A broken image leaves Network available. A blocked script shows a text summary. Normal touch, double taps, a 503 followed by manual reload, both parallel roles and reduced motion passed. |
| Repeat and rejection | PASS. The two copies of the final replay from one receipt matched. Eight bad samples were rejected. The build uses an atomic rename so an interrupted write does not truncate the last complete replay. A new cold run may reverse the two parallel completions. Always compare the exact checked asset for release. |
| Production | FAIL. The live check exited 1. Homepage 200, nine of nine assets loaded, existing offline link and private launcher present. Signed-out offline GET returned 401 under its restricted access setting. The SARA homepage link was missing, /sara returned 404 and no release bytes matched. No sign-in, hosted preview or external writes. |
| Repository gate | BLOCKED. The native subset passed 14/14 and the overlapping focused set passed 28/28 with the fixture. The full gate exited 1 before 272 test files could start because tsx is absent. Typecheck exited 127 with tsc missing. No install or change to the gate. |

Chromium used 1440×960, 390×844 and 320×680 for the display replay.
The owner proof also used 1024×860. These were simulated viewports. No
physical iPhone or Safari was tested. The managed browser blocked file
navigation. The download link behavior was checked on a non-HTTP origin.
Only the HTTP response and resource inventory were checked on the live site.
A digest match alone would not establish working live controls.

## Rerun

From the repository root, use Linux, Node 24, Git history and flock. Browser
proofs use Python Playwright and /usr/bin/chromium. No API key is needed.
Use transform-types for the Node suites below. Strip-only mode cannot execute
the parameter properties used by the workspace tests.

```sh
scripts/studio.sh check
scripts/studio.sh live
node --experimental-transform-types --test tests/production-state-fingerprint.test.ts tests/second-brain-ui-race.test.ts tests/change-review.test.ts
node --experimental-transform-types --import ./proof/studio-without-compiler.mjs --test tests/production-state-fingerprint.test.ts tests/change-review-view.test.ts tests/second-brain-ui-race.test.ts tests/second-brain-http.test.ts tests/project-report.test.ts tests/change-review.test.ts
npm run verify
npm run typecheck
```

The first command builds and checks the actual replay and exercises the
release probe on in-memory controls. The second rechecks the local file
and makes anonymous GETs to the public site and its existing offline link.
It exits nonzero on any required failure. The public replay SHA-256 was
`78aa41802f42ad30bdb19939be63b5365518d0d575bf76487f0a9f49201a4e59`.
The owner browser run followed [AS-4](biosphere.md) with the session and
screenshots redirected to .cache/ops. The fixture is for local HTTP
tests and preview only. With approved locked dependencies use
`scripts/studio.sh owner` for the temporary owner Studio, then rerun without the
fixture and run the startup regression in tests/runtime-state-attestation.test.ts.
No paid calls, external actions by the review workflow or schedules.

Candidate SHA-256 from
`git diff --binary cf8ed1f HEAD -- package.json src scripts proof tests | sha256sum`
is `b3b2d24d85db2c3dbea265cf6a61ca932e624981fc72d0dce9e6826f5991f694`.

## Remaining work and rollback

Resolve locked dependency installation and qualify the actual startup and
full gate. The existing CI additionally installs its pinned native checker
under tools/native-checker. Keep installation, GitHub push, the outside
project exception and publication scoped to specific approvals. Preserve
Silver Screen. Follow the [target checks](site-replay.md#integration-and-rollback)
before release and rerun both the live probe and a browser walkthrough after it.
To undo the local candidate, stop the preview, verify a clean worktree and
switch to codex/sara-site-replay. No production rollback or DNS action is needed.
