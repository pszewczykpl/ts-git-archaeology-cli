# ts-git-archaeology-cli

Zero-dependency TypeScript 5.8 CLI for git repository archaeology: **churn hotspots**, **co-change coupling graphs**, **per-directory bus-factor**, and **UTC activity heatmaps**.

Built for Node.js 22 LTS using only Node built-in modules (`node:child_process`, `node:fs`, `node:path`, `node:test`).

## Architecture

```text
git log --numstat ──▶ logParser.ts ──▶ GitCommit[]
                                         ├── churnAnalyzer.ts      (frequency x log1p(lines))
                                         ├── couplingAnalyzer.ts   (support & confidence graph)
                                         ├── busFactorAnalyzer.ts  (minimal >=50% author set)
                                         └── heatmapAnalyzer.ts    (7x24 UTC activity matrix)
                                                   │
                                                   ▼
                                          reportFormatter.ts ──▶ Markdown / JSON
```

## Features

- **Churn Hotspots:** Ranks files by `commits * (1 + ln(1 + insertions + deletions))` to surface volatile modules.
- **Co-Change Coupling Graph:** Finds file pairs modified together across commits, computing `support` and `confidence` while filtering noisy bulk-formatting commits.
- **Directory Bus-Factor:** Calculates the minimum number of authors covering at least 50% of commits per directory.
- **Activity Heatmap:** Renders a 7x24 UTC weekday/hour ASCII heatmap and author distribution.

## Quick Start

```bash
npm install
npm run typecheck
npm test

# Run against any local git repository
node dist/src/cli.js --repo . --top 10 --format markdown
node dist/src/cli.js --repo /path/to/repo --since "2025-01-01" --format json
```

## Docker

```bash
docker build -t git-archaeology .
docker run --rm -v "$(pwd):/repo:ro" git-archaeology --repo /repo --format markdown
```

## License

MIT © 2025 Piotr Szewczyk
