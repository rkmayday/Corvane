#!/usr/bin/env bash
# Publish the shareable copy of the site to GitHub Pages: https://rkmayday.github.io/Corvane/
#
# Builds a static export (STATIC_EXPORT=1, see next.config.ts) in a temporary copy of the repo, so a running dev
# server's .next folder is left alone, then force-pushes the built files to the gh-pages branch, which Pages serves.
# Run it from the repo root after committing: scripts/deploy-pages.sh
set -euo pipefail
export PATH="$HOME/.local/node/bin:$PATH"
root="$(cd "$(dirname "$0")/.." && pwd)"
remote="$(git -C "$root" remote get-url origin)"
rev="$(git -C "$root" rev-parse --short HEAD)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

rsync -a --exclude node_modules --exclude .next --exclude out --exclude .git "$root/" "$tmp/src-copy/"
ln -s "$root/node_modules" "$tmp/src-copy/node_modules"
(cd "$tmp/src-copy" && STATIC_EXPORT=1 npm run build)
out="$tmp/src-copy/out"

# Photos are referenced as plain "/arctic/..." paths, which the base path doesn't reach: point them under /Corvane.
grep -rlE "/arctic/" "$out" --include='*.html' --include='*.js' --include='*.css' --include='*.txt' | while read -r f; do
  perl -pi -e 's#(["'"'"'`(])/arctic/#$1/Corvane/arctic/#g' "$f"
done
touch "$out/.nojekyll" # serve the _next folder as is

cd "$out"
git init -q -b gh-pages
git add -A
git -c user.name="$(git -C "$root" config user.name)" -c user.email="$(git -C "$root" config user.email)" commit -q -m "Deploy $rev"
git push -q -f "$remote" gh-pages
echo "Published $rev to gh-pages: https://rkmayday.github.io/Corvane/"
