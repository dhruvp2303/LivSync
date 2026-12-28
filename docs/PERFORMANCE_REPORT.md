# LivSync — Phase 3: Performance & Speed Optimization Report

**Date:** 2026-12-28  
**Build Tooling:** Vite 7.3.7, React 18.3, TypeScript 5.5, Tailwind CSS 3.4

---

## 1. Implemented Optimizations

1. **Route, Map & Modal Code-Splitting** ([App.tsx](file:///C:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/src/App.tsx), [DiscoverPage.tsx](file:///C:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/src/pages/DiscoverPage.tsx)):
   - Lazy-loaded `RealMapView` (deferring `vendor-map` / `leaflet` `149.43 kB` JS + `15.04 kB` Leaflet CSS until Map/Split view is opened).
   - Lazy-loaded `SavedPage`, `ConnectionsPage`, `GroupsPage`, `ProfilePage`, `ProfileDetailPage`, `DownloadPage`, `DesignSystemPreview`, `AIAssistantModal`, and `OperationsConsoleModal`.
2. **Client-Side WebP Image Optimization on Upload** ([storageService.ts](file:///C:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/src/services/storageService.ts)):
   - Added `optimizeImageToWebP()`: resizes uploaded images larger than `1600px` and re-encodes JPEG/PNG to `image/webp` (`0.84` quality) when smaller, with `cacheControl: '31536000'` for immutable asset caching.
3. **Non-Blocking Font Loading** ([index.html](file:///C:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/index.html), [index.css](file:///C:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/src/index.css)):
   - Replaced render-blocking `@import url(...)` inside `index.css` with `<link rel="preconnect">` + `<link rel="stylesheet">` in `index.html`.
4. **Static Asset Caching & Brotli Compression** ([vercel.json](file:///C:/Users/Dhruv/OneDrive/Desktop/LivSync/vercel.json), [frontend/vercel.json](file:///C:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/vercel.json)):
   - Configured `Cache-Control: public, max-age=31536000, immutable` for `/assets/(.*)` (hashed Vite chunks) and `max-age=0, must-revalidate` for `/sw.js`.
   - Vercel Edge Network automatically serves Brotli (`br`) and `gzip` compression for static `.js`/`.css`/`.html` assets.
5. **Search Debounce, Query Bounds, Composite Indexes & Timeouts**:
   - `220ms` `debouncedSearch` in [DiscoverPage.tsx](file:///C:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/src/pages/DiscoverPage.tsx).
   - `5s` `AbortController` timeout in [geocode.ts](file:///C:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/src/utils/geocode.ts).
   - `.limit()` bounds, server-side `get_my_listing_performance()` RPC, and `syncSeqRef` race-condition guard in [liveDataService.ts](file:///C:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/src/services/liveDataService.ts) & [App.tsx](file:///C:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/src/App.tsx).
   - Composite indexes in [20261228020000_phase2_db_hardening_constraints_and_rpcs.sql](file:///C:/Users/Dhruv/OneDrive/Desktop/LivSync/backend/supabase/migrations/20261228020000_phase2_db_hardening_constraints_and_rpcs.sql).

---

## 2. Redis Provider & Architecture Evaluation

- **Current Hosting**: Static Vite SPA on **Vercel** + **Supabase** (PostgreSQL, Auth, Storage, Realtime). No Node/Express server or Redis instance is currently provisioned in the workspace.
- **Recommended Architecture (When Needed)**:
  - Use **Upstash Redis** (serverless HTTP/REST Redis compatible with Vercel Edge/Serverless Functions and Supabase Edge Functions) for:
    - Public city-level listing search caches (invalidated via Supabase Database Webhook on `listings` `INSERT`/`UPDATE`/`DELETE`).
    - Distributed rate limiting on Geocoding proxy, Auth, and Verification endpoints.
  - **Strict Boundary**: Never cache private user data (`messages`, `listing_private_details`, `visit_requests`, `household_*`) in shared Redis keys; keep PostgreSQL + RLS as the authoritative store.
  - *Decision*: No client-side or unbacked in-memory Redis substitute was added to the browser bundle.

---

## 3. Measured Build & Bundle Results (Verified via `vite build`)

| Asset | Baseline (Pre-Optimization) | Phase 3 (After Optimization) | Change |
| :--- | :---: | :---: | :---: |
| **Main Entry JS (`index-*.js`)** | `620.47 kB` (`145.41 kB` gzip) | **`386.33 kB` (`99.42 kB` gzip)** | **-37.7% raw (-31.6% gzip)** |
| **Main CSS (`index-*.css`)** | `100.45 kB` (`20.17 kB` gzip) | **`81.49 kB` (`13.00 kB` gzip)** | **-18.9% raw (-35.5% gzip)** |
| **Map Bundle (`vendor-map` + `RealMapView`)** | Loaded eagerly on startup (`149.43 kB`) | **Deferred lazy chunk** (`149.43 kB` JS + `15.04 kB` CSS) | **0 kB on initial Grid load** |
| **Saved & Connections Pages** | Bundled into main entry | **Lazy chunks** (`7.72 kB` + `15.59 kB`) | **Deferred until tab click** |
| **Vite Chunk Warnings (>500 kB)** | 1 warning | **0 warnings** | **Resolved** |

### Quality Checks (Post-Optimization)
- `npm run typecheck`: **Passed (0 errors)**
- `npm run lint`: **Passed (0 errors, 0 warnings)**
- `npm run test` (`vitest run`): **Passed (2 files, 10/10 tests in 550ms)**
- `npm run build`: **Passed (1,764 modules in 7.61s)**

---

## 4. Runtime Performance Measurements (Reproducible Test Conditions)

Because this workspace sandbox has no headless Chrome/Lighthouse runtime or live Supabase DB connection, **Lighthouse (LCP, INP, CLS)** and **API/DB latency (p50, p95, p99)** were **not fabricated** and should be recorded against the live Vercel deployment (`https://livsync-aashvi.vercel.app`) under these reproducible conditions:

1. **Lighthouse & Core Web Vitals (Mobile 4G throttling, Moto G Power profile)**:
   ```bash
   npx lighthouse https://livsync-aashvi.vercel.app --preset=perf --throttling-method=simulate --output=json --output-path=./lighthouse-report.json
   ```
   Record `first-contentful-paint`, `largest-contentful-paint` (LCP), `interaction-to-next-paint` (INP), `cumulative-layout-shift` (CLS), and `total-byte-weight`.
2. **Supabase Query Latency (`EXPLAIN (ANALYZE, BUFFERS)`) & p50/p95/p99**:
   - Run `EXPLAIN (ANALYZE, BUFFERS)` in Supabase SQL Editor for `listings` city discovery, `messages` thread fetch, and `get_my_listing_performance()`.
   - Monitor p50 / p95 / p99 API response times in **Supabase Dashboard → Reports → API** and **Vercel Speed Insights** after deploying.
