#!/usr/bin/env bash
# Kept for muscle memory: the page copies are made at build time now, so this is the build.
set -euo pipefail
exec node "$(cd "$(dirname "$0")" && pwd)/build-site.mjs" "$@"
