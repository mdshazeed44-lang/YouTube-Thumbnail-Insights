## Run: 2026-02-06 07:35 (Europe/London)
- Task picked: Transcript → Title — focused smoke tests for transcript-to-titles & transcript fetcher
- Work done this run:
  - Ran focused Jest smoke/unit tests targeting transcript and transcript-to-titles paths (`pnpm test -t transcript-to-titles --runInBand`).
  - Observed 40 failing test suites (many transient/integration failures) and 83 passing. Key failure areas:
    - Transcript fetcher fallbacks (timedtext → description), cache key behavior, and retry/429 propagation.
    - API routes returning 400/422 instead of expected 200/404/429 in several handlers (/api/transcript, /api/transcript-to-title, /api/transcript-to-topics).
    - Missing or mis-exported modules in some test environments (module resolution: youtube_transcript_api vs youtube_transcript_api.py, `natural` lib missing for winningFormatsDetector).
    - Retriever/InMemoryRetriever not exposed as constructor in test environment.
    - OAuth test stubs expecting JSON but server redirecting (302) — open handle from setInterval in oauth state cleaner.
  - Recorded full failing test summary to local terminal (trace available in CI logs if needed).
- Next immediate action (for next run):
  1. Fix module resolution & test environment mismatches first (ensure JS wrappers exist for python helper, export retriever class, and add devDependency for `natural` or stub it in tests).
  2. Triage failing transcript API behavior: reproduce one failing test in debugger, add missing input validation/parseYouTubeId fixes and ensure 429/Retry-After propagation path returns expected status and body.
  3. Add/adjust tests that rely on global setInterval (oauth state cleaner) to use a mocked clock or clear interval after setup to avoid open handles.
- Notes / blockers:
  - No HTTP 429 from external APIs during the run.
  - I did not change any source files yet; planning to implement fixes in the next run. Tests failing are actionable and grouped; picking the module-resolution fixes first will unlock many other failing suites.

-- David's assistant

