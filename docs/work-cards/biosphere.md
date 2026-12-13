# AS-4 · SARA

Local Genome Lab candidate based on the clean Studio commit 0c0bb66 on
`codex/sara-skyline`. The owner requested a new landmark named SARA.

## Mandatory local checks

1. Replace the central block with an original, legibly named building.
   Check actual rendered frames on desktop and the two narrow touch layouts.
2. Preserve active handoffs, including the parallel phase, playback, pause,
   scrubbing and reduced motion. Keep the building independent of the wall clock.
3. Make the building's SARA sign a route into the existing Deck. Keep playback
   position and selection on the way in and back. Preserve keyboard access.
4. Preserve all authentication, integrity and no-duplicate checks. Keep
   private data out of the public shell. No new dependencies or new services.
5. Re-run the local studio proof, focused tests and repository gate, and
   record the results separately. No push, hosted preview or deployment.

## How to enter SARA

In Network, tap the glowing **SARA** letters at the middle of the
building or focus the sign and press Enter. The workshop opens through
a ring of light. With reduced motion enabled, it opens immediately.
Select Network to go back. The keyboard focus goes to the return button
when you enter. An open inspector stays open. Both views share the same
replay clock and the selected handoff.

Use the existing local workflow from a trusted checkout of SARA with
Git history, Linux flock and Node 24.

```sh
mkdir -p .cache/studio
node --experimental-transform-types --import ./proof/studio-without-compiler.mjs scripts/preview-agent-studio.ts > .cache/studio/session.json
```

Find the loopback URL and temporary directory in `.cache/studio/session.json`.
Use the private `access` file from that directory only in the Owner access
dialog on that local page. Never send or log the value. This GET-only
launcher shuts down after 20 minutes or Ctrl+C. The explicit fixture supplies
missing syntax-kind constants for local preview and HTTP tests only. Omit
the import when the locked dependencies are installed.

## Design and limits

Branch `codex/sara-biosphere` starts at
`0c0bb665d529412628ebfe790c7b037c06a510f4`. See the
[Studio guide](skyline.md) for report search, evidence and architecture.

- `src/agent-studio/sara.js` draws the glass conservatory, flowering tree,
  illuminated skybridge, suspended crystal and curving galleries. The
  branch and blossom artwork uses a fixed seed and a single cached canvas.
  Orbiting lights, falling petals, lifts, signals and projected crystal
  facets all follow the existing playback time. The name is drawn with
  custom paths, so no font download is required.
- `network.js` routes the existing six agent paths to SARA. Gallery and
  crystal colors follow the active agents, including both parallel roles.
- `src/agent-studio.ts` assembles the existing opt-in Studio. Its template,
  style and script provide an accessible sign, focus return, optional
  entrance animation and shared view selection. No new network or job APIs.
- The sky, moving crew and building visualize the recorded PR #200 review.
  The time scale and building effects are illustrative. Entering the Deck
  only changes the view. The sign does not confer owner access.

## Evidence and boundaries

All five local checks passed. The repository-wide release gate is separate.

1. **PASS**. Reviewed recorded frames at 1440×960, 1024×860, 390×844
   and 320×680. The SARA lettering was visible at all four sizes. All six
   agent names cleared the sign and the playback controls.
2. **PASS**. Parallel selection, pause, seek, speed, looping and handoffs
   passed. The proof hashed all canvas pixels twice 350 ms apart in six
   reduced-motion scenarios. The frames were identical for each pair.
3. **PASS**. Chromium mouse, keyboard and simulated touch round trips from
   the SARA sign through Deck to Network retained the paused position and
   both selected roles. An additional phone check verified that Nova's
   inspector remained open and the entry effect respected reduced motion.
4. **PASS**. Signed-out access, repeated taps, tampering and a late response
   after lock remained covered. Each normal session read the review once.
   The browser proof passed 15 scenarios. No physical iPhone or Safari test.
5. **PASS** for local delivery. Both browser recordings and the accelerated
   animation decoded with FFmpeg. The desktop loop is 36 s at 1440×1060.
   The 24 s mobile walkthrough uses 1.5× playback and simulated touch
   at 390×844 with 2× capture. These are browser frames sampled at
   controlled playhead positions. No hosted preview or deployment.

Commands from the SARA root, all exit 0. The browser proof expects the
default review, Python Playwright, /usr/bin/chromium and the launcher above.

```sh
for f in src/agent-studio/*.js; do node --check "$f"; done
node --experimental-strip-types --test --test-name-pattern='projection|delivery' tests/change-review-view.test.ts
node --experimental-transform-types --import ./proof/studio-without-compiler.mjs --test tests/change-review-view.test.ts tests/second-brain-ui-race.test.ts tests/second-brain-http.test.ts tests/project-report.test.ts tests/change-review.test.ts
python3 -u proof/agent-studio-browser.py
git diff --check
```

Six native tests passed. Those tests are included in the combined 24/24
with the compiler fixture. The full gate is **BLOCKED**. `npm run verify`
exited 1 when the missing tsx loader prevented 272 test files from starting.
`npm run typecheck` exited 127 because tsc is missing. No installation or
change in release standards. The candidate hash from
`git diff --binary 0c0bb66 HEAD -- src proof | sha256sum` is
`eb306859834c9046d5dab24e562e3374acc7193023380fb4e231b45605d994b2`.

The Studio is implemented and integration verified locally within this scope.
The public site is unchanged. The previous [hosting findings](agent-studio.md)
and [release requirements](mission-control.md#release-and-rollback) still
apply. To restore the previous look, stop the local process, confirm a clean
tree with `git status --short` and run `git switch codex/sara-skyline`.
