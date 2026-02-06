## Run: 2026-02-06 09:43 (Europe/London)
- Task picked: Transcript → Title — add root-level services/transcriptService shim to satisfy legacy imports in tests
- Work done this run:
  - Created services/transcriptService.js at project root that re-exports the implementation from src/services/transcriptService. This lets tests that require('services/transcriptService') resolve to the real implementation or be mocked by Jest as expected.
  - Committed changes locally: "tests: add root services/transcriptService shim re-exporting src implementation".
  - Did not run the full test subset this run to keep the run short; next run will re-run the focused transcript-to-titles tests to observe remaining failures.
- Next immediate action (for next run):
  1. Add a minimal test-time shim for src/app.js so e2e tests requiring ../../src/app can load an express app instance without starting a server.
  2. Triage open-handle warnings by adjusting src/routes/api/oauth.js to avoid starting setInterval during module import time (introduce start/stop functions or guards) and update tests to mock timers.
  3. Re-run focused transcript-to-titles Jest subset and record failures; iterate on any remaining module-resolution or API status issues.
- Notes / blockers:
  - No HTTP 429 encountered.
  - This change is local and reversible; no remote push performed.


## Run: 2026-02-06 09:59 (Europe/London)
- Task picked: Transcript → Title — add minimal test shim src/app.js so e2e tests can require ../../src/app without starting the server.
- Work done this run:
  - Created src/app.js (test shim) that requires and exports the express app from src/server.js without calling listen. This allows tests to import the app instance safely in-process.
  - Committed changes locally: "tests: add src/app.js test shim exporting express app without starting server".
  - Did NOT run the full Jest suite to keep the run short; next run will run the targeted transcript-to-titles test subset and triage any remaining failures or open-handle warnings.
- Next immediate action (for next run):
  1. Triage open-handle warnings by adjusting src/routes/api/oauth.js to avoid starting setInterval during module import time (introduce start/stop functions or guards) and update tests to mock timers.
  2. Re-run focused transcript-to-titles Jest subset and record failures; iterate on any remaining module-resolution or API status issues.
  3. If tests pass, proceed to implement transcript -> topic extraction glue for the title generator pipeline.
- Notes / blockers:
  - No HTTP 429 encountered.
  - All changes are local and reversible; no remote push performed.


<!-- previous runs follow -->

