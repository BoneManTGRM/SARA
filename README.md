# SARA + SEED World

**Self-Directed Autonomous Realization Agent** · [saraseed.app](https://saraseed.app)

The owner-controlled system that doesn’t start over.

## Agent Studio and site checks

[Open the SARA replay](https://saraseed.app/sara). Tap the SARA sign to
enter the workshop, or select an agent to inspect its role. The public
page plays back a verified review. It cannot start a job or show a private
report. See the [release record](docs/work-cards/sara-release.md).

Use a full SARA checkout on Linux with Node 24 and `flock`. From the repository root, run
`scripts/studio.sh check` to verify the pinned change review, build the display-only replay
and exercise it in Chromium. The browser checks use Python Playwright and
`/usr/bin/chromium`. To build just the offline file, run `scripts/studio.sh build`
and open `.cache/site-replay/sara.html`. Neither command needs a model API key.

Run `scripts/studio.sh live` after the local checks to compare the public release
with that exact file and check the existing Silver Screen links and assets. A
missing route, broken link or different release exits nonzero. This check makes
anonymous HTTPS reads and cannot deploy. The live domain uses a separate
ChatGPT Sites project. A GitHub update alone does not publish it.

With the locked development dependencies available, `scripts/studio.sh owner` starts the
authenticated local review on loopback for 20 minutes. See the
[owner instructions](docs/work-cards/biosphere.md#how-to-enter-sara) and the
[latest checks and rollback](docs/work-cards/sara-release.md).

## Kernel and capabilities

SARA now has a deliberately small self-development bootstrap around the original TGRM engine. It is not the full SEED World roadmap. It is only the machinery required to remember, create bounded work, quarantine candidate changes, verify them, and keep production and money under owner control.

The complete revenue-gated design is preserved in [the definitive master plan](docs/SARA_SEED_MASTER_PLAN.md).

The first bounded commercial implementation is documented in [the $50 revenue pilot](docs/REVENUE_PILOT_50.md). It adds a durable, deduplicated opportunity queue; a fixed catalog of four `$79–$149` public-repository services; zero-cost skill-gap work cards; collected-revenue and owner-approval gates; expiring worker leases; anonymous read-only GitHub evidence pinned to an immutable commit; typed role packets; independent verification; and an owner-review delivery stop. Its bounded multi-model seam uses GPT-5.6 Luna as the cheapest paid default and Gemini 3.8 Flash only as a policy-constrained fallback/challenger. It does not activate paid infrastructure or external commercial authority.

The [operational-skill layer](docs/OPERATIONAL_SKILL_LAYER.md) adds a proprietary SARA implementation of progressive skill routing. Repository-derived, paper-derived, and experiment-derived candidates must retain immutable source and license evidence, pass existing isolated Genome Lab checks, and stop at SHADOW. Only an exact owner-approved promotion makes a candidate loadable, and routing grants no execution, credential, spending, deployment, contact, or delivery authority. No third-party skill collection is bundled or bulk-imported.

The authority-bound capability substrate includes a pure `service-opportunity-generator` that turns supplied public demand observations and current qualified capability contracts into deterministic SHADOW service candidates. It requires source-host diversity, capability evidence, comparable-price observations, and delivery ceilings; it recommends no price and grants no outreach, publication, contract, spending, or work authority. The authenticated generic capability API exposes the result for owner review while the kernel records only its bounded receipt.

## Bootstrap economics

- New monthly recurring-cost target: **$0**
- Unearned expansion budget: **$0**
- Owner-funded recurring ceiling: **$300/month maximum**, never a target
- Reinvestment: only from realized distributable profit, inside the protected 25–50% band
- Owner distribution: protected at 50–75%
- Whole-cent rounding: allocations are clamped to the protected band; an indivisible cent remains an unspendable carry until a compliant split is possible
- Self-development work cards may reserve only the uncommitted, realized SARA Compound Reserve; before revenue that amount is $0

The purchased domain is the only current external cost. The bootstrap does not require Neon, paid hosting, queues, monitoring, model API subscriptions, or permanent background agents.

## Self-development kernel

```text
valuable objective
  → capability gap
  → bounded work card
  → Genome Lab candidate
  → candidate-bound evidence
  → shadow
  → owner-approved canary
  → broader production only through staged proof
```

The kernel provides:

- a checksum-locked Constitution;
- a truthful family-stewardship duty: loyal and protective behavior without human impersonation or false claims of consciousness;
- machine-enforced protected actions and emergency stop;
- a kernel-private append-only, hash-chained event store with a cross-kernel writer lock for memory, audit, jobs, ledger, capabilities, and mutations;
- the $0 bootstrap target and $300 hard ceiling;
- realized-profit accounting that excludes projections and uncollected revenue;
- capability-gap compilation into testable work cards;
- SANDBOX → SHADOW → CANARY → LIMITED PRODUCTION → BROADER PRODUCTION gates;
- one authenticated owner dashboard and backend whose owner capability is token-verified and bound to the durable state;
- a responsive, near-future SEED World command-center interface with a truthful locked public state and no external fonts, trackers, or assets;
- a provider-neutral, zero-cost coding-executor handoff for the next bounded mutation;
- a built-in deterministic coding child that writes a real TypeScript skill scaffold inside Genome Lab, compiler-checks it, hashes it, and records kernel-executed evidence without touching production.
- an owner-controlled self-build cycle that invokes a replaceable candidate generator and accepts either a small pure `runSkill(input)` module or a complete bounded multi-file TypeScript program;
- a program-builder boundary that requires `src/index.ts`, multiple source modules, independent test modules, dependency-free relative imports, strict type checking, and a restricted test process with no network, child-process, or filesystem-write permission;
- durable job states and an exhaustive candidate digest, with successful self-built skills and programs stopping automatically at SHADOW and failed candidates leaving an immutable audit outcome instead of a production change.

Real bank, payment, tax, beneficiary, and legal-entity actions are deliberately not autonomous. SARA may research and prepare them, but the account belongs to the owner or an owner-controlled legal entity and each consequential action requires target-bound owner approval. The ledger must preserve income truth; tax evasion and identity impersonation are prohibited.

The dashboard labels SARA's earned 25–50% allocation as the **SARA Compound Reserve**. It begins at $0 and represents only her share of collected, realized distributable profit. It is an internal capital account until the owner establishes a legally titled, segregated bank or payment subaccount; the bootstrap cannot open, fund, or connect one by itself.

The selected family-succession model makes `spouse` the primary recipient at 100%, including when the owner is unavailable or deceased. After a spouse-death/incapacity scenario, `owner` and `child` receive 50% each; if the owner is already unavailable or deceased, `child` receives 100%, and if the child is unavailable the owner receives 100%. After a separation or owner-revocation scenario, `owner` receives 100%, falling through to `child` only if the owner is unavailable. The kernel accepts a scenario only from the exact authenticated constitutional owner with approval bound to the complete amount, eligibility flags, status, evidence class, and non-zero evidence digest. The result explicitly reports `OWNER_ATTESTED_SCENARIO_ONLY`, `externalAuthorityVerified: false`, and `UNCONFIGURED_PENDING_LEGAL_INSTRUMENT`. It is a tested calculation, not an active payment instruction or proof of a legal event. SARA may not infer relationship status from behavior. Personal identities never belong in source control, and legal activation remains locked pending actual authoritative documents, accounts, qualified review, and a successor human fiduciary.

Run the complete local proof:

```bash
npm install
npm run verify
```

Start the owner dashboard locally:

```bash
export SARA_OWNER_TOKEN="$(openssl rand -hex 32)"
export SARA_OWNER_TOKEN_SHA256="$(printf %s "$SARA_OWNER_TOKEN" | sha256sum | cut -d' ' -f1)"
npm start
```

Open the local dashboard, choose **Unlock owner controls**, and paste the value held in `SARA_OWNER_TOKEN`. The server verifies it in constant time and the kernel issues an owner capability bound to the state’s original authentication digest; caller-authored `authenticated: true` objects have no authority. `/health` remains readable so recovery can be verified during emergency stop. Never commit the token or its plaintext value.

The authenticated owner API exposes `GET /api/tools` for a truthful runtime-aware capability inventory and `GET /api/revenue-pilot/services` for the fixed commercial catalog. `POST /api/revenue-pilot/opportunities` accepts an optional `requestedServiceId`; it still creates only a reviewed plan, and fulfillment remains blocked until exact collected revenue and separate job-bound owner approval are recorded. These endpoints do not connect an external chat bot by themselves. A Telegram or site relay must call them server-to-server without placing owner credentials in a browser or chat transcript.

### Owner-controlled Base USDC checkout

The fixed service can accept exactly `149 USDC` on Base into an owner-controlled wallet without giving SARA a spending key. Checkout stays unavailable unless all of the following production variables are present and the terms digest exactly matches the compiled text:

```text
SARA_PAYMENT_WALLET_ADDRESS=0x...
SARA_TERMS_BUSINESS_NAME=...
SARA_TERMS_CONTACT_EMAIL=...
SARA_TERMS_GOVERNING_LAW=...
SARA_COMMERCIAL_TERMS_APPROVED_SHA256=...
SARA_BASE_RPC_URL=https://mainnet.base.org
SARA_PUBLIC_BASE_URL=https://sara-operator-production.up.railway.app
```

`SARA_PAYMENT_WALLET_ADDRESS` is a receiving address only. Never configure a seed phrase, private key, exchange credential, or spending key. The RPC URL must be credential-free HTTPS because it is treated as public read-only infrastructure.

The public API creates a unique job-bound invoice and verifies the canonical Base receipt, official USDC contract, exact atomic amount, exact recipient, successful transaction state, and at least 12 confirmations. It stores only digests for customer and transaction references. Confirmed payment does not queue work or record realized revenue until the authenticated owner approves that exact job. Fulfillment stops at private owner review, where a second distinct approval creates a revocable, 72-hour, three-download access link. Direct on-chain settlement has no card-style signed webhook, chargeback, or automatic refund; any refund is an owner-controlled new transfer outside SARA's authority.

Before creating an invoice, the public site may call `POST /api/public/revenue-pilot/preflight` with one canonical public GitHub repository URL, one supported goal, repository-authority confirmation, and explicit answers to every excluded-scope question. SARA performs one anonymous, read-only repository lookup and returns the fixed deliverables, exclusions, fit decision, evidence gaps, and safest next step. The preflight creates no job, reservation, payment intent, revenue record, work authorization, or delivery authority. Public preflight and payment-intent attempts share the existing five-per-hour client limit.

The local kernel server binds to `127.0.0.1` by default. Do not expose it directly to the public internet. The separate `saraseed.app` owner channel is served over HTTPS and keeps its session, rate limits, directives, and executor bridge at the Cloudflare boundary; it does not expose this local server.

The command-center design is deliberately aspirational while its claims remain literal: visitors see the visual direction and the $0 bootstrap promise, but durable memory, finances, jobs, capabilities, audit hashes, and mutation history stay locked until owner authentication. The interface uses only local HTML, CSS, and JavaScript, includes reduced-motion and mobile layouts, and does not add a recurring service.

The built-in coding system is deliberately bounded. It now proves the complete safe takeover seam—objective → generator → multi-file source → compiler → isolated tests → hashed artifact → durable SHADOW—but it is not an unrestricted unsupervised product developer. A model-backed executor can plug into the same `CandidateGenerator` contract without receiving secrets, production access, payment authority, or promotion authority. The owner API accepts a bounded skill or program proposal at `POST /api/jobs/:id/self-build`; this is authenticated and can never promote beyond SHADOW. Program candidates are limited to 24 files and 48 KiB, use no external dependencies, and cannot request filesystem, network, process, timer, or dynamic-code authority. CANARY and later stages require a locally re-verifiable artifact, kernel-executed evidence, and stage-specific approval from the authenticated constitutional owner. The exhaustive artifact tree—including paths, exact bytes, file types, and permissions—is re-hashed immediately before every promotion.

## Minimum site-to-draft self-build loop

The external loop remains deliberately narrower than a general coding agent:

1. The authenticated owner checks an explicit public-repository disclosure and creates either the fixed `$0` proof or one bounded pure-skill proposal on `saraseed.app`.
2. An hourly or owner-dispatched GitHub Actions job obtains a short-lived OIDC identity. The site accepts only the exact SARA repository, numeric repository and owner identities, default branch, workflow, audience, and GitHub-hosted runner.
3. The site atomically leases at most one approved directive. The executor checks the generalized `$0` queue first and preserves the fixed proof as a recovery path.
4. The SARA kernel compiles the work card and either runs the fixed generator or replays a site-supplied free-model proposal as untrusted input. In both cases Genome Lab independently applies source restrictions, compiles and behaviorally tests the isolated skill, hashes the complete artifact, records the job and mutation, and stops at `SHADOW`.
5. The publisher re-hashes the artifact, copies only the authorized candidate source, verifier, manifest, and verification record, runs the complete repository verification, creates a unique candidate branch, and opens an open **draft** pull request.
6. The site stores the zero-cost result, candidate and source hashes, exact commit and draft PR, verification hashes, and lessons. It rejects expired claims, replay, non-zero cost, unsafe states, and non-draft evidence.

The GitHub workflow has no model, account, payment, merge, deployment, Constitution, secret-administration, tool-use, or production authority. A free model may propose pure code and behavioral examples at the site boundary, but the proposal receives no credentials or runtime authority and is rejected unless the local kernel independently verifies it. GitHub tokens remain short-lived inside the GitHub runner; no GitHub credential is stored by the site. Candidate retries may reuse only an identical recorded branch and draft PR and never overwrite an existing branch.

The deliberate stopping point is the safe takeover boundary: SARA can accept, write, test, and reject a bounded pure skill or multi-file TypeScript program and publish verified source as a reviewable draft PR. She cannot edit the champion, install arbitrary packages, use credentials, merge, deploy, spend without an earned budget, or open financial accounts. Any broader coding capability must pass the same work-card, Genome Lab, verification, draft-only, and owner-promotion boundaries. No bank, paid API, new account, merge, or production deployment is silently provisioned.

### Free-model recovery path

If the site-to-executor queue is unavailable, an owner may manually dispatch **SARA free-model self-build** from GitHub Actions. The workflow requires a bounded objective plus an explicit public-draft checkbox. It makes one request to the fixed Cloudflare Workers AI model `@cf/zai-org/glm-4.7-flash` and, only when the resulting proposal is rejected after generation, permits one final repair request containing that rejected proposal. Both outputs are untrusted; the existing Genome Lab restrictions and behavioral verification still decide whether work stops as a draft `SHADOW` pull request or fails closed.

This recovery path is locked to a Workers **Free** account. Add `CLOUDFLARE_ACCOUNT_ID` and a restricted `CLOUDFLARE_API_TOKEN` as GitHub Actions repository secrets; never place either value in an objective, workflow input, issue, log, or committed file. Do not use this workflow after upgrading Workers: its `$0` guarantee depends on the Free plan failing closed when the daily allocation is unavailable. The workflow has no schedule, unbounded retries, paid overflow, merge, deployment, outreach, contract, account, payment, or production authority. A path-filtered repository authorization marker may activate one named objective once; unrelated future pushes cannot activate it.

SARA is a repair layer around a frontier LLM. It does not make the model smarter. It makes the *system* stay intact:

1. **Test** the output against rules and the last verified-good snapshot
2. **Detect** the exact break
3. **Repair** the smallest useful unit — not the whole answer
4. **Verify** — if the patch is worse, roll it back
5. **Keep** what survived

That loop is **TGRM** (Targeted Gradient Repair Mechanism). **RYE** (repair yield per energy) is the score: how much constraint-hold you got per token, or per local patch.

### Durable Reparodynamics learning

Production boot applies a versioned, digest-bound Reparodynamics curriculum to SARA's existing memory fabric. Each paid Luna role receives only bounded global and service-scoped memories; stale and superseded records are excluded, customer scopes remain isolated, and the context digest is preserved in the work packet. Repository investigation and report compilation use medium reasoning, while the independent verifier uses high reasoning, all within the existing task and `$3` job ceilings.

SARA records a service lesson only from measured outcome evidence. A successful lesson requires both a distinct independent-verifier receipt and the deterministic report compiler's digest. A verifier rejection may be recorded as a measured failure, but raw prompts, raw outputs, credentials, and customer-private text are never copied into durable learning. Identical lessons are content-addressed so replay and restart do not create duplicates. One passing cycle remains scoped evidence rather than a universal rule.

## Proof (run this)

```bash
npm install
npm test
npm run demo
npm run proof:self-build
```

`npm run demo` runs the same weekend-plan sample the product ships with:

| | TGRM off | TGRM on |
|---|---|---|
| Coffee / espresso | still there | gone |
| Walk | missing | added |
| Farmers market | kept | kept |
| Hold | 1/3 | 3/3 |
| Method | none | local patch |

Same text. Same rules. Off is broken. On is intact. That is the product.

## Engine

Portable TypeScript. No model required for local repair.

```
tgrm/
  detect.ts   cheap constraint checks
  repair.ts   surgical local patch
  verify.ts   hold + retain floor (rollback if rewrite)
  loop.ts     TEST → DETECT → REPAIR → VERIFY
  rye.ts      yield / energy
```

```ts
import { runTgrm, compareTgrm, SAMPLE_TEXT, SAMPLE_CONSTRAINTS } from "./tgrm/index.ts";

const { on, off } = compareTgrm({
  text: SAMPLE_TEXT,
  constraints: SAMPLE_CONSTRAINTS,
});
```

`runTgrm({ text, constraints, tgrmEnabled })` is the whole product.

## Rules

| Kind | Meaning |
|---|---|
| `must_not` | Banned term (aliases allowed) |
| `must_include` | Required term |
| `keep_fact` | A fact that must survive the patch |

Detection is deterministic. The expensive model is used only to **generate** and, if a local patch is not enough, to **hard-repair**. Verify is cheap again.

## What SARA is not

Not AGI. Not a new foundation model. Not a tutorial on Reparodynamics. Intelligence stays in the base model. SARA adds intactness.

---

Reparodynamics · TGRM · RYE
