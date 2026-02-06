# Architecture (Draft): Outcomes Loop (OAuth → Analytics → Outcomes)

This document describes the **safe scaffolding** for the Outcomes Loop. The goal is to add clean structure and UI/endpoint contracts **without shipping brittle OAuth**.

## Goals

- Keep the app functioning when OAuth is **unconfigured**.
- Provide stable endpoints + UI placeholders so other work can proceed.
- Establish the data flow for:
  1) OAuth token → 2) fetch performance → 3) store outcomes snapshots

## Data flow (intended)

1. **User connects OAuth**
   - UI calls `GET /api/oauth/start` to get an auth URL.
   - User completes consent in Google popup.
   - Google redirects to `GET /api/oauth/callback`.

2. **Backend obtains + stores tokens**
   - `src/services/analyticsService.js`
     - Uses `googleapis` OAuth2 client
     - Persists encrypted tokens to disk (requires `GA_TOKEN_ENCRYPTION_KEY`)
     - Provides `getConnectionStatus()` + token refresh

3. **Performance fetch** (future real implementation)
   - `src/services/youtubeAnalyticsFacade.js` (facade)
     - **Current behavior:** returns mock performance
     - **Future:** use `analyticsService.getOAuth2Client()` + `src/services/analyticsReports.js` to query YouTube Analytics API

4. **Store outcome snapshot**
   - `src/services/outcomesStore.js`
     - Append-only JSONL file: `data/outcomes.jsonl`
     - Each record = performance snapshot for a `videoId` at time `ts`

5. **UI reads outcomes + shows performance**
   - UI calls:
     - `GET /api/outcomes/list`
     - `POST /api/outcomes/pull` (fetch perf + store snapshot)

## Endpoints (Track C scaffolding)

### OAuth (existing)
- `GET  /api/oauth/status`
- `GET  /api/oauth/start`
- `GET  /api/oauth/callback`
- `POST /api/oauth/logout`

These endpoints are designed to return helpful JSON errors when unconfigured.

### YouTube Analytics (stub)
- `GET /api/youtube-analytics/status`
- `GET /api/youtube-analytics/video/:videoId`

These intentionally return **mock** data for now.

### Outcomes (stub)
- `GET  /api/outcomes/health`
- `GET  /api/outcomes/list?videoId=...&limit=...`
- `POST /api/outcomes/record` — manual snapshot insert
- `POST /api/outcomes/pull` — pulls mock perf via `youtubeAnalyticsFacade` and stores it

## UI

- `public/settings/outcomes.html` (existing): OAuth connection management.
- `public/settings/analytics-setup.html` (new): simple setup + performance placeholder UI.

## Non-goals (for now)

- No production-grade multi-user auth.
- No real YouTube Analytics query wiring in `youtubeAnalyticsFacade` yet.
- No DB migrations; file storage only.

## Migration path

- Replace `outcomesStore` with a DB-backed repository.
- Replace `youtubeAnalyticsFacade.getVideoPerformance` mock with real YouTube Analytics API calls.
- Add scheduled pulls / webhooks as needed.
