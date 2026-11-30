// Servidor local de pruebas (puerto 3950): sirve la web y el Worker con un KV en memoria.
// Uso:  node bold/dev-server.mjs        (BOLD_SECRET_KEY y BOLD_API_KEY opcionales; sin ellas usa valores falsos locales)
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { handle } from "./worker/index.js";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const PUERTO = Number(process.env.PORT || 3950);

export function kvEnMemoria() {
  const m = new Map();
  return {
    async get(k, o) { const v = m.get(k); if (v === undefined) return null; return o?.type === "json" ? JSON.parse(v) : v; },
    async put(k, v) { m.set(k, String(v)); },
    async list({ prefix = "" } = {}) { return { keys: [...m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }; }
  };
}

export const envLocal = (extra = {}) => ({
  BOLD_ENV: "sandbox",
  BOLD_API_KEY: process.env.BOLD_API_KEY || "LLAVE_IDENTIDAD_FALSA_LOCAL",
  BOLD_SECRET_KEY: process.env.BOLD_SECRET_KEY || "secreto-falso-local",
  ADMIN_TOKEN: process.env.ADMIN_TOKEN || "token-local-3950",
  SITE_ORIGINS: `http://127.0.0.1:${PUERTO},http://localhost:${PUERTO}`,
  REDIRECTION_URL: `http://127.0.0.1:${PUERTO}/bold/gracias.html`,
  RS_KV: kvEnMemoria(),
  ...extra
});

const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2" };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const env = envLocal();
  http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://127.0.0.1:${PUERTO}`);
      if (url.pathname.startsWith("/api/")) {
        const chunks = []; for await (const c of req) chunks.push(c);
        const r = await handle(new Request(url, { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks) }), env);
        res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); return;
      }
      let p = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, "");
      if (p === "" || p.endsWith("/") || p.endsWith("\\")) p += "index.html";
      if (p.startsWith("..")) { res.writeHead(403); res.end(); return; }
      const data = await readFile(join(RAIZ, p));
      res.writeHead(200, { "content-type": TIPOS[extname(p)] || "application/octet-stream" }); res.end(data);
    } catch { res.writeHead(404); res.end("No existe"); }
  }).listen(PUERTO, "127.0.0.1", () => console.log(`Rasca Bold (pruebas) en http://127.0.0.1:${PUERTO}/bold/comprar.html`));
}
