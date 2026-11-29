# Theming

The app reads only `--bm-*` CSS custom properties. A theme is one CSS file in `src/themes/` that defines all of them. `scripts/build.mjs` injects it into `src/app.html` and refuses to build if any token from `src/themes/_contract.css` is missing.

## Mapping a design system onto the contract

| Contract token | Look for in the source system |
|---|---|
| `--bm-bg` | page background / base surface |
| `--bm-surface` | secondary surface, alternate band, subtle fill |
| `--bm-surface-raised` | card / elevated surface |
| `--bm-hairline` | border, divider, outline-variant |
| `--bm-nav-bg` | `--bm-bg` at ~72% alpha (frosted nav) or solid bg |
| `--bm-ink`, `--bm-ink-muted` | primary text, secondary text |
| `--bm-link` | link / interactive text |
| `--bm-accent`, `--bm-on-accent` | primary brand color, text on it |
| `--bm-accent-soft` | primary at 10–16% alpha, or a tinted container |
| `--bm-danger`, `--bm-live` | error / destructive, success / positive |
| `--bm-bar`, `--bm-bar-lead` | neutral chart series, primary chart series |
| `--bm-stage*` | the projected presenter screen. Use the system's inverse / dark-hero surface. Keep it high contrast; it is read from across a room. |
| `--bm-highlight-a/b` | brand gradient or two accent hues for the big average numeral. Same value twice for no gradient. |
| `--bm-qr-dark/light` | near-black on white; keep strong contrast so phones can scan |
| `--bm-font`, `--bm-font-display` | body and heading families with fallbacks |
| `--bm-display-weight/tracking` | heading weight and letter-spacing |
| `--bm-radius-sm/lg/pill` | small (inputs, tiles), large (cards), full pill |
| `--bm-shadow`, `--bm-card-border` | card elevation (`none` allowed), border width (`0px` allowed) |

## Rules

- Exact values from the source. Do not approximate a brand color.
- Fonts: system stacks or Google Fonts (`@font-link` header tag). Other hosts are blocked by the artifact CSP.
- Dark mode: redefine color tokens in both dark blocks. A deliberately single-theme system writes `single-theme` in the header comment.
- Contrast: 4.5:1 for text tokens on their grounds, 3:1 for bars against their track.

## Example

`src/themes/apple.css` maps the "Apple Style" design system: white / `#f5f5f7` bands, one blue accent, a black stage, an orange-to-pink gradient on the average numeral, system SF type, radii 12 / 28 / pill, no shadows.
