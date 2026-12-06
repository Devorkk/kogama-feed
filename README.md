# Archivo del feed de KoGaMa · buscador estático

Buscador de texto completo sobre un archivo histórico del feed público de KoGaMa
(estados, publicaciones en muros, juegos publicados, insignias…), 100 % estático:
funciona en GitHub Pages sin ningún servidor.

**Cómo funciona.** Los datos viven en un único fichero SQLite con índice FTS5,
troceado en bloques de 6 MB (`data/db.sqlite3.NNN`). El navegador abre la base con
[sql.js-httpvfs](https://github.com/phiresky/sql.js-httpvfs) y descarga solo las
páginas de 4 KB que necesita cada consulta mediante peticiones HTTP `Range`.
Una búsqueda típica mueve 50–500 KB.

Proyecto independiente de preservación. Sin afiliación con KoGaMa® ni Multiverse ApS.

## Estructura

```
index.html, style.css, app.js    frontend (app.js se genera desde tools/src/app.js)
sqlite.worker.js, sql-wasm.wasm  runtime de sql.js-httpvfs
data/config.json                 descriptor de la base troceada
data/db.sqlite3.000 … .0NN       la base de datos SQLite en bloques de 6 MB
tools/build_db.py                genera archivo.sqlite a partir de los .jsonl.gz
tools/split_db.sh                trocea la base y escribe data/config.json
tools/build.sh                   empaqueta el frontend (esbuild)
tools/serve.js                   servidor local con soporte de Range para probar
tools/test.mjs                   prueba de humo con Playwright
```

## Regenerar la base de datos

Entrada: ficheros `kogama_archivo_parte_N.jsonl.gz`, una publicación por línea:

```json
{"i": 5333335, "u": "_sebasxD_", "pi": 4128536, "t": "wall_post", "m": "cool skin hermano", "d": "2015-06-14", "ou": "Vip.Bry@n el pro"}
```

`i` id del feed · `u` nombre de usuario · `pi` id de perfil · `t` tipo · `m` texto · `d` fecha · `ou` usuario destino (muros)

```bash
python3 tools/build_db.py archivo.sqlite kogama_archivo_parte_*.jsonl.gz   # ~1 min por cada 5 M de posts
tools/split_db.sh archivo.sqlite data 6                                   # bloques de 6 MB + config.json
```

Esquema resultante: `posts(i, pi, t, d, m, ou)`, `users(pi, u, n)`, `fts` (FTS5 sobre el texto
más un token sintético `zqt<tipo>` para filtrar por tipo dentro del índice), `ufts` (FTS5 sobre
nombres de usuario), `daymap(d, imin, imax, n)` para convertir fechas en rangos de id,
`stats`, `types`, `topusers`.

## Frontend

```bash
cd tools && npm install
npm run build        # genera ../app.js y copia worker + wasm
npm run serve        # http://localhost:8089 (Range habilitado)
npm test             # prueba de humo con Playwright (necesita Chrome)
```

Sintaxis de búsqueda: varias palabras = AND; `OR` entre palabras; `*` al final para prefijos
(`parko*`); un nombre de usuario o un id de perfil lleva a su página. Rutas: `#/q?q=…&t=tipo&from=AAAA-MM-DD&to=…&o=asc|desc&p=N`,
`#/u/<id de perfil>`, `#/p/<id de publicación>`, `#/stats`, `#/about`.

Desde la consola del navegador: `await archivo.db.query("SELECT count(*) n FROM posts")`.

## Publicar en GitHub Pages

Repositorio público con este contenido en la raíz de `main` → Settings → Pages → *Deploy from a branch* → `main` / `/ (root)`.
Cada bloque de datos pesa 6 MB (por debajo del límite de 100 MB por fichero); el sitio completo ronda los 500 MB
(límite de Pages: 1 GB). El sitio lleva `noindex` y `robots.txt` con `Disallow: /`.

## Retirada de contenido

Abre un *issue* con el id de perfil o el enlace de la publicación y se eliminará en la siguiente regeneración
(basta con filtrar la línea en los `.jsonl.gz` y volver a ejecutar los dos comandos de arriba).
