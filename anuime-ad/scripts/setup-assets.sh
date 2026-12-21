#!/bin/sh
# Copies the repo-owned assets this project renders with into public/ (gitignored).
# Usage: scripts/setup-assets.sh /path/to/anuime
set -e
A="${1:?path to the anuime repo}"
cd "$(dirname "$0")/.."
mkdir -p public/brand public/glb public/chars public/fonts
cp "$A/public/logo/dark_theme_logo.png" public/brand/
cp "$A/brand/anuime-logo-lockup.png" public/brand/
for c in kira mochi atlas; do cp "$A/public/characters/3d-models/$c-desktop.glb" public/glb/; done
for p in space-grotesk geist geist-mono; do cp "node_modules/@fontsource-variable/$p/files/$p-latin-wght-normal.woff2" public/fonts/; done
echo "Assets copied. Voice, music and SFX (public/vo, public/audio) come from ElevenLabs; see README."
