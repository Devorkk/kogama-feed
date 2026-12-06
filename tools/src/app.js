import { createDbWorker } from "sql.js-httpvfs";

/* ---------- i18n ---------- */
const I18N = {
  es: {
    "nav.search": "Buscar", "nav.stats": "Estadísticas", "nav.about": "Acerca de",
    "hero.title": "Busca en el feed histórico de KoGaMa",
    "hero.sub": "{posts} publicaciones de {users} usuarios, del {dmin} al {dmax}. Todo se consulta en tu navegador.",
    "hero.loading": "Cargando la base de datos…",
    "search.ph": "Texto, usuario o ID de perfil…", "search.go": "Buscar",
    "f.type": "Tipo", "f.all": "Todos", "f.from": "Desde", "f.to": "Hasta", "f.order": "Orden",
    "f.newest": "Más recientes", "f.oldest": "Más antiguos",
    "foot.note": "Proyecto independiente de preservación · sin afiliación con KoGaMa® ni Multiverse ApS",
    "r.results": "resultados", "r.more": "más de {n} resultados", "r.none": "Sin resultados para esa búsqueda.",
    "r.users": "Usuarios que coinciden", "r.browse": "Últimas publicaciones", "r.searching": "Buscando…",
    "r.page": "Página {p}", "r.prev": "← Anterior", "r.next": "Siguiente →",
    "u.posts": "{n} publicaciones", "u.profile": "ID de perfil {pi}", "u.kogama": "perfil en KoGaMa",
    "u.notfound": "No hay ningún usuario con ese ID.", "u.wall": "Publicó en el muro de {ou}",
    "s.title": "Estadísticas del archivo", "s.posts": "publicaciones", "s.users": "usuarios", "s.days": "días con actividad",
    "s.range": "rango de fechas", "s.bytype": "Por tipo", "s.bymonth": "Publicaciones por mes", "s.top": "Usuarios más activos",
    "s.type": "tipo", "s.count": "publicaciones", "s.pct": "%",
    "t.status_updated": "estado", "t.wall_post": "muro", "t.game_published": "juego publicado",
    "t.badge_earned": "insignia", "t.marketplace_buy": "compra", "t.game_liked": "me gusta", "t.username_updated": "cambio de nombre",
    "a.title": "Acerca de este archivo",
    "err.load": "No se ha podido cargar la base de datos. Recarga la página; si sigue fallando, el servidor puede no admitir peticiones por rango.",
    "err.q": "La búsqueda no es válida. Prueba con palabras sueltas; puedes usar * al final para prefijos (p. ej. parko*).",
    "p.notfound": "Esa publicación no está en el archivo.", "p.one": "Publicación",
  },
  en: {
    "nav.search": "Search", "nav.stats": "Stats", "nav.about": "About",
    "hero.title": "Search the historical KoGaMa feed",
    "hero.sub": "{posts} posts by {users} users, from {dmin} to {dmax}. Everything runs in your browser.",
    "hero.loading": "Loading the database…",
    "search.ph": "Text, username or profile ID…", "search.go": "Search",
    "f.type": "Type", "f.all": "All", "f.from": "From", "f.to": "To", "f.order": "Order",
    "f.newest": "Newest first", "f.oldest": "Oldest first",
    "foot.note": "Independent preservation project · not affiliated with KoGaMa® or Multiverse ApS",
    "r.results": "results", "r.more": "more than {n} results", "r.none": "No results for that search.",
    "r.users": "Matching users", "r.browse": "Latest posts", "r.searching": "Searching…",
    "r.page": "Page {p}", "r.prev": "← Previous", "r.next": "Next →",
    "u.posts": "{n} posts", "u.profile": "Profile ID {pi}", "u.kogama": "KoGaMa profile",
    "u.notfound": "No user with that ID.", "u.wall": "Posted on {ou}'s wall",
    "s.title": "Archive statistics", "s.posts": "posts", "s.users": "users", "s.days": "days with activity",
    "s.range": "date range", "s.bytype": "By type", "s.bymonth": "Posts per month", "s.top": "Most active users",
    "s.type": "type", "s.count": "posts", "s.pct": "%",
    "t.status_updated": "status", "t.wall_post": "wall", "t.game_published": "game published",
    "t.badge_earned": "badge", "t.marketplace_buy": "purchase", "t.game_liked": "game liked", "t.username_updated": "username changed",
    "a.title": "About this archive",
    "err.load": "The database could not be loaded. Reload the page; if it keeps failing, the server may not support range requests.",
    "err.q": "Invalid search. Try plain words; add * at the end for prefixes (e.g. parko*).",
    "p.notfound": "That post is not in the archive.", "p.one": "Post",
  },
};
let lang = localStorage.getItem("lang") || (navigator.language || "es").slice(0, 2);
if (!I18N[lang]) lang = "es";
const t = (k, vars = {}) => (I18N[lang][k] ?? I18N.es[k] ?? k).replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? "");
function applyI18n() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach(el => { if (el.dataset.i18n !== "hero.sub") el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach(el => el.placeholder = t(el.dataset.i18nPh));
  document.getElementById("lang").textContent = lang === "es" ? "EN" : "ES";
}

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = n => new Intl.NumberFormat(lang === "es" ? "es-ES" : "en-GB").format(n);
const dayToISO = d => new Date(d * 86400000).toISOString().slice(0, 10);
const isoToDay = s => Math.floor(Date.parse(s + "T00:00:00Z") / 86400000);
const PALETTE = ["#f5b800", "#34d399", "#60a5fa", "#f472b6", "#fb923c", "#a78bfa", "#2dd4bf", "#facc15"];
const avColor = pi => PALETTE[(Number(pi) || 0) % PALETTE.length];
const initial = u => { const c = [...String(u || "?").trim()][0] || "?"; return /[\p{L}\p{N}]/u.test(c) ? c.toUpperCase() : "·"; };
const PAGE = 25;
const int = n => { n = Math.trunc(Number(n)); return Number.isFinite(n) ? n : 0; };

/* ---------- db ---------- */
let db, STATS = {}, TYPES = {}, TYPE_IDS = {};
async function openDb() {
  const worker = await createDbWorker(
    [{ from: "jsonconfig", configUrl: "data/config.json" }],
    "sqlite.worker.js", "sql-wasm.wasm", 50 * 1024 * 1024);
  db = worker.db; window.archivo = { db, worker: worker.worker }; // consola: await archivo.db.query("SELECT ...")
  const st = await db.query("SELECT k, v FROM stats");
  for (const r of st) STATS[r.k] = r.v;
  STATS.types = JSON.parse(STATS.types || "[]");
  STATS.months = JSON.parse(STATS.months || "[]");
  for (const r of await db.query("SELECT id, name FROM types")) { TYPES[r.id] = r.name; TYPE_IDS[r.name] = r.id; }
}
const q = (sql, ...p) => db.query(sql, p.length ? p : undefined);

/* FTS5 query sanitizer: plain words, optional trailing * for prefix; OR/NOT pass through */
function ftsQuery(s) {
  const toks = s.trim().split(/\s+/).filter(Boolean);
  const out = [];
  for (let tk of toks) {
    if (/^(OR|AND|NOT)$/.test(tk)) { out.push(tk); continue; }
    let prefix = tk.endsWith("*");
    tk = tk.replace(/["*]/g, "");
    if (!tk) continue;
    out.push(`"${tk}"${prefix ? "*" : ""}`);
  }
  return out.join(" ");
}

/* ---------- rendering ---------- */
const view = () => $("#view");
function typeTag(tid) { const n = TYPES[tid] || "?"; return `<span class="tag t${tid}">${esc(t("t." + n) === "t." + n ? n : t("t." + n))}</span>`; }
function highlight(msg, terms) {
  let html = esc(msg);
  if (!terms?.length) return html;
  for (const tm of terms) {
    if (!tm) continue;
    const re = new RegExp("(" + tm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "giu");
    html = html.replace(re, "<mark>$1</mark>");
  }
  return html;
}
function postHTML(p, terms) {
  const ou = p.ou ? ` <span class="ou">→ ${esc(p.ou)}</span>` : "";
  return `<article class="post" id="p${p.i}">
    <a class="av" href="#/u/${p.pi}" style="background:${avColor(p.pi)}" aria-hidden="true">${esc(initial(p.u))}</a>
    <div>
      <div class="head"><a class="u" href="#/u/${p.pi}">${esc(p.u)}</a>${typeTag(p.t)}${ou}<time datetime="${dayToISO(p.d)}"><a href="#/p/${p.i}" class="muted">${dayToISO(p.d)}</a></time></div>
      <p class="msg">${highlight(p.m, terms)}</p>
    </div></article>`;
}
function pager(page, hasMore, mk) {
  return `<div class="pager">
    <button class="btn" ${page <= 1 ? "disabled" : ""} onclick="location.hash='${mk(page - 1)}'">${t("r.prev")}</button>
    <span class="chip">${t("r.page", { p: page })}</span>
    <button class="btn" ${hasMore ? "" : "disabled"} onclick="location.hash='${mk(page + 1)}'">${t("r.next")}</button>
  </div>`;
}
const loading = () => `<p class="muted"><span class="spin"></span>${t("r.searching")}</p>`;

/* ---------- routes ---------- */
function parseHash() {
  const h = location.hash.replace(/^#\/?/, "");
  const [path, qs] = h.split("?");
  const params = new URLSearchParams(qs || "");
  return { path: path || "", params };
}
function setNavActive(path) {
  document.querySelectorAll(".nav a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#/" + path || (path === "" && a.getAttribute("href") === "#/")));
}

let routeSeq = 0;
async function route() {
  if (!db) return;
  const my = ++routeSeq; const alive = () => my === routeSeq;
  const { path, params } = parseHash();
  setNavActive(path.split("/")[0]);
  const form = $("#search");
  form.style.display = (path === "" || path === "q") ? "" : "none";
  $(".hero").style.display = form.style.display;
  try {
    if (path === "" || path === "q") await renderSearch(params, alive);
    else if (path.startsWith("u/")) await renderUser(path.slice(2), alive);
    else if (path.startsWith("p/")) await renderPost(path.slice(2), alive);
    else if (path === "stats") await renderStats();
    else if (path === "about") renderAbout();
    else location.hash = "#/";
  } catch (e) {
    console.error(e);
    view().innerHTML = `<div class="err">${esc(String(e.message || e))}</div>`;
  }
}

function filtersFromParams(params) {
  const f = {
    q: (params.get("q") || "").trim(),
    t: params.get("t") || "",
    from: params.get("from") || "",
    to: params.get("to") || "",
    o: params.get("o") === "asc" ? "asc" : "desc",
    p: Math.max(1, parseInt(params.get("p") || "1", 10) || 1),
  };
  $("#q").value = f.q; $("#f-type").value = f.t; $("#f-from").value = f.from; $("#f-to").value = f.to; $("#f-order").value = f.o;
  return f;
}
function paramsFromFilters(f, page) {
  const u = new URLSearchParams();
  if (f.q) u.set("q", f.q); if (f.t) u.set("t", f.t); if (f.from) u.set("from", f.from); if (f.to) u.set("to", f.to);
  if (f.o === "asc") u.set("o", "asc"); if (page > 1) u.set("p", page);
  return "#/q?" + u.toString();
}

async function idRangeForDates(from, to) {
  // dates -> feed id range via daymap (ids are chronological)
  let lo = Number(STATS.imin), hi = Number(STATS.imax);
  if (from) { const r = await q(`SELECT min(imin) v FROM daymap WHERE d >= ${int(isoToDay(from))}`); if (r[0]?.v != null) lo = r[0].v; else lo = hi + 1; }
  if (to) { const r = await q(`SELECT max(imax) v FROM daymap WHERE d <= ${int(isoToDay(to))}`); if (r[0]?.v != null) hi = r[0].v; else hi = lo - 1; }
  return [lo, hi];
}

async function renderSearch(params, alive = () => true) {
  const f = filtersFromParams(params);
  const v = view();
  v.innerHTML = loading();
  const [lo, hi] = await idRangeForDates(f.from, f.to);
  const tid = f.t ? TYPE_IDS[f.t] : null;
  const off = (f.p - 1) * PAGE;
  const order = f.o === "asc" ? "ASC" : "DESC";
  let html = "";
  let terms = [];

  // 1) user matches (name prefix or exact id)
  if (f.q) {
    let users = [];
    if (/^\d+$/.test(f.q)) users = await q(`SELECT pi, u, n FROM users WHERE pi = ${int(f.q)}`);
    else {
      const uq = ftsQuery(f.q.split(/\s+/).map(w => w.endsWith("*") ? w : w + "*").join(" "));
      if (uq) users = await q("SELECT u.pi, u.u, u.n FROM ufts JOIN users u ON u.pi = ufts.rowid WHERE ufts MATCH ? ORDER BY u.n DESC LIMIT 12", uq).catch(() => []);
      const eq = ftsQuery(f.q);
      const exact = eq ? await q("SELECT u.pi, u.u, u.n FROM ufts JOIN users u ON u.pi = ufts.rowid WHERE ufts MATCH ? AND u.u = ? COLLATE NOCASE LIMIT 5", eq, f.q).catch(() => []) : [];
      const seen = new Set(exact.map(x => x.pi));
      users = [...exact, ...users.filter(x => !seen.has(x.pi))].slice(0, 12);
    }
    if (users.length) html += `<h3 class="small muted" style="margin:0 0 8px">${t("r.users")}</h3><div class="userlist" style="margin-bottom:16px">${users.map(u => `<a href="#/u/${u.pi}">${esc(u.u)} <span class="muted">· ${nf(u.n)}</span></a>`).join("")}</div>`;
  }

  // 2) posts
  let rows, countHtml = "";
  const CAP = 5000;
  const idRange = `rowid BETWEEN ${int(lo)} AND ${int(hi)}`;
  const dateSql = (f.from ? ` AND p.d >= ${int(isoToDay(f.from))}` : "") + (f.to ? ` AND p.d <= ${int(isoToDay(f.to))}` : "");
  const typeTok = tid ? `zqt${int(tid)}` : "";
  if (f.q) {
    const fq = ftsQuery(f.q);
    if (!fq) { if (alive()) v.innerHTML = html || `<div class="empty">${t("r.none")}</div>`; return; }
    terms = f.q.split(/\s+/).map(w => w.replace(/["*]/g, "")).filter(w => w && !/^(OR|AND|NOT)$/.test(w));
  }
  if (f.q || tid) {
    // FTS path (text and/or type token); CROSS JOIN forces FTS to drive the join
    const match = f.q && tid ? `(${ftsQuery(f.q)}) AND ${typeTok}` : (f.q ? ftsQuery(f.q) : typeTok);
    const sql = `SELECT p.i, p.pi, u.u, p.t, p.d, p.m, p.ou FROM fts CROSS JOIN posts p ON p.i = fts.rowid CROSS JOIN users u ON u.pi = p.pi
                 WHERE fts MATCH ? AND fts.${idRange}${dateSql} ORDER BY fts.rowid ${order} LIMIT ${PAGE + 1} OFFSET ${int(off)}`;
    try {
      rows = await q(sql, match.trim());
      const c = await q(`SELECT count(*) n FROM (SELECT rowid FROM fts WHERE fts MATCH ? AND ${idRange} LIMIT ${CAP + 1})`, match.trim());
      const n = c[0]?.n ?? 0;
      countHtml = n > CAP ? t("r.more", { n: nf(CAP) }) : `${nf(n)} ${t("r.results")}`;
    } catch (e) {
      console.error("search error:", e);
      if (alive()) v.innerHTML = html + `<div class="err">${t("err.q")}<br><small class="muted">${esc(String(e.message || e))}</small></div>`; return;
    }
  } else {
    rows = await q(`SELECT p.i, p.pi, u.u, p.t, p.d, p.m, p.ou FROM posts p CROSS JOIN users u ON u.pi = p.pi WHERE p.i BETWEEN ${int(lo)} AND ${int(hi)}${dateSql} ORDER BY p.i ${order} LIMIT ${PAGE + 1} OFFSET ${int(off)}`);
    countHtml = t("r.browse");
  }
  const hasMore = rows.length > PAGE;
  rows = rows.slice(0, PAGE);
  const chips = [f.t && `<span class="chip">${esc(t("t." + f.t))}</span>`, f.from && `<span class="chip">≥ ${esc(f.from)}</span>`, f.to && `<span class="chip">≤ ${esc(f.to)}</span>`].filter(Boolean).join("");
  if (!alive()) return;
  html += `<div class="bar"><strong>${countHtml}</strong><div class="chips">${chips}</div></div>`;
  html += rows.length ? `<div class="list">${rows.map(p => postHTML(p, terms)).join("")}</div>` : `<div class="empty">${t("r.none")}</div>`;
  if (rows.length) html += pager(f.p, hasMore, pg => paramsFromFilters(f, pg));
  v.innerHTML = html;
  if (f.p > 1) window.scrollTo({ top: 0 });
}

async function renderUser(spec, alive = () => true) {
  const [pi, pg] = spec.split("/");
  const page = Math.max(1, parseInt(pg || "1", 10) || 1);
  const v = view(); v.innerHTML = loading();
  const u = (await q(`SELECT pi, u, n FROM users WHERE pi = ${int(pi)}`))[0];
  if (!u) { if (alive()) v.innerHTML = `<div class="empty">${t("u.notfound")}</div>`; return; }
  const rows = await q(`SELECT p.i, p.pi, ? u, p.t, p.d, p.m, p.ou FROM posts p WHERE p.pi = ${int(u.pi)} ORDER BY p.i DESC LIMIT ${PAGE + 1} OFFSET ${int((page - 1) * PAGE)}`, u.u);
  const hasMore = rows.length > PAGE;
  const first = await q(`SELECT min(d) a, max(d) b FROM posts WHERE pi = ${int(u.pi)}`);
  if (!alive()) return;
  v.innerHTML = `<div class="card user-card">
      <div class="av" style="background:${avColor(u.pi)}">${esc(initial(u.u))}</div>
      <div><h2>${esc(u.u)}</h2><div class="meta">${t("u.profile", { pi: u.pi })} · ${t("u.posts", { n: nf(u.n) })} · ${dayToISO(first[0].a)} → ${dayToISO(first[0].b)} · <a href="https://www.kogama.com/profile/${u.pi}/" rel="noopener noreferrer nofollow" target="_blank">${t("u.kogama")}</a></div></div>
    </div>
    <div class="list">${rows.slice(0, PAGE).map(p => postHTML(p)).join("")}</div>
    ${pager(page, hasMore, p => `#/u/${u.pi}/${p}`)}`;
  if (page > 1) window.scrollTo({ top: 0 });
}

async function renderPost(id, alive = () => true) {
  const v = view(); v.innerHTML = loading();
  const p = (await q(`SELECT p.i, p.pi, u.u, p.t, p.d, p.m, p.ou FROM posts p JOIN users u ON u.pi = p.pi WHERE p.i = ${int(id)}`))[0];
  if (!alive()) return;
  v.innerHTML = p ? `<h3 class="muted small">${t("p.one")} #${p.i}</h3><div class="list">${postHTML(p)}</div>` : `<div class="empty">${t("p.notfound")}</div>`;
}

async function renderStats() {
  const v = view();
  const total = Number(STATS.posts), users = Number(STATS.users);
  const types = [...STATS.types].sort((a, b) => b[1] - a[1]);
  const months = STATS.months;
  const max = Math.max(...months.map(m => m[1]), 1);
  const top = (await q("SELECT pi, u, n FROM topusers ORDER BY n DESC LIMIT 50"));
  const days = (await q("SELECT count(*) n FROM daymap"))[0].n;
  v.innerHTML = `<h2>${t("s.title")}</h2>
    <div class="grid">
      <div class="stat"><b>${nf(total)}</b><span>${t("s.posts")}</span></div>
      <div class="stat"><b>${nf(users)}</b><span>${t("s.users")}</span></div>
      <div class="stat"><b>${nf(days)}</b><span>${t("s.days")}</span></div>
      <div class="stat"><b style="font-size:15px;margin-top:4px">${dayToISO(STATS.dmin)} → ${dayToISO(STATS.dmax)}</b><span>${t("s.range")}</span></div>
    </div>
    <div class="card"><h3 style="margin:0 0 8px">${t("s.bymonth")}</h3>
      <div class="bars">${months.map(m => `<div style="height:${Math.max(2, m[1] / max * 100)}%" data-l="${m[0]}: ${nf(m[1])}" title="${m[0]}: ${nf(m[1])}"></div>`).join("")}</div>
      <div class="axis"><span>${months[0]?.[0] || ""}</span><span>${months[months.length - 1]?.[0] || ""}</span></div></div>
    <div class="card" style="margin-top:12px"><h3 style="margin:0 0 8px">${t("s.bytype")}</h3>
      <table><thead><tr><th>${t("s.type")}</th><th class="num">${t("s.count")}</th><th class="num">${t("s.pct")}</th></tr></thead>
      <tbody>${types.map(([id, n]) => `<tr><td><a href="#/q?t=${esc(TYPES[id])}">${typeTag(id)} ${esc(TYPES[id])}</a></td><td class="num">${nf(n)}</td><td class="num">${(n / total * 100).toFixed(1)}</td></tr>`).join("")}</tbody></table></div>
    <div class="card" style="margin-top:12px"><h3 style="margin:0 0 8px">${t("s.top")}</h3>
      <div class="userlist">${top.map(u => `<a href="#/u/${u.pi}">${esc(u.u)} <span class="muted">· ${nf(u.n)}</span></a>`).join("")}</div></div>`;
}

function renderAbout() {
  const es = lang === "es";
  view().innerHTML = es ? `<div class="card prose">
    <h2 style="margin-top:0">${t("a.title")}</h2>
    <p>Este sitio es un <strong>archivo histórico del feed público de KoGaMa</strong>: las actualizaciones de estado, publicaciones en muros, juegos publicados e insignias que aparecían en el feed de la comunidad. Los datos se recopilaron en su momento a partir del feed público y se conservan aquí con fines de preservación y consulta por parte de la comunidad.</p>
    <h2>Qué contiene</h2>
    <p>Por cada publicación: el nombre de usuario y el ID de perfil que aparecían en el feed, el tipo de publicación, el texto y la fecha. No se guardan correos, IPs, contraseñas, mensajes privados ni ningún dato que no fuera visible públicamente en el feed.</p>
    <h2>Cómo funciona</h2>
    <p>Es un sitio 100 % estático: la base de datos es un fichero SQLite con índice de texto completo (FTS5) servido en trozos, y el navegador descarga solo las páginas que necesita cada consulta mediante peticiones HTTP por rango (<code>sql.js-httpvfs</code>). No hay servidor ni se registra ninguna búsqueda.</p>
    <p>Consejos de búsqueda: varias palabras se combinan con AND; usa <code>OR</code> entre palabras para alternativas; añade <code>*</code> al final para buscar prefijos (<code>parko*</code>); escribe un nombre de usuario o un ID de perfil para ir a su página.</p>
    <h2>Retirada de contenido</h2>
    <p>Si apareces en el archivo y quieres que se retire una publicación o tu nombre de usuario, abre un <em>issue</em> en el repositorio de GitHub de este sitio indicando el ID de perfil o el enlace de la publicación, y se eliminará en la siguiente actualización. El sitio está marcado como <code>noindex</code> para que los buscadores no lo indexen.</p>
    <h2>Aviso</h2>
    <p>Proyecto independiente y sin ánimo de lucro. No tiene afiliación, patrocinio ni respaldo de KoGaMa® ni de Multiverse ApS. Las marcas citadas pertenecen a sus respectivos propietarios.</p>
  </div>` : `<div class="card prose">
    <h2 style="margin-top:0">${t("a.title")}</h2>
    <p>This site is a <strong>historical archive of KoGaMa's public feed</strong>: the status updates, wall posts, published games and badges that used to show up in the community feed. The data was collected back then from the public feed and is kept here for preservation and community reference.</p>
    <h2>What it contains</h2>
    <p>For each post: the username and profile ID shown in the feed, the post type, the text and the date. No emails, IPs, passwords, private messages or anything that was not publicly visible in the feed.</p>
    <h2>How it works</h2>
    <p>It is a fully static site: the database is a SQLite file with a full-text index (FTS5) served in chunks, and your browser fetches only the pages each query needs through HTTP range requests (<code>sql.js-httpvfs</code>). There is no server and no search is logged.</p>
    <p>Search tips: several words are combined with AND; use <code>OR</code> between words for alternatives; add <code>*</code> at the end for prefixes (<code>parko*</code>); type a username or a profile ID to jump to its page.</p>
    <h2>Takedown</h2>
    <p>If you appear in the archive and want a post or your username removed, open an issue in this site's GitHub repository with the profile ID or the post link and it will be removed in the next update. The site is marked <code>noindex</code> so search engines do not index it.</p>
    <h2>Notice</h2>
    <p>Independent, non-profit project. Not affiliated with, sponsored or endorsed by KoGaMa® or Multiverse ApS. Trademarks belong to their respective owners.</p>
  </div>`;
}

/* ---------- boot ---------- */
async function main() {
  applyI18n();
  $("#lang").addEventListener("click", () => { lang = lang === "es" ? "en" : "es"; localStorage.setItem("lang", lang); applyI18n(); fillTypes(); heroSub(); route(); });
  $("#search").addEventListener("submit", e => {
    e.preventDefault();
    const f = { q: $("#q").value.trim(), t: $("#f-type").value, from: $("#f-from").value, to: $("#f-to").value, o: $("#f-order").value };
    const h = paramsFromFilters(f, 1);
    if (location.hash === h) route(); else location.hash = h;
  });
  ["#f-type", "#f-order"].forEach(s => $(s).addEventListener("change", () => $("#search").requestSubmit()));
  window.addEventListener("hashchange", route);
  try {
    await openDb();
  } catch (e) {
    console.error(e);
    $("#hero-sub").textContent = t("err.load");
    view().innerHTML = `<div class="err">${t("err.load")}<br><small class="muted">${esc(String(e.message || e))}</small></div>`;
    return;
  }
  fillTypes(); heroSub();
  const dmin = dayToISO(STATS.dmin), dmax = dayToISO(STATS.dmax);
  $(".brand-text small").textContent = `KoGaMa · ${dmin.slice(0, 4)} → ${dmax.slice(0, 4)}`;
  $("#f-from").min = dmin; $("#f-from").max = dmax; $("#f-to").min = dmin; $("#f-to").max = dmax;
  $("#dbstats").textContent = `SQLite ${(Number(STATS.bytes || 0) / 1e6).toFixed(0) || ""}${STATS.bytes ? " MB · " : ""}build ${STATS.built}`;
  route();
}
function fillTypes() {
  const sel = $("#f-type"); const cur = sel.value;
  sel.innerHTML = `<option value="">${t("f.all")}</option>` + Object.entries(TYPE_IDS).map(([n]) => `<option value="${esc(n)}">${esc(t("t." + n))}</option>`).join("");
  sel.value = cur;
}
function heroSub() {
  $("#hero-sub").textContent = t("hero.sub", { posts: nf(Number(STATS.posts)), users: nf(Number(STATS.users)), dmin: dayToISO(STATS.dmin), dmax: dayToISO(STATS.dmax) });
}
main();
