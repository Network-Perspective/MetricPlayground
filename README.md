# Email Batching Playground

An interactive prototype to test and visualize the **CV-of-gaps** email batching metric.

## Overview

This app helps explore how different email sending patterns affect a batching metric that measures how well users concentrate their email activity into discrete time blocks versus constantly checking email throughout the day.

### The Metric: CV of Time Gaps

The metric calculates the **Coefficient of Variation** (CV) of time gaps between consecutive emails:

1. Take all sent email timestamps for a day
2. Calculate gaps (in minutes) between consecutive emails
3. Compute: CV = Standard Deviation / Mean
4. **Higher CV** = more batched (good) — indicates tight clusters with long breaks
5. **Lower CV** = more uniform (bad) — indicates constant email checking

## Features

### Single User Playground
- Test 8 predefined scenarios demonstrating different email patterns:
  - Three, Four, and Five Tight Clusters
  - Constant Checker, One Morning Burst, Two Emails Only
  - Random Chaos, High Volume Clusters
- Adjust total email count interactively
- **Adjust clustering threshold** (5-60 minutes, default: 15 minutes)
- **Adjust ideal cluster count** (1-5 clusters, default: 3)
- View metric calculations in real-time
- See visual timeline of email sending patterns
- Examine detailed gaps table and cluster breakdowns

### Group View
- Simulate anonymized groups (3-10 users)
- Choose pattern mix (all batched / mixed / random)
- View aggregate statistics (mean, median, min, max CV)
- Compare individual users in a group
- Visualize distribution of CV scores

### Predefined Scenarios

1. **Three Tight Clusters (Ideal)** — The client's ideal batching pattern
2. **Constant Checker (Bad)** — Emails spread evenly, low CV
3. **One Morning Burst** — ⚠️ Demonstrates metric weakness (scores as CV=0)
4. **Two Emails Only** — ⚠️ Edge case issue (scores as CV=0)
5. **Random Chaos** — Random email times with no intentional batching
6. **High Volume Clusters** — ⚠️ Shows volume dependency issue

The scenarios marked with ⚠️ demonstrate known weaknesses of the CV-of-gaps metric discussed in the original requirements.

## Getting Started

### Prerequisites
- Node.js 18+ and npm

### Installation

```bash
# Install dependencies
npm install
```

### Development

```bash
# Start development server
npm run dev
```

The app will be available at `http://localhost:5173`

### Build for Production

```bash
# Build the app
npm run build
```

This creates a `dist/` folder with static assets ready for deployment.

### Preview Production Build

```bash
# Preview the production build locally
npm run preview
```

## Deployment

This is a static site that can be deployed to any static hosting service:

### Vercel
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel
```

### Netlify
```bash
# Install Netlify CLI
npm install -g netlify-cli

# Deploy
netlify deploy --prod --dir=dist
```

### GitHub Pages

1. Build the app: `npm run build`
2. Push the `dist/` folder to the `gh-pages` branch
3. Enable GitHub Pages in repository settings

Alternatively, use a GitHub Action:

```yaml
# .github/workflows/deploy.yml
name: Deploy to GitHub Pages

on:
  push:
    branches: [ main ]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      - run: npm ci
      - run: npm run build
      - uses: peaceiris/actions-gh-pages@v3
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./dist
```

## Project Structure

```
src/
├── components/          # React components
│   ├── SingleUserPlayground.tsx
│   ├── GroupView.tsx
│   ├── TimelineChart.tsx
│   ├── GapsTable.tsx
│   └── MetricSummaryCard.tsx
├── logic/              # Core calculation logic
│   ├── types.ts        # TypeScript type definitions
│   ├── metric.ts       # CV calculation logic
│   └── scenarios.ts    # Scenario generators
├── App.tsx             # Main app component
├── main.tsx            # Entry point
└── index.css           # Global styles (Tailwind)
```

## Technology Stack

- **React 18** — UI framework
- **TypeScript** — Type safety
- **Vite** — Build tool and dev server
- **Tailwind CSS** — Styling
- **Recharts** — Data visualization

## Future Extensions

The codebase is structured to easily add new metrics for comparison:

- Add clustering-based metrics (DBSCAN approach)
- Side-by-side metric comparison view
- Export data functionality
- More sophisticated visualization options

## Clustering Metrics

The app now includes **two clustering-based metrics** that address the weaknesses of CV-of-gaps:

### Threshold-Based Clustering
- Emails separated by more than the threshold (default: 15 minutes) are in separate clusters
- Simple and intuitive
- **Adjustable scoring**: Set your ideal cluster count (default: 2)
  - At or below ideal: 100% score
  - 1 above ideal: 85% score
  - 2 above ideal: 50% score
  - 3 above ideal: 20% score

### DBSCAN Clustering
- Density-based clustering that automatically detects natural groupings
- Handles "noise" emails (outliers sent outside main batches)
- Uses the same ideal cluster count for scoring
- More sophisticated than threshold-based

### Adjustable Parameters
- **Threshold** (5-60 minutes, default: 15): How far apart emails must be to form separate clusters
- **Ideal Clusters** (1-5, default: 2): Your target number of email batches per day

## Known CV-of-Gaps Weaknesses

The CV-of-gaps metric has several weaknesses that the clustering metrics fix:

1. **One perfect batch** → CV=0 ⚠️ vs Clustering=1.0 ✓
2. **Very few emails** → CV=0 ⚠️ vs Clustering=1.0 ✓
3. **Volume dependency** → same pattern with more emails produces different CV
4. **Cannot distinguish structured batching from random chaos** with similar gap distributions

These are documented in the scenario descriptions and the side-by-side comparison clearly shows where clustering metrics perform better.

## License

This is a prototype/demo application.
