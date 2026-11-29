# Brainmeter

Live polls, word clouds, rating scales, Q&A with upvotes and audience reactions, hosted as a Claude Artifact. The presenter puts a question on the stage; everyone with the link answers from their phone; results move in real time.

## Use it

- Presenter (has edit access): **Questions** tab to write questions, **Present** tab to run them (arrow keys, hide results, close voting, clear responses, full screen, QR code).
- Audience: open the artifact link. Answer, see live results, send reactions.
- Share the artifact with your audience from its Share menu first. Artifacts start private.

## Build your own copy

Open this repo in Claude Code and say "publish Brainmeter" (or run `/publish-brainmeter`). Claude asks which design system to apply, maps it to the theme contract, builds `dist/brainmeter.html`, publishes it and seeds the session.

Manual build:

```bash
node scripts/build.mjs --theme apple
```

## Themes

Themes live in `src/themes/`. Each defines the `--bm-*` tokens listed in `src/themes/_contract.css`. See `docs/theming.md`. Shipped: `apple` (Apple Style).

## Docs

- `CLAUDE.md`: rules for Claude working in this repo
- `docs/data-model.md`: database, access rules, live channels
- `docs/theming.md`: adding a design system
