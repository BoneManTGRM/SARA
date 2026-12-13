# SARA change review · owner handoff

**Current release** · [Public replay](https://saraseed.app/sara) ·
[Release record and rollback](work-cards/sara-release.md). The baseline
and release hold below are historical observations from the first review.

**Authenticated local build** · [Enter SARA](work-cards/biosphere.md) from the
illuminated sign. The [Studio guide](work-cards/skyline.md) covers the
evidence inspector, timeline and searchable report.
The follow-up [AS-1](work-cards/agent-studio.md) addressed the stale export
and repeat saves in the local candidate. The findings below describe the
original CR-1 review of the pinned commits.

**Original CR-1 disposition at the review date.** PR #200 has a reproducible stale export problem.
The review tool itself passed its five acceptance gates. The full SARA suite is blocked.
The trial fix exists only inside the proof. No website files or services changed.

## From an iPhone

Use this message in Codex with the SARA checkout on this branch.

> Use $sara-change-review on tasks/pr-200.json. Read docs/CHANGE_REVIEW.md first.
> Coordinate the six roles, check the actual local report independently and summarize
> the most important owner decision, remaining gaps and evidence. Keep it local.
> Do not install, publish, deploy, schedule or contact anyone.

For a new comparison, give Codex two full SARA commit IDs and ask it to create a
fresh task matching [the schema](../tasks/change-review.schema.json). The first
must be an ancestor of the second. Both must be present in local history.
The team saves the owner from reconstructing a change list, finding candidate
tests and reconciling several reviewers' evidence by hand.

## Result on PR #200

[Input](../tasks/pr-200.json) · [Verified report and measurements](evidence/change-review-pr200.json) ·
[Acceptance card](work-cards/change-review.md)

The first-parent comparison from `5b6180a` to `dcfb6ac` changed nine files
(+198/−6). The target has 270 top-level test files. Nine distinct tests were suggested.
Two paths require manual review, the report work card and the browser qualification
script. The latter exercises successful saves and project switching. Add a failed
refresh case before relying on it.

1. **High priority. An outdated brief can still be exported.** Select a brief, save a
   correction superseding it, then fail the next brief fetch. After POST 201 and GET
   500 the current data excludes the old record but the previous text, enabled copy
   and export buttons and exported blob all remain. The UI clears those fields only
   on successful render. See [workspace script](../src/second-brain-ui.ts#L121-L131).
   The [isolated trial](../proof/change-review-pr200.ts) invalidates the selection
   at refresh start. All four stale indicators turn false and the GET 200 control
   stays unchanged. The script runs the actual authored JavaScript with synthetic
   DOM, transport and in-memory downloads. No real browser, iPhone, remote service,
   or actual download was involved. The candidate clears selection on every refresh.
   Before adoption, check that interaction and the interval while a save is pending.
2. **Search can find a report whose brief is unavailable.** With ten records an
   exact search for the oldest finding returns one hit and a selectable brief.
   With eleven it still returns that hit, but only the newest ten briefs are
   selectable. [Search](../src/second-brain.ts#L109) and the
   [ten-item limit](../src/project-report.ts#L22-L23) operate independently.
   Records remain intact. Consider prioritizing eligible exact matches within
   the cap, keeping conflict, supersession and scope exclusions.
3. **Open questions from static review.** Should a second save inherit the prior
   relationship selection? Should IDs and source URLs be preserved literally or
   normalized? See the [selection handling](../src/second-brain-ui.ts#L116) and
   [input normalization](../src/project-report.ts#L9-L17). No claim of data loss.

The application proof is separate from the runner. It uses trusted local SARA
source matching the reviewed revision. Never run executable content from an
unreviewed comparison just because it appears in a plan.

## Rerun from SARA

Tested on Linux, Node 24.22.3, Git 2.56.1 and util-linux flock 2.41.5.
No package install, service or credentials required for this workflow.

```sh
node scripts/change-review/run.ts tasks/pr-200.json
```

The process prints JSON. Only PASS exits 0. Its taskId locates the private
working files. To reproduce and check a fresh result on the same machine, run

```sh
result=$(node scripts/change-review/run.ts tasks/pr-200.json) &&
id=$(printf '%s' "$result" | node -p 'JSON.parse(require("fs").readFileSync(0,"utf8")).taskId') &&
node scripts/change-review/run.ts tasks/pr-200.json --check ".cache/change-review/$id/report.json"
```

A changed Node version, runner source or input creates a new identity. The
historical evidence file contains metrics and a nested report. Pass only the
generated report.json to the checker. Check mode never repairs its input.

## How the team works

Codex coordinates judgments and evidence. The local TypeScript CLI can run alone
for repeatable evidence generation. It launches no LLMs. The six native prompts
in [.codex/agents](../.codex/agents) define tools, restrictions, checks and
escalation. The [skill](../.agents/skills/sara-change-review/SKILL.md) joins them.
The trial used real delegated Codex workers. Role names in the JSON journal
also describe deterministic steps and are not evidence of separate API calls.

| Role | Assignment and handoff to the orchestrator |
|---|---|
| Orchestrator | Freeze scope and version, assign sole writers, resolve disagreements and deliver to the owner. |
| Research | Reconcile the card with changed behavior and cite evidence. |
| Architect | Trace interfaces, dependencies and missing regression cases. |
| Engineer | Generate the local inventory and report, isolate repair candidates. |
| Verifier | Challenge the delivered file and corrupted copies against both Git trees. |
| Reliability | Exercise recovery and repeated requests, measure work and compare fixes. |

```mermaid
flowchart TD
  A[Owner objective and two commits] --> B{Validate input, origin and ancestry}
  B -->|Invalid| X[Block affected work and state cause]
  B -->|Valid| R[Research and architecture review in parallel]
  B -->|Valid| L[Lock task and read checkpoints]
  L --> T[Read both Git trees in parallel]
  T --> C{Verified prior report?}
  C -->|Yes| V[Check actual local report]
  C -->|Missing| P{Recheck component checkpoints}
  C -->|Invalid| F[Classify mismatch and record reason]
  F -->|Targeted repair within two rounds| P
  F -->|No justified correction| X
  P -->|Need delta| D[Git diff inventory]
  P -->|Need tests| E[Git target test index]
  P -->|Valid parts| J[Join all required results]
  D --> J
  E --> J
  J -->|Failed dependency| X
  J -->|Complete| I[Engineer builds review candidate]
  I --> H{Four mandatory artifact checks}
  H -->|Pass| W[Atomic write]
  H -->|Fresh mismatch| X
  W --> V
  V -->|Failure| X
  V -->|Pass| K[Join evidence and human-readable assessment]
  R --> K
  K --> Q[Independent verification and recovery tests]
  Q -->|Reject| X
  Q -->|All local gates pass| O[Deliver locally and evaluate]
  O --> G{Owner authorizes a specific next action?}
  G -->|No| S[Stop at owner review]
  G -->|Yes| N[Separate task under existing SARA controls]
```

Every recorded handoff includes taskId, inputVersion, agent, artifact, evidence,
status, unresolvedIssues and nextAction. Missing gates never average into a pass.
Review is the only allowed outcome. There is no approval flag or external action
executor. The owner request authorized local delivery only.

## Boundaries and recovery

- [Contract](../scripts/change-review/contract.ts) and [collector](../scripts/change-review/collect.ts)
  validate a closed objective, local origin string, commit objects and ancestry.
  This assumes a trusted checkout. Origin matching does not authenticate remote
  provenance. No fetch, checkout, raw diff logging or execution from the target.
- [Planner](../scripts/change-review/plan.ts) uses filename stems and named
  SARA integration cases. [Checker](../scripts/change-review/check.ts) independently
  compares object IDs and modes from recursive trees, target test membership,
  ordering, review-only scope and the full parsed report. Both use the same
  area rules. The golden test independently fixes the expected PR #200 plan.
  Associations are suggestions. No inference of test coverage or release safety.
- [Workflow](../scripts/change-review/workflow.ts) and [state](../scripts/change-review/state.ts)
  use the existing canonical JSON and SHA-256 utility. Each job has an ignored
  .cache/change-review directory, an OS lock, atomic component snapshots, one
  report and separate run receipts. Cache contents are disposable. Keep the
  versioned work card and evidence for durable decisions. No kernel state,
  financial history or policy changes. Only use public SARA paths with no
  sensitive identifiers in filenames. Keep raw logs and private material out.
- An interrupted collector leaves any validated sibling reusable. A new run
  rechecks the actual trees. A damaged report triggers reconstruction. An
  invalid component triggers selective collection. These are the two allowed
  repairs. Fresh disagreements stop. Preserve input, identify the failed
  assertion, change one cause, rerun the exact failing case and regression suite.
  No timer or automatic retry. Future external work must reconcile any uncertain
  receipt with its destination before a new request.
- Incorrect assumption or missing input requires a corrected objective or range.
  Code defects and integration mismatches require an isolated repair and fresh
  evidence. Missing dependencies, tool limits and environment failures require
  restoring the prerequisite. Resource limits require a smaller comparison.
  Permission failures go to the owner. Never relax a gate. Logs contain
  bounded categories, commit IDs, test paths, digests and measurements.
- Bounds per invocation include 1 KiB intake, 300 changes, 220-character safe
  paths, 2 MiB per Git output, 5 seconds per Git command, at most two simultaneous
  Git reads, nine Git reads cold or seven on reuse, and five seconds waiting for
  a job lock. Use local Linux filesystems with flock. No power-loss or distributed
  lock guarantee. Use at most three active specialists in the reusable skill,
  with scoped handoffs, inherited authorized models and no nested workers.

## Verification record and project memory

Local branch `codex/sara-change-review` started from a clean GitHub
`BoneManTGRM/SARA` main at `dcfb6ac3df4bc02ffeaf8c1ef566c619e1e0d630`.
GitHub metadata, remote symbolic HEAD and the checkout agreed. The implementation
checkpoint is `0135d22006ae8ce40458bf006fb2af4d30d82dee`, tree
`501466c3c54abd4eaa169d66f9d8ef2a54ebb267`.
`git diff --binary dcfb6ac 0135d22 | sha256sum` exited 0 with
`ec604378c85cc17c5c384873f243a84e58815a7914c64dbb52297f3b3f48dcff`.
Documentation and saved evidence follow separately.

The project already has a TypeScript kernel, TGRM, private memory, Genome
Lab, an owner dashboard, provider adapters, and release controls. This candidate
uses its test conventions, canonical hashing and work cards. It needs neither
a standalone Agents SDK nor a second service. Existing AGENTS.md remains the
governing contract. No new authority was added. Codex handles viewing and
responding to a brief from a phone, so saraseed.app requires no changes.

Codex CLI 0.172.0-alpha.2 and real delegation were available. The live catalog
listed gpt-6.3-astra as the highest capability option. Workers inherited the
session settings. Exact serving revisions, billing and token usage were not
independently observable. No model override, new subscription or SDK key.
Checked [subagent docs](https://learn.chatgpt.com/docs/agent-configuration/subagents),
[skills](https://learn.chatgpt.com/docs/build-skills), [instruction lookup](https://learn.chatgpt.com/docs/agent-configuration/agents-md)
and the [matching CLI role loader](https://github.com/openai/codex/tree/rust-v0.172.0-alpha.2/codex-rs/agent-roles/src).
All six TOML definitions and skill front matter parsed. Automatic discovery in
a fresh trusted Codex session remains UNVERIFIED. Use the skill file and prompts
directly as fallback. Prompt restrictions do not grant or enforce OS permissions.

### Mandatory local verdicts

The [card](work-cards/change-review.md) predates implementation. The first
four gates run on every report. The fifth is a release qualification of the
workflow itself. A successful CLI call alone cannot satisfy it.

| Gate | Verdict | Evidence |
|---|---|---|
| 1. Binding | PASS | Exact ancestor pair and version matched. Wrong origin, reversed revisions, extra authority and symbolic input rejected. |
| 2. Inventory | PASS | All nine paths and statuses matched two trees. Omitting one failed inventory. |
| 3. Plan | PASS | Nine distinct target tests verified by Git. Invented test failed plan. Two explicit manual paths. |
| 4. Delivery | PASS | Independent read of report.json passed. Changing disposition to APPROVED failed. Original preserved. |
| 5. Reliability | PASS | Seven tests passed. Concurrent callers collected 2 and 0 components. Forced exit 77 left one component. Resume collected one. Two explicit repairs restored the original digest. |

Canonical report SHA-256
`0e03e05cb1c91d2c53f96fbf76b7f62a74bca60446e9f9bd335744bf8936356b`.
On-disk pretty JSON SHA-256
`92d972ec08d517c0a5ba0c9e852762f2c1edd5ccc4c0da5ab3ce82700d777a1e`.
The report never asserts that the suggested application tests passed.

| Command | Exit and outcome |
|---|---|
| `node scripts/change-review/run.ts tasks/pr-200.json` twice and the check command above | 0 each, same report and canonical digest. First run 67 ms internally, second 77 ms. |
| `node --test tests/change-review.test.ts` | 0, 7/7 including four corrupted examples checked through the CLI. Shallow clones may skip the historical case. Full history present here. |
| `node --experimental-transform-types --test tests/{change-review,policy,second-brain-answers,second-brain-evaluation,second-brain-ui-race}.test.ts` in Bash | 0, 20/20 including 13 existing tests. |
| `node --experimental-transform-types proof/change-review-pr200.ts` | 0, stale blob reproduced and prevented in VM. Independent verifier confirmed both observations and the control. |
| `node proof/change-review-benchmark.ts` | 0, 10 equal pairs on PRs #198 and #200. |
| `npm run typecheck` | 127 at baseline, tsc absent. Strict typecheck BLOCKED. |
| `npm run verify` | 1, tsx absent before tests load. Repository gate BLOCKED. No claim of passing the full suite or CI. |

The initial black-box test exited 1 before the runner existed. Node's default
strip mode could not parse existing parameter properties. The transform flag
recovered the four compatible existing suites. Five other recommended suites
import the kernel and require TypeScript. The VM proof initially needed a
synthetic anchor click implementation, now inert. The false-claim checks
remain unchanged. Source, deployment configuration, DNS, NICO, schedules
and other repositories were untouched.

### Efficiency and remaining work

Five fresh/replay pairs per revision ran serially in isolated Git fixtures.
All 20 invocations passed on first attempt with zero human interventions
inside the runs. Ten distinct fixture jobs covered two logical inputs. Reuse
avoided 20 redundant producer reads and kept both tree checks. Median internal
time fell from 74 to 49.5 ms. Median wall time including Node startup was
226.5 to 233 ms. No end-to-end speedup established. Maximum parent RSS
60,640 KiB excludes Git child processes. External actions, provider calls
from the CLI, new charges and added monthly commitments were zero. Codex
session cost and human time saved are unknown.

The largest observed repeated setup failure was missing locked development
dependencies. The most repeatable avoidable work in a successful review was
recollecting immutable Git facts. Keep verified reuse for deduplication.
A separate self-check of `dcfb6ac` to `0135d22` returned 20 files and 18
manual paths. A filename heuristic misses grouped test suites. Measure an
explicit directory mapping next, with the two historical inputs as controls.
No automatic changes to rules, budgets or verification criteria.

## Release and rollback

Team status is DESIGNED, IMPLEMENTED, LOCALLY TESTED and INTEGRATION VERIFIED
for the offline review workflow only. Full SARA compatibility is BLOCKED.
No deployment or production verification. Website status is unchanged,
outside this candidate. No site preview, mobile qualification or hosted access.

1. With explicit install approval, restore locked dependencies locally using
   `npm ci --ignore-scripts --no-audit --no-fund`. Check environment-specific
   native prerequisites separately. Run focused tests and `npm run verify`.
   Resolve any failures without changing standards. Recheck the exact candidate.
2. Confirm the diff and any CI consequences with the owner before a remote
   push or PR. Main pushes and PRs run CI. Main pushes also trigger self-build
   and CodeQL. Self-build has an existing hourly schedule. Other main workflows
   have path filters. Railpack describes a build, not proof of domain mapping.
   No production route is needed. Any later promotion starts at CANARY and
   requires authenticated, exact-target owner approval.
3. To leave the local candidate, first check `git status --short`. In a clean
   checkout use `git switch main`. Keep the candidate branch, audit records
   and ignored evidence. For a future merged rollback, prepare a reviewed
   revert of the candidate commits. No database or DNS rollback is needed.

### Seven days, on request only

| Day | Measurable step |
|---|---|
| 1 | Restore dependencies if approved and record the full gate. |
| 2 | Exercise role discovery in one fresh trusted Codex session. |
| 3 | Compare directory mapping against three pinned ranges and count missed suites. |
| 4 | Review stale export trial with the owner and decide whether to open a separate site work card. |
| 5 | Stress ten duplicate requests and a mid-write interruption on a disposable checkout. |
| 6 | Measure cold and repeat cost on a larger range. Report median and tail latency. |
| 7 | Compare failures, reviewer time and unresolved gaps, then request a decision on one candidate. |

Weekly message for Codex, unscheduled

> Review the past seven days of SARA CR-1 evidence. Group by taskId and
> inputVersion. Count unique jobs, replays, first-pass results, failed gates,
> targeted repairs, recoveries, interventions, elapsed time and resource use.
> Separate measured costs and savings from unknowns. Identify the largest
> repeated failure, compare one isolated improvement on the same fixtures and
> report regressions, evidence, rollback and the owner decision needed.
> Do not adopt, publish, install, contact anyone or schedule anything.
