#!/usr/bin/env node
// Build the single-file Brainmeter artifact page.
//   node scripts/build.mjs                 -> theme from brainmeter.config.json
//   node scripts/build.mjs --theme apple   -> explicit theme (src/themes/apple.css)
//   node scripts/build.mjs --list          -> list available themes
// Output: dist/brainmeter.html (publish this file with the Artifact tool).
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const themesDir = join(root, "src/themes");
const args = process.argv.slice(2);
const arg = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };

const themes = readdirSync(themesDir).filter((f) => f.endsWith(".css") && !f.startsWith("_")).map((f) => f.replace(/\.css$/, ""));
if (args.includes("--list")) { console.log(themes.join("\n")); process.exit(0); }

const configPath = join(root, "brainmeter.config.json");
const config = existsSync(configPath) ? JSON.parse(readFileSync(configPath, "utf8")) : {};
const theme = arg("--theme") || config.theme;
if (!theme) fail(`No theme chosen. Pass --theme <name> or set "theme" in brainmeter.config.json. Available: ${themes.join(", ")}`);
if (!themes.includes(theme)) fail(`Theme "${theme}" not found in src/themes/. Available: ${themes.join(", ")}`);

const css = readFileSync(join(themesDir, `${theme}.css`), "utf8");
const contract = readFileSync(join(themesDir, "_contract.css"), "utf8");

// Every token in the contract must be defined in the theme's bare :root block.
const tokenNames = (text) => new Set([...text.matchAll(/(--bm-[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
const required = tokenNames(contract);
const bareRoot = css.replace(/\/\*[\s\S]*?\*\//g, "").match(/(^|\})\s*:root\s*\{([^}]*)\}/);
if (!bareRoot) fail(`src/themes/${theme}.css has no bare ":root { … }" block.`);
const defined = tokenNames(bareRoot[2]);
const missing = [...required].filter((t) => !defined.has(t));
if (missing.length) fail(`Theme "${theme}" is missing tokens in its bare :root block:\n  ${missing.join("\n  ")}`);
const extra = [...tokenNames(css)].filter((t) => !required.has(t));
if (extra.length) console.warn(`warning: tokens not in the contract (ignored by the app): ${extra.join(", ")}`);
if (!/prefers-color-scheme:\s*dark/.test(css) && !/single-theme/.test(css)) console.warn(`warning: theme "${theme}" has no dark-mode block. Add one, or mark the file "single-theme" in its header comment.`);

const template = readFileSync(join(root, "src/app.html"), "utf8");
if (!template.includes("/*@@THEME_CSS@@*/")) fail("src/app.html lost its /*@@THEME_CSS@@*/ placeholder.");
const out = template.replace("/*@@THEME_CSS@@*/", () => css.trim()).replaceAll("@@THEME_NAME@@", theme);

// The appended font <link>, if a theme needs a Google Font, is declared in the theme header: @font-link <url>
const fontLink = css.match(/@font-link\s+(https:\/\/fonts\.googleapis\.com\/\S+)/);
const final = fontLink ? out.replace("<style>", `<link rel="stylesheet" href="${fontLink[1]}">\n<style>`) : out;

mkdirSync(join(root, "dist"), { recursive: true });
const dest = join(root, "dist/brainmeter.html");
writeFileSync(dest, final);
console.log(`Built dist/brainmeter.html with theme "${theme}" (${(final.length / 1024).toFixed(1)} KB)`);

function fail(msg) { console.error(`error: ${msg}`); process.exit(1); }
