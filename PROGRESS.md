Run: 2026-02-03 13:22 (Europe/London)

This automated run followed the project's RUN rules.

Selected task (from priority A-D):
- A) Make the transcript captions-fallback testable by injecting the network/fetch layer into the transcript fetcher (improves robustness and removes nock fragility).

What I did this run:
- Implemented dependency injection for network requests:
  - Added optional fetch_func parameter to _attempt_captions_api and fetch_transcript_from_url in src/transcript_fetcher.py.
  - fetch_func defaults to requests.get to preserve current behaviour in production, but tests can now inject a stubbed function (e.g., a jest mock or a local Python stub) to return controlled responses for captions.list and timedtext endpoints.
- Ran git commit locally: "transcript: allow injecting fetch function for captions fallback to improve testability" (changes committed on main branch; no push performed).

Why this change:
- Previous tests relied on nock intercepting network calls to youtube.com/googleapis which proved fragile in CI/local environments due to differences in fetch implementation/timing. Allowing an injectable fetch makes unit tests deterministic without network-level interception.

Next steps (next run):
1) Update the failing caption-fallback test to inject a stub fetch function that returns the expected captions.list JSON and timedtext VTT text, then run the single test to verify success.
2) If that succeeds, consider adding a small unit test that exercises the cache write/read path for the injected fetch scenario.
3) If desired, repeat for other network-heavy modules to make the suite more deterministic.

Notes:
- No HTTP 429 encountered.
- I stopped short of changing the test files in this run to avoid scope creep; next run I'll update tests to use the new injection.

Committed files:
- src/transcript_fetcher.py (updated)

I'll pick up test updates next run and aim to get the caption-fallback single test passing. If you prefer the quicker route (mock node-fetch in tests) instead of modifying production code, say so and I'll switch approaches next run.
