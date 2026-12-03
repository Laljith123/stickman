#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
source_url="https://github.com/kaomei/stickman-video-director.git"
revision="c52c8d1d54d12b16d22260a1b70a33e23c822a3c"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
git -C "$tmp" init -q
git -C "$tmp" remote add origin "$source_url"
git -C "$tmp" sparse-checkout init --cone
git -C "$tmp" sparse-checkout set skills/directing-stickman-videos
git -C "$tmp" -c protocol.file.allow=never fetch --depth 1 --filter=blob:none origin "$revision"
git -C "$tmp" checkout --detach FETCH_HEAD
test "$(git -C "$tmp" rev-parse HEAD)" = "$revision"
src="$tmp/skills/directing-stickman-videos"
dest="$root/.agents/skills/directing-stickman-videos"
test -s "$src/SKILL.md"
test -s "$src/references/b6-character-binding.md"
test -s "$src/references/b6-dynamic-meme.md"
test ! -e "$dest" || { echo "Destination exists; preserve it and reinstall only after moving it aside."; exit 1; }
mkdir -p "$(dirname "$dest")"
cp -a "$src" "$dest"
cp "$tmp/LICENSE" "$dest/UPSTREAM-LICENSE"
printf '%s\n' "$revision" > "$dest/UPSTREAM-REVISION"
test -s "$dest/SKILL.md"
printf 'DIRECTOR INSTALL PASS: %s\n' "$revision"
