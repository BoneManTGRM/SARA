#!/usr/bin/env bash
# Local entry point. Preserve SARA's benchmark-pinned package manifest.
set -euo pipefail
cd "$(dirname "$0")/.."

case "${1:-}" in
  build)
    exec node --experimental-strip-types scripts/site-replay.ts --build ;;
  check)
    node --experimental-strip-types scripts/site-replay.ts --build
    node --experimental-strip-types proof/site-replay.ts
    python3 proof/site-health-test.py
    exec python3 -u proof/site-replay-browser.py ;;
  live)
    node --experimental-strip-types proof/site-replay.ts
    exec python3 -u proof/site-health.py --live ;;
  owner)
    exec node --import tsx scripts/preview-agent-studio.ts ;;
  *)
    echo 'Usage: scripts/studio.sh {build|check|live|owner}' >&2
    exit 2 ;;
esac
