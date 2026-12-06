#!/usr/bin/env bash
# Bundle the app (src/app.js) and copy the sql.js-httpvfs worker + wasm into the site root (..)
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules ] || npm install
npx esbuild src/app.js --bundle --minify --format=iife --target=es2020 --outfile=../app.js --log-level=warning
cp node_modules/sql.js-httpvfs/dist/sqlite.worker.js ../sqlite.worker.js
cp node_modules/sql.js-httpvfs/dist/sql-wasm.wasm ../sql-wasm.wasm
printf 'User-agent: *\nDisallow: /\n' > ../robots.txt
touch ../.nojekyll
echo "built -> $(cd .. && pwd)"
