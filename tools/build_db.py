#!/usr/bin/env python3
"""Build a compact SQLite + FTS5 database from kogama_archivo_parte_N.jsonl.gz files.

usage: build_db.py OUT.sqlite part1.jsonl.gz [part2.jsonl.gz ...]
"""
import sys, gzip, json, sqlite3, os, time

OUT = sys.argv[1]
FILES = sorted(sys.argv[2:])
PAGE = 4096

if os.path.exists(OUT):
    os.remove(OUT)
db = sqlite3.connect(OUT)
db.executescript(f"""
PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF; PRAGMA page_size={PAGE};
PRAGMA cache_size=-600000; PRAGMA temp_store=FILE;
CREATE TABLE types(id INTEGER PRIMARY KEY, name TEXT UNIQUE);
CREATE TABLE users(pi INTEGER PRIMARY KEY, u TEXT, n INTEGER);
CREATE TABLE posts(i INTEGER PRIMARY KEY, pi INTEGER, t INTEGER, d INTEGER, m TEXT, ou TEXT);
-- the FTS index sees the message plus a synthetic type token (zqt<N>) so type filters stay inside the index
CREATE VIEW posts_v(i, m) AS SELECT i, m || ' zqt' || t FROM posts;
CREATE VIRTUAL TABLE fts USING fts5(m, content='posts_v', content_rowid='i',
    tokenize="unicode61 remove_diacritics 2", detail=none, columnsize=0);
CREATE VIRTUAL TABLE ufts USING fts5(u, content='users', content_rowid='pi',
    tokenize="unicode61 remove_diacritics 2", detail=none, columnsize=0);
CREATE TABLE daymap(d INTEGER PRIMARY KEY, imin INTEGER, imax INTEGER, n INTEGER);
CREATE TABLE stats(k TEXT PRIMARY KEY, v);
CREATE TABLE topusers(pi INTEGER PRIMARY KEY, u TEXT, n INTEGER);
""")

types = {}
def tid(name):
    if name not in types:
        cur = db.execute("INSERT INTO types(name) VALUES(?)", (name,))
        types[name] = cur.lastrowid
    return types[name]

def days(d):
    """'YYYY-MM-DD' -> days since 1970-01-01 (civil, no datetime overhead)."""
    y, mo, da = int(d[0:4]), int(d[5:7]), int(d[8:10])
    y -= mo <= 2
    era = y // 400
    yoe = y - era * 400
    doy = (153 * (mo + (-3 if mo > 2 else 9)) + 2) // 5 + da - 1
    doe = yoe * 365 + yoe // 4 - yoe // 100 + doy
    return era * 146097 + doe - 719468

users = {}   # pi -> [name_at_highest_id, count, highest_id]
daymap = {}  # day -> [imin, imax, n]
batch = []
n = 0
t0 = time.time()
for f in FILES:
    print("reading", f, flush=True)
    with gzip.open(f, "rt", encoding="utf-8") as fh:
        for line in fh:
            try:
                o = json.loads(line)
            except Exception:
                continue
            i = o.get("i"); pi = o.get("pi"); u = o.get("u") or ""
            m = o.get("m") or ""; d = o.get("d") or ""
            if i is None or pi is None or not d:
                continue
            cur = users.get(pi)
            if cur is None:
                users[pi] = [u, 1, i]
            else:
                cur[1] += 1
                if i >= cur[2]:
                    cur[0] = u; cur[2] = i
            dd = days(d)
            dm = daymap.get(dd)
            if dm is None:
                daymap[dd] = [i, i, 1]
            else:
                if i < dm[0]: dm[0] = i
                if i > dm[1]: dm[1] = i
                dm[2] += 1
            batch.append((i, pi, tid(o.get("t") or "?"), dd, m, o.get("ou")))
            n += 1
            if len(batch) >= 50000:
                db.executemany("INSERT OR IGNORE INTO posts VALUES(?,?,?,?,?,?)", batch)
                batch.clear()
                if n % 1000000 == 0:
                    print(f"  {n:,} rows  {time.time()-t0:.0f}s", flush=True)
if batch:
    db.executemany("INSERT OR IGNORE INTO posts VALUES(?,?,?,?,?,?)", batch)
print("posts read:", n, flush=True)
db.executemany("INSERT INTO users VALUES(?,?,?)", ((pi, v[0], v[1]) for pi, v in users.items()))
db.executemany("INSERT INTO daymap VALUES(?,?,?,?)", ((d, v[0], v[1], v[2]) for d, v in daymap.items()))
db.commit()
print("users:", len(users), "days:", len(daymap), flush=True)
_ov = db.execute("SELECT count(*) FROM daymap a JOIN daymap b ON b.d > a.d AND b.imin <= a.imax").fetchone()[0]
print("day ranges overlapping (non-monotonic ids):", _ov, flush=True)

print("stats...", flush=True)
total = db.execute("SELECT count(*) FROM posts").fetchone()[0]
imin, imax = db.execute("SELECT min(i), max(i) FROM posts").fetchone()
dmin, dmax = db.execute("SELECT min(d), max(d) FROM daymap").fetchone()
db.execute("INSERT INTO stats VALUES('posts', ?)", (total,))
db.execute("INSERT INTO stats VALUES('users', ?)", (len(users),))
db.execute("INSERT INTO stats VALUES('imin', ?)", (imin,))
db.execute("INSERT INTO stats VALUES('imax', ?)", (imax,))
db.execute("INSERT INTO stats VALUES('dmin', ?)", (dmin,))
db.execute("INSERT INTO stats VALUES('dmax', ?)", (dmax,))
db.execute("INSERT INTO stats VALUES('built', ?)", (time.strftime("%Y-%m-%d"),))
db.execute("INSERT INTO stats VALUES('types', ?)", (json.dumps(
    db.execute("SELECT t, count(*) FROM posts GROUP BY t").fetchall()),))
# posts per month (for the stats chart)
db.execute("INSERT INTO stats VALUES('months', ?)", (json.dumps(
    db.execute("SELECT strftime('%Y-%m', d*86400, 'unixepoch') ym, sum(n) FROM daymap GROUP BY ym ORDER BY ym").fetchall()),))
db.execute("INSERT INTO topusers SELECT pi, u, n FROM users ORDER BY n DESC LIMIT 200")
db.commit()

print("building fts...", flush=True)
db.execute("INSERT INTO fts(fts) VALUES('rebuild')")
db.execute("INSERT INTO fts(fts, rank) VALUES('pgsz', ?)", (PAGE - 46,))
db.execute("INSERT INTO fts(fts) VALUES('optimize')")
db.execute("INSERT INTO ufts(ufts) VALUES('rebuild')")
db.execute("INSERT INTO ufts(ufts) VALUES('optimize')")
db.commit()
print("indexes...", flush=True)
db.executescript("""
CREATE INDEX idx_posts_pi ON posts(pi);
""")
db.commit()
db.execute("VACUUM")
db.close()
print("done", OUT, round(os.path.getsize(OUT) / 1e6, 1), "MB", f"{time.time()-t0:.0f}s")
