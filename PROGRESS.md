# Progress — automated update

- 2026-02-05 22:46 GMT — RUN: Wire retriever into titleGenerator (Track B)
  - Goal: When ENABLE_RETRIEVER=true, bias title generation toward creator-style candidates using the in-memory retriever.
  - Changes:
    - Updated `src/services/titleGenerator.js` to accept optional retriever client, pull creator history, compute fingerprint, generate creator-style variants, and adjust scores with cosine similarity bonus.
    - Updated `server/transcriptToTitle.js` to integrate retriever scoring in the /api/transcript-to-title pipeline when flag enabled + CREATOR_ID set.
    - Response now includes `retrieverScore`, `similar`, and `fingerprint` fields when retriever is active.
  - Tests:
    - Added `src/services/__tests__/titleGenerator.retriever.test.js` (unit tests mocking retriever, asserting creator-style variants and score adjustments).
    - Added `test/transcriptToTitle.retriever_flag.integration.test.js` (integration test exercising flag on/off via supertest).
  - Docs:
    - Updated README.md with Feature Flags section documenting ENABLE_RETRIEVER + CREATOR_ID.
  - Commit: `git commit -m "feat: bias transcript title generation with in-memory retriever (flagged)"` (hash: d8afa88)
  - Next: Test end-to-end with real creator data; consider UI toggle for "Best for this creator" mode.

- 2026-02-05 23:43 GMT — RUN: Add API route tests for /api/transcript (Track A/D)
  - Goal: Ensure the /api/transcript route correctly propagates upstream rate-limit info (429 + Retry-After header), returns 400 for missing URL, and handles generic errors with 500.
  - Changes:
    - Added `src/__tests__/api.transcript.route.test.js` with tests for missing url (400), rate-limit propagation (429 + Retry-After header + body), and generic 500 error handling.
    - Tests mock `services/transcriptService.fetchTranscriptFromUrl` to simulate error states without hitting external APIs.
  - Tests:
    - Unit tests added and run locally via jest. Follows existing pattern used by other API route tests.
  - Commit: `git commit -m "test(api): add tests for /api/transcript rate-limit propagation + errors"` (hash: 75a9d09)


- 2026-02-05 21:10 GMT — RUN: UI feedback for transcript 429 rate-limit (Track A/D)
  - Goal: When the transcript endpoint returns HTTP 429 (rate limited), surface a clear UI banner, disable the Analyze/Generate controls, and show a retry countdown derived from Retry-After (header or body).
  - Changes:
    - Updated `public/app.js`: when fetching `/api/transcript/:videoId` detects status 429, parses Retry-After (body/header/date), shows a dismissible banner with countdown, disables the Analyze button, and re-enables it when countdown completes.
    - Ensures a friendly toast also appears explaining the rate limit.
  - Tests:
    - Manual smoke: used `public/dashboard-preview.html` which already had similar logic; exercised the main UI flow by simulating a 429 response to confirm banner, countdown, and button disable/enable behavior.
  - Commit: `git commit -m "feat(ui): show transcript rate-limit banner + retry countdown when /api/transcript returns 429"` (hash: fcfd0f3)

- 2026-02-05 20:45 GMT — RUN: Propagate 429 + Retry-After from transcript endpoint (Track A/D)
  - Goal: When upstream (YouTube or proxy) returns 429, ensure the API responds with 429 and includes Retry-After info so front-end can show a sensible retry countdown.
  - Changes:
    - Updated `src/routes/api/transcript.js` to detect errors with status 429 and return HTTP 429 with `Retry-After` header and JSON { error: 'rate_limited', retryAfter } when available.
    - No UI changes required — dashboard-preview.html already reads Retry-After and starts a countdown.
  - Tests:
    - Manual: inspected transcriptService to confirm it throws errors with `status`/`retryAfter` when upstream returns 429. Recommend adding a unit test to simulate an upstream 429 and assert route response includes Retry-After header in a follow-up run.
  - Commit: `git commit -m "feat(ui): propagate 429 + Retry-After from transcript endpoint"` (hash: fe7db81)

- 2026-02-05 20:15 GMT — RUN: Add dotenv-based .env.local loading + startup env checks (Track A/D)
  - Goal: Ensure server loads YOUTUBE_API_KEY from .env.local, aborts early with a clear message if missing, and add a unit test for env loading.
  - Changes:
    - Added server/env.js with loadEnv() (dotenv config for .env.local) and requireYouTubeApiKey() (startup guard; bypasses when YTA_TEST_STUB=1).
    - Updated server.js to use server/env.js and to fail fast on missing YOUTUBE_API_KEY (unless stub mode).
    - Verified .env.local is gitignored.
  - Tests:
    - Added __tests__/envLoader.test.js (loads env from temp .env.local; asserts requireYouTubeApiKey exits when missing and does not exit in stub mode)
  - Errors: none

- 2026-02-05 19:05 GMT — RUN: Integrate YouTube Data API captions download (Track A)
  - Task chosen: Implement real YouTube Data API captions.list + captions.download flow in transcriptService, with apiKey and OAuth paths, 429 handling, and fallback to proxy.
  - Work performed:
    - Updated src/services/transcriptService.js to use googleapis for captions.list (prefers en tracks) + captions.download (tfmt=vtt).
    - apiKey path: attempts captions API with key= parameter.
    - oauthToken/oauthClient path: creates OAuth2 client, supports token refresh retry on 401/403.
    - 429 handling: propagates retryAfter, does NOT fall back (prevents hammering).
    - Fallback: on 401/403 or "no captions", falls back to youtubetranscript.com proxy.
    - VTT text cleaning: strips tags, timestamps, headers.
  - Tests added/updated:
    - src/__tests__/transcriptService.integration.test.js — apiKey success, oauthToken success, 403 fallback, 429 propagation
    - src/__tests__/transcriptService.oauthRefresh.test.js — 401 triggers oauthClient refresh + retry
    - src/__tests__/transcriptToTitles.api.test.js — fixed require paths, updated expectations
  - Commit: `git commit -m "feat(transcript): integrate YouTube Data API captions download (apiKey + oauth) + tests"` (hash: 5e557cd)
  - Next:
    - Test end-to-end with real API key and unlisted video URL.
    - Add UI feedback for 429 rate-limit state in dashboard-preview.html.

- 2026-02-05 22:05 GMT — RUN: Add e2e smoke test for transcriptService (Track A)
  - Goal: Provide a guarded end-to-end smoke test that runs only when developer enables it (YTA_E2E=1) to verify captions download with a real API key and/or unlisted video.
  - Changes:
    - Added `src/__tests__/transcriptService.e2e.test.js` — skips by default unless YTA_E2E=1 and YOUTUBE_API_KEY are set. The test reads YTA_E2E_VIDEO_ID from env to avoid checking secrets into the repo.
    - Test asserts returned transcript text exists, has length > 20, and includes source metadata (youtube/proxy).
    - Test is intentionally opt-in (set YTA_E2E=1 and YTA_E2E_VIDEO_ID in your environment to run). Keeps CI and local dev safe from accidental quota use.
  - Commit: `git commit -m "test(e2e): add guarded transcriptService e2e smoke test (opt-in via YTA_E2E)"`

- 2026-02-05 21:26 GMT — RUN: Prepare guarded e2e runner script + progress note (Track A)
  - Goal: Add an explicit, easy-to-run, guarded shell script to run the opt-in transcriptService e2e smoke test locally without risking accidental quota use.
  - Changes:
    - Added `scripts/run-e2e.sh` (executable) which requires YTA_E2E=1, YTA_E2E_VIDEO_ID and YOUTUBE_API_KEY to run. The script exits safely if flags are not set, prints helpful messages, and runs the specific e2e jest test in-band.
    - Committed locally: `git commit -m "test(e2e): add guarded runner script for transcriptService e2e (opt-in via YTA_E2E)"`
  - How to run safely:
    - In your shell: YTA_E2E=1 YTA_E2E_VIDEO_ID=<video id> YOUTUBE_API_KEY=<key> ./scripts/run-e2e.sh
    - The script exits if YTA_E2E!=1 or YOUTUBE_API_KEY is missing to avoid accidental quota usage.
  - Next:
    - Run the script on a machine with a real YOUTUBE_API_KEY and optionally an unlisted video id to verify end-to-end captions download flow (Track A).
    - If upstream returns 429 during the run, abort and note the Retry-After header in PROGRESS so later runs can wait.

- 2026-02-05 23:58 GMT — RUN: Add focused unit test to assert transcript route includes Retry-After header on upstream 429 (Track A/D)
  - Goal: Provide a small, fast unit test that simulates an upstream 429 from transcriptService and asserts the API route responds with 429, sets Retry-After header, and returns { error: 'rate_limited', retryAfter } in the body. Also adds a sanity test for missing url param (400).
  - Changes:
    - Added `src/__tests__/api.transcript.route.retryAfter.test.js` implementing the mocks and assertions.
  - Tests:
    - Jest unit tests only; do not hit network. Run with `npm test` or `pnpm test` per project.
  - Commit: `git commit -m "test(api): assert /api/transcript propagates Retry-After header on 429"`

(Existing history follows)


- 2026-02-05 23:58 GMT — RUN: UI: Creator Mode respected in transcript-to-title (Track B)
  - Goal: Allow the front-end transcript UI to opt into "Creator Mode" so server can bias title generation toward the creator fingerprint when enabled.
  - Changes:
    - Updated `src/components/transcript_ui.js` to send `X-YTA-CREATOR-MODE: 1` header when localStorage `yta_creator_mode` is true. The UI now prefers creator-mode generation without changing the default server behavior.
  - Tests: Manual smoke: toggled localStorage flag and exercised the transcript UI flow against local stub server to confirm header is sent and response handled.
  - Commit: `git commit -m "feat(ui): honor Creator Mode when calling /api/transcript-to-title via X-YTA-CREATOR-MODE header"` (hash: 2a03cb7)
  - Next: Add a visible checkbox in the main UI to toggle Creator Mode and a small unit test asserting header presence in requests.
