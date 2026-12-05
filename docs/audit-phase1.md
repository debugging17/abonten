# Phase 1 — Recovery & Technical Audit

_Audit of `alx-project-nexus` (now `abonten`), performed 2026-12-05._

## Application overview

Project Nexus is a social media platform — the ALX ProDev Frontend
Engineering capstone. It connects African creatives (artists, designers,
musicians, filmmakers) through a feed-based community.

## Architecture

**Framework:** Next.js 15.5.9, **Pages Router** (`pages/`), React 19.1.1,
Tailwind CSS 3.3.3, JavaScript (no TypeScript in app code yet).

```
pages/
  _app.js          ApolloProvider + ThemeToggle wrapper
  index.js         Login page
  signup.js        Registration page
  splash.js        Animated intro (GSAP + Africa map)
  dashboard.js     Main app shell (feed, create post, news, sidebar)
  api/news.js      Server-side proxy to NewsData.io
components/
  dashboard/       Sidebar, CreatePost, NewsFeed, PostList, RightPanel
  SplashScreen.js, AnimatedSplashScreen.js, SplitText.js, ThemeToggle.js
lib/
  supabaseClient.js   Supabase JS client (auth + DB)
  apolloClient.js     Apollo Client → Supabase GraphQL w/ auth-link JWT
  graphql/            queries, mutations, generated types (codegen)
```

**Backend:** Supabase (auth, Postgres, GraphQL endpoint at
`/graphql/v1`). Apollo Client attaches the user's Supabase JWT per
request. NewsData.io supplies the news rail via a Next.js API route
(keeps the API key server-side).

**Env vars** (`.env.local`, gitignored):
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`NEXT_PUBLIC_SUPABASE_GRAPHQL_URL`, `NEWSDATA_API_KEY`.
Codegen additionally requires `SUPABASE_SERVICE_ROLE_KEY` (secret —
never commit).

## What works

- `npm install`, `npm run dev`, `npm run build` all pass (Node 22)
- Splash → login/signup → dashboard navigation renders
- App degrades gracefully without env vars (clients return `null`)

## Known defects found during recovery

- `components/AnimatedSplashScreen.js` was truncated to 3 lines in
  commit `a0c2d03` → runtime crash on `/splash`. **Fixed** (restored
  from `e12fc81` + added missing `useState` import).
- `NEWSdata` API key committed in `.env.example` (public-ish key, but
  still should be removed).
- `codegen.ts` requires `SUPABASE_SERVICE_ROLE_KEY` which is not
  documented in `.env.example`.

## Dependency & vulnerability findings (`npm audit`: 60 issues)

| Severity | Count |
|----------|-------|
| Critical | 3 |
| High     | 51 |
| Moderate | 5 |
| Low      | 1 |

Key exposures:

- **next 15.5.9** — many published advisories; fix lands at **15.5.29**
  (or 16.x). Includes image-optimization RCE/DoS, middleware bypass,
  cache poisoning.
- **sharp ≤0.35.5-rc.1** — libvips/libheif CVEs (pulled by `next`);
  resolved by the same Next bump.
- **postcss ≤8.5.22** — XSS via `</style>`, arbitrary file read via
  `sourceMappingURL`.
- **@graphql-tools/*** (via `@graphql-codegen/*@6`) — prototype
  pollution, WebSocket TLS validation disabled, cross-subscription
  result leakage. Fix requires codegen major bump (6→8).
- **shell-quote** (critical), **ws**, **picomatch**, **source-map-js**,
  **@fastify/busboy**, **@babel/core** — transitive; mostly cleared by
  `npm audit fix` + Next bump.
- **Outdated majors:** `tailwindcss 3→4`, `graphql 16→17`,
  `@apollo/client 3→4`, `typescript 5→7`, `next 15→16`,
  `@types/node 24→26`, `dotenv 17→18` (also `@types/dotenv` is a stub —
  dotenv ships its own types).
- **Version mismatch:** `eslint-config-next@15.5.4` vs `next@15.5.9`.
- **Stale data:** Browserslist/caniuse-lite ~15 months old.
- `<img>` used in 7 places instead of `next/image` (lint warnings).
- `react-hooks/exhaustive-deps` warning in `NewsFeed.js`.

## Post-quantum posture (current)

- No application-level crypto: auth/TLS is delegated to Supabase and
  the host. Supabase supports hybrid post-quantum key exchange
  (X25519MLKEM768) on its edge — verify it is enabled on the project.
- Secrets handling is correct in shape (anon key public, service role
  confined to codegen/server) but `.env.example` leaks a real
  NewsData key and omits the service-role var.
- Recommendation for Phase 2+: security headers (CSP, HSTS,
  `poweredByHeader: false`), dependency pinning hygiene, and CI
  `npm audit` gating.
