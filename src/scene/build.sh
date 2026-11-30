#!/bin/sh
# Rebundle the 3D scene: needs node. Output: assets/scene.js
set -e; here=$(cd "$(dirname "$0")" && pwd); w=${SCENE_WORK:-/tmp/bsoe-scene}; mkdir -p "$w"; cd "$w"
[ -d node_modules/three ] || npm i --ignore-scripts three@0.170.0 esbuild@0.24.0
cp "$here/scene.js" entry.js; cp "$here/models.js" "$here/land.js" .
node_modules/.bin/esbuild entry.js --bundle --minify --format=esm --target=es2020 --legal-comments=none --outfile="$here/../../assets/scene.js"
