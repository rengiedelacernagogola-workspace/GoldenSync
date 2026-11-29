# GoldenSync Web

Next.js app for the GoldenSync faculty syllabus / outcomes workspace.

## Getting Started

Install dependencies, then start the development server:

```bash
cd goldensync-web
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser.

If you see a missing-dependencies error from `predev` / `prebuild`, run `npm ci` (or `npm install`) in this directory first.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Dev server (webpack) |
| `npm run build` | Production build |
| `npm run start` | Serve production build |
| `npm run lint` | ESLint |

## Deploy

See [DEPLOY.md](./DEPLOY.md).
