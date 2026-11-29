# Brainmeter

Live polls, word clouds, rating scales, Q&A with upvotes and audience reactions, hosted as a Claude Artifact. The presenter puts a question on the stage; everyone with the link answers from their phone; results move in real time.

## Use it

- Presenter (has edit access): **Questions** tab to write questions, **Present** tab to run them (arrow keys, hide results, close voting, clear responses, full screen, QR code).
- Audience: open the artifact link. Answer, see live results, send reactions.
- Share the artifact with your audience from its Share menu first. Artifacts start private.

## Quick start (clone → your own artifact)

Runs only through **Claude Desktop** or the **Claude Code CLI**. Needs: Claude signed in with a claude.ai account (publishing uses its Artifact tool), Node 18+. No `npm install`; there are no dependencies.

```bash
git clone https://github.com/vigneshbrb/brainmeter.git
```
```bash
cd brainmeter
```
```bash
claude
```

Then say **"publish Brainmeter"** (or run `/publish-brainmeter`). Claude:

1. Asks which design system to apply (shipped theme, a claude.ai Design System artifact, a tokens file, or Apple Style).
2. Writes the theme if new, builds `dist/brainmeter.html`, checks it.
3. Publishes a new private artifact in your account and saves its link to `brainmeter.config.json`.
4. Seeds the session row so the presenter view works.

Share the artifact from its Share menu before the session.

Claude Desktop: open the cloned folder in the Code tab, then ask the same thing.

A session-start hook (`.claude/hooks/session-start.sh`) gives Claude the repo status on open, so a plain "run this" or "set it up" lands on the same flow.

## Local preview

Ask Claude to "preview locally". It builds and runs `npm run preview`, served on http://localhost:4173 in **Preview mode**: in-memory data, single device. Live multi-device sessions need the published artifact.

Scripts Claude uses:

| Script | Does |
|---|---|
| `npm run themes` | List themes |
| `npm run build -- --theme <name>` | Build `dist/brainmeter.html` |
| `npm run preview` | Serve the build locally |
| `npm run status` | Show theme, build and artifact status |

## Themes

Themes live in `src/themes/`. Each defines the `--bm-*` tokens listed in `src/themes/_contract.css`. See `docs/theming.md`. Shipped: `apple` (Apple Style).

## Docs

- `CLAUDE.md`: rules for Claude working in this repo
- `docs/data-model.md`: database, access rules, live channels
- `docs/theming.md`: adding a design system
