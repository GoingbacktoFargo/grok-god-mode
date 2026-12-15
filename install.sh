#!/usr/bin/env bash
# grok-god-mode installer. Run it in the root of your project:
#   curl -fsSL https://raw.githubusercontent.com/chuplung/grok-god-mode/main/install.sh | bash
# Extra flags go to `godmode.py init`, for example: ... | bash -s -- --ci
set -euo pipefail

REPO="https://github.com/chuplung/grok-god-mode"
TARGET="$PWD"

command -v python3 >/dev/null || { echo "python3 is required"; exit 1; }

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

if command -v git >/dev/null; then
  git clone --depth 1 --quiet "$REPO" "$TMP/gm"
else
  curl -fsSL "$REPO/archive/refs/heads/main.tar.gz" | tar xz -C "$TMP"
  mv "$TMP/grok-god-mode-main" "$TMP/gm"
fi

python3 "$TMP/gm/godmode.py" init "$TARGET" "$@"
