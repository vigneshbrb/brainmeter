# Brainmeter

Live audience engagement app (polls, word clouds, rating scales, Q&A with upvotes, timed quizzes with a leaderboard, live reactions) shipped as a single **Claude Artifact** page. A presenter runs the stage; everyone who can open the artifact link answers from their phone. Results update live.

## Layout

| Path | What |
|---|---|
| `src/app.html` | The whole app: markup, app CSS, vanilla JS. Uses only `--bm-*` tokens. Contains the `/*@@THEME_CSS@@*/` placeholder. |
| `src/themes/_contract.css` | The theme contract: every `--bm-*` token a theme must define. Source of truth. |
| `src/themes/<name>.css` | One file per design system. `apple.css` ships by default. |
| `scripts/build.mjs` | Injects a theme into the template, validates tokens, writes `dist/brainmeter.html`. No dependencies. |
| `brainmeter.config.json` | Chosen `theme`, its source `designSystem`, and the owner's `artifactUrl`. |
| `docs/data-model.md` | Artifact `db` collections, access rules, `room` topics. |
| `docs/theming.md` | How to map any design system onto the contract. |
| `.claude/skills/publish-brainmeter/SKILL.md` | Step-by-step build + publish workflow (`/publish-brainmeter`). |
| `.claude/hooks/session-start.sh` | Session-start status (via `scripts/onboard.mjs`): theme, build, artifact link. |
| `scripts/preview.mjs` | Local Preview-mode server for `dist/` (`npm run preview`). |
| `dist/` | Build output (git-ignored). |

## First contact

The project runs only through Claude Desktop or the Claude Code CLI; don't offer hosting or manual paths outside Claude.
This repo's purpose is to become the user's own Claude Artifact. When a user opens it and says "run", "start", "set up", "try", "deploy", "host" or is unsure what to do, run `/publish-brainmeter`. With no clear task, offer that in one line. "Run locally" without publishing = build, then `npm run preview`.

## Hard rules

1. **Ask for the design system before every first build in a new clone.** When the user asks to build, publish, deploy or preview the artifact, follow `/publish-brainmeter`. Its first step asks which design system to use (existing theme file, a claude.ai Design System artifact, a local tokens file, or the default Apple Style). Never silently reuse `apple` for someone who has not chosen it. Skip the question only when the user already named a theme in this conversation.
2. **App code never contains literal colors, fonts or radii.** Add a new token to `_contract.css` and to every theme file instead.
3. **Theme files define every contract token in a bare `:root {}` block**, then the dark overrides in both `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {…} }` and `:root[data-theme="dark"] {…}`. `node scripts/build.mjs` fails on missing tokens.
4. **Publish `dist/brainmeter.html`, never `src/app.html`** (the template has no theme).
5. **Capabilities on first publish** (see `docs/data-model.md`):
   ```json
   {"db":{"rules":[{"path":"","read":"view","write":"admin"},{"path":"responses","read":"view","write":"admin"},{"path":"responses/{self}","write":"interact"}]},"user":{"scopes":["profile"]},"room":{"topics":{"reaction":"interact"}},"downloads":true}
   ```
   On redeploys omit `capabilities` to keep them.
6. **Artifact page contract:** no `<html>/<head>/<body>` tags; scripts only from cdnjs (pinned versions); no `alert/confirm/prompt`; viewer-supplied text is set with `textContent` only (the `h()` helper does this).
7. Never hardcode seed rows in the page. Seed `meta/session` and `questions/*` with the `ArtifactData` tool after publishing.

## Commands

```bash
node scripts/build.mjs --list
```
```bash
node scripts/build.mjs --theme apple
```
```bash
npm run preview
```

## Roles

- **Presenter** = anyone with *Can edit* on the artifact (`user.canEdit()`). Sees Present / Questions / Presentations / Audience view tabs. Presentations = weekly history, create (blank or copy), results, CSV download (presenters only).
- **Audience** = anyone who can open the link. Sees only the Join view. Each writes only `responses/<their id>`.
- Opened outside claude.ai (local file), the page runs in **Preview mode** with in-memory data.

## Reference deployment

Owner's artifact (Apple Style): https://claude.ai/artifact/3Rk1tfDvzcQ1PUuW6fjNH8. Clones owned by someone else publish a **new** artifact (omit `url`), then set `artifactUrl` in `brainmeter.config.json`.
