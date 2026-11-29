#!/usr/bin/env node
// Repo status for Claude Code (SessionStart hook) and humans (`npm run status`).
// Prints JSON with additionalContext when run as a hook, plain text otherwise. Never fails.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const lines = [];
try {
  const cfgPath = join(root, "brainmeter.config.json");
  const cfg = existsSync(cfgPath) ? JSON.parse(readFileSync(cfgPath, "utf8")) : {};
  const themes = readdirSync(join(root, "src/themes")).filter((f) => f.endsWith(".css") && !f.startsWith("_")).map((f) => f.replace(/\.css$/, ""));
  const built = existsSync(join(root, "dist/brainmeter.html"));
  const major = Number(process.versions.node.split(".")[0]);
  lines.push(
    "Brainmeter repo status:",
    `- Node ${process.versions.node}${major < 18 ? " (TOO OLD: build needs Node 18+)" : ""}`,
    `- Themes: ${themes.join(", ")} | config theme: ${cfg.theme ?? "none"} (${cfg.designSystem?.name ?? "no design system"})`,
    `- dist/brainmeter.html: ${built ? "built" : "not built yet"}`,
    `- artifactUrl in config: ${cfg.artifactUrl ?? "none"} (may belong to the repo owner; /publish-brainmeter checks writer access)`,
    "",
    "Guidance for Claude: this repo exists to become a live Claude Artifact.",
    "- User asks to run, start, set up, build, preview, deploy or publish it, or is unsure what to do: invoke the /publish-brainmeter skill. It asks for the design system first (CLAUDE.md hard rule 1).",
    "- User opens with no clear task: offer in one line to publish Brainmeter as their own Claude Artifact, asking for the design system first.",
    "- Local look without publishing: `npm run preview` (Preview mode, in-memory data). Needs a built dist.",
    "- Publishing needs the Artifact tool (Claude Code signed in to claude.ai). If unavailable: build, give the dist path, explain publishing needs a claude.ai session.",
  );
} catch (e) {
  lines.push(`Brainmeter status check failed: ${e.message}. Use /publish-brainmeter to build and publish.`);
}
const text = lines.join("\n");
if (process.env.CLAUDE_PROJECT_DIR) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text } }));
else console.log(text);
