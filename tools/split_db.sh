#!/usr/bin/env bash
# Split a SQLite file into fixed-size chunks for sql.js-httpvfs ("chunked" server mode)
# usage: split_db.sh DB.sqlite OUTDIR [CHUNK_MB]
set -euo pipefail
DB="$1"; OUT="$2"; CHUNK_MB="${3:-25}"
mkdir -p "$OUT"
rm -f "$OUT"/db.sqlite3.* "$OUT"/config.json
BYTES=$(stat -c %s "$DB")
PAGE=$(python3 -c "import sqlite3,sys; print(sqlite3.connect(sys.argv[1]).execute('pragma page_size').fetchone()[0])" "$DB")
CHUNK=$((CHUNK_MB * 1024 * 1024))
split -b "$CHUNK" -d -a 3 "$DB" "$OUT/db.sqlite3."
cat > "$OUT/config.json" <<EOF
{
  "serverMode": "chunked",
  "requestChunkSize": $PAGE,
  "databaseLengthBytes": $BYTES,
  "serverChunkSize": $CHUNK,
  "urlPrefix": "db.sqlite3.",
  "suffixLength": 3,
  "cacheBust": "$(date +%s)"
}
EOF
echo "db bytes=$BYTES page=$PAGE chunks=$(ls "$OUT"/db.sqlite3.* | wc -l) of ${CHUNK_MB}MB"
