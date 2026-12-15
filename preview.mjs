/* Local preview that mirrors Vercel's cleanUrls routing.
   node preview.mjs [port] */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, normalize } from "node:path";

const ROOT = process.cwd();
const PORT = Number(process.argv[2] || 4310);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

async function tryFile(p) {
  try {
    const s = await stat(p);
    return s.isFile() ? p : null;
  } catch {
    return null;
  }
}

createServer(async (req, res) => {
  const url = decodeURIComponent((req.url || "/").split("?")[0]);
  const safe = normalize(url).replace(/^(\.\.[/\\])+/, "");
  let file = join(ROOT, safe);

  let found = (await tryFile(file)) || (await tryFile(file + ".html"));
  if (!found) found = await tryFile(join(file, "index.html"));
  if (!found) {
    res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
    res.end("<h1>404</h1><p><a href='/'>Home</a></p>");
    return;
  }

  const body = await readFile(found);
  res.writeHead(200, {
    "content-type": TYPES[extname(found)] || "application/octet-stream",
    "cache-control": found.includes("/assets/") ? "public, max-age=3600" : "no-cache",
  });
  res.end(body);
}).listen(PORT, () => console.log(`preview on http://localhost:${PORT}`));
