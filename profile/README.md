# Profile generator

This repository builds the GitHub profile README from a small JSON config and live public GitHub data.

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
- selected projects, descriptions, status labels and confirmed public links

The **Currently Building** card is generated from the project statuses in this file. Update a project's `status` when its state changes. A clickable project link is shown only when its `url` points to a confirmed public repository.

## Data sources

- GitHub REST API: public profile, repositories, repository language byte counts and public commit activity.
- GitHub GraphQL API: the 365-day contribution calendar and totals for commits, pull requests, issues and code reviews.

Language percentages are calculated from GitHub-reported bytes across the public, non-fork, non-archived repositories returned by the API. They describe repository composition, not personal skill or time spent.

The profile includes animated SVG cards for the header, project cards, current build queue, language distribution, contribution calendar, activity and terminal-style status panel. SVG animation respects `prefers-reduced-motion`.

## Automation

GitHub Actions runs daily, on changes under `profile/`, or manually via **Actions → Build profile README → Run workflow**.
