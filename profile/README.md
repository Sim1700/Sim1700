# Profile generator

This repository builds a GitHub profile README from a small JSON config and live public GitHub data.

## Local build

Requires Node.js 20+.

```bash
node profile/fetch.mjs
node profile/render.mjs
```

The renderer writes SVG cards to `profile/cards/` and a preview README to `README.generated.md`. The workflow publishes that generated README to the repository root.

## Customize

Edit `profile/config.json`:
- identity, location and tagline
- cyberpunk color palette
- technology stack
- selected projects and links

GitHub metrics and language totals are fetched from the public REST API. Language percentages are based on bytes reported by GitHub, not estimates of personal skill. Projects without a confirmed public URL are intentionally shown without a clickable link.

## Automation

GitHub Actions runs daily, on changes under `profile/`, or manually via **Actions → Build profile README → Run workflow**.
