#!/usr/bin/env node
// Serve dist/brainmeter.html locally in Preview mode (in-memory data, no claude.ai).
//   node scripts/preview.mjs [--port 4173]
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const file = join(root, "dist/brainmeter.html");
if (!existsSync(file)) { console.error("error: dist/brainmeter.html not found. Run: npm run build -- --theme <name>"); process.exit(1); }
const i = process.argv.indexOf("--port");
const port = Number(i >= 0 ? process.argv[i + 1] : process.env.PORT || 4173);
// The artifact page has no document skeleton (claude.ai adds one); add it here.
const shell = (body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Brainmeter (preview)</title></head><body>${body}</body></html>`;
createServer((req, res) => {
  if (req.url !== "/" && !req.url.startsWith("/?")) { res.writeHead(404).end("Not found"); return; }
  res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  res.end(shell(readFileSync(file, "utf8")));
}).listen(port, () => console.log(`Preview mode: http://localhost:${port}  (Ctrl+C to stop; rebuild and reload for changes)`));
