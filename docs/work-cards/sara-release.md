# RELEASE-1 · Agent Studio

2026-12-13 · Review branch `codex/sara-release`, based on
`dcfb6ac3df4bc02ffeaf8c1ef566c619e1e0d630` in BoneManTGRM/SARA.

[Silver Screen](https://saraseed.app/) now links to the
[SARA Agent Studio replay](https://saraseed.app/sara). Only the
display-only replay was published in the existing Sites project. The
owner Studio and the kernel remain separate. No remote job controls,
model services, automatic runs, DNS updates or new infrastructure.

## Reproduce

Use a full clone with the origin above, Linux x64, Node 24 and flock.
For local browser tests use Python Playwright with /usr/bin/chromium.
From the repository root, run the following commands.

```sh
scripts/studio.sh check
scripts/studio.sh live
```

The first command builds and checks the recorded review. The second
compares the public response to the local copy and checks Silver Screen.
Independent cold reviews can record a different completion order for
parallel steps. If hashes differ, compare the live SHA-256 with the
published value before diagnosing a release regression.

The shipped file is 3,539,140 bytes. Its SHA-256 is
`78aa41802f42ad30bdb19939be63b5365518d0d575bf76487f0a9f49201a4e59`.

For the private loopback Studio use `scripts/studio.sh owner` with the
locked dependencies. Use its temporary access file locally and close
the process when finished. Do not serve .cache or share the access file.

## Verification

- **PASS**. The pinned report was rechecked locally. Eight altered
  samples were rejected. The three simulated desktop and phone layouts
  passed playback, keyboard, failure handling and repeated-tap checks.
  The private Studio passed its 15 browser scenarios without the compiler
  fixture. No physical iPhone or Safari test.
- **PASS**. The existing Sites build and 120 Worker and application tests
  passed before publication. The source and compiled replay matched.
  Release packaging was corrected to include dist/server/index.js.
  No database schema, access setting or project identity changed.
- **PASS**. After publication, the root, /sara, /sara/, /aba, /owner and
  /owner/advanced returned the expected pages. Both replay URLs matched
  the exact tested bytes. The homepage retained its nine public assets
  and private launcher. The separate restricted offline link returned 401
  without sign-in. No private service or paid render was exercised.
- **UNVERIFIED**. The managed preview relay timed out and the shared
  browser failed to start. The hosted checks used HTTPS, with browser
  interaction verified separately on the exact replay artifact.

## Repository gates

Install only with authorization. The native checker script uses the
second lockfile under tools/native-checker. Use a normal system temp
directory outside the checkout because interruption tests copy part
of the repository into a temporary directory.

```sh
npm ci --ignore-scripts --no-audit --no-fund
node scripts/build-native-checker.mjs
npm run verify
```

The 35 focused tests and strict typecheck passed with locked dependencies.
The benchmark pins package.json exactly. Keeping the Studio commands in
scripts/studio.sh restored that pin without changing the test or lockfile.
The work cards from earlier stages retain their local branch and commit
references for traceability. Those local histories are separate from the
single consolidated GitHub review snapshot.

## Rollback

For the website, verify no newer release has intervened. With explicit
authorization restore the prior saved Silver Screen version 70 in the same
project, then verify the original homepage, assets, offline link and existing
routes. The expected pre-release response for /sara was 404. DNS stays
unchanged. For the repository, switching a clean checkout to main leaves
the review candidate available. No kernel production promotion is included.

The first full run also found a simulated purchase outside its fixed
September 2026 authorization window. Both operators used the fixture time,
but eligibility read the actual wall clock. The test now pins Date for that
single scenario and uses monotonic time for its two-second wait. All 40
operator and eligibility tests passed with the same assertions. Production
expiry checks and authorization rules are unchanged.

The code and test candidate digest is
`6c96a7d158ed6cf636e9d58292240c807a465341c82e86daac6fdc5f2a02b369`.
Reproduce with `git diff --binary dcfb6ac HEAD -- src scripts tests proof | sha256sum`.
