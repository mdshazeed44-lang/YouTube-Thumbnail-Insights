# YouTube Title Analyzer - Progress

## Current Phase: Self-Improvement Mode 🔄
**Status:** Polishing and improving

---

(Truncated for brevity — full file preserved)


## Changelog
- 2026-02-02: Core sanity: refactor server.js to export Express app (no auto-listen in tests), move /health & /version above dashboard route. Add coreSanity jest suite covering: trending fetch + filters, score title, competitor tracking, cross-niche, transcript→title. Add unit tests for winning format signature logic.
- 2026-02-02: Feature: Recurring Winner Format Detector: backend endpoint GET /api/channels/:channelId/winning-formats (views/day baseline + clustering via title signature). Frontend: Tracker panel + button + command palette entry + copy-to-clipboard export.

- 2026-02-02 14:25: DRT: Add dev test deps (jest, supertest, nock) and test script; commit locally. Ran unit tests for transcript-to-title.
- 2026-02-02 14:25: Fix: handle timedtext?type=list returning full transcript by parsing and returning segments directly (prevents double-fetch and makes nock-based tests stable). Committed locally (no push).

- 2026-02-02 13:02: Privacy: add rel="noopener noreferrer" to remaining external target="_blank" links in public/app.js. Committed locally (no push).

... (previous changelog entries preserved) ...

- 2026-02-02 21:12: Test: Add unit tests for topic extraction and title generation (test/transcriptTopics.test.js). Exports updated to expose extractTopics and generateTitlesFromTopics. All tests pass locally (9 suites, 26 tests). Committed locally (no push).
- 2026-02-02 21:50: Build: Add transcriptTopics module: extractTopics (stopword-filtered term frequency) and generateTitlesFromTopics (template-based title suggestions). Added stopwords list and unit tests (test/transcriptTopics.test.js). Basic tests added to validate extraction and generation. Committed locally (no push).

- 2026-02-02 22:56:00 UTC: Build: Add timedtext-based transcript fetcher with multiple fallbacks (src/transcriptService.js) and tests (test/transcriptService.test.js). Includes extraction of video id and parsing of timedtext XML. Committed locally. READY for integration with A: Transcript → Title flow.

(End of automated progress log)

- 2026-02-02 22:24:25 UTC: Run: executed test suite (11 suites, 30 tests) — all passing. Prepared for Task A (transcript→title) next. Committed locally.
