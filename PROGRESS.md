# YouTube Title Analyzer - Progress

## Current Phase: Self-Improvement Mode 🔄
**Status:** Polishing and improving

---

(Truncated for brevity — full file preserved)


## Changelog
- 2026-02-02 14:25: DRT: Add dev test deps (jest, supertest, nock) and test script; commit locally. Ran unit tests for transcript-to-title.
- 2026-02-02 14:25: Fix: handle timedtext?type=list returning full transcript by parsing and returning segments directly (prevents double-fetch and makes nock-based tests stable). Committed locally (no push).

- 2026-02-02 13:02: Privacy: add rel="noopener noreferrer" to remaining external target="_blank" links in public/app.js. Committed locally (no push).

- 2026-02-02 12:29: Privacy: align server Referrer-Policy header with meta referrer (server.js). Committed locally (no push).

- 2026-02-02 12:13: Privacy: add <meta name="referrer" content="no-referrer"> to public/index.html to prevent referrer leakage from external links. Committed locally (no push).

- 2026-02-02 11:56: UX: Privacy: add rel="noreferrer" to external YouTube links (public/app.js). Committed locally (no push).

- 2026-02-02 11:39: Accessibility: Added skip link and main landmark for keyboard users (public/index.html). Committed locally (no push).

- 2026-02-02 11:23: Accessibility: Added aria-label to theme toggle button (public/index.html). Committed locally (no push).
- 2026-02-02 11:02: Dev: Added safe security headers to dev server responses (X-Content-Type-Options, X-Frame-Options, Referrer-Policy). Committed locally (no push).
- 2026-02-02 10:03: Accessibility: add aria-label to Install button (public/index.html). Committed locally (no push).
- 2026-02-02 09:45: Perf: Added preconnect/dns-prefetch for Google APIs to reduce YouTube API latency (public/index.html). Committed locally (no push).
- 2026-02-02: Dev: Local commit — Fixed header quota meter visibility and polished header controls (public/index.html, public/styles.css, server.js). Committed locally (no push).
- 2026-02-02: Fix: Header quota meter now visible and updates correctly — Frontend now supports header quota IDs (quota-fill / quota-text) and unhides the header quota meter when the API returns quota info. This restores the quota indicator in the header so users can see daily YouTube API usage at a glance. (public/app.js)
- 2026-02-02: Dev: Added X-Quota-* response headers to server (server.js) — exposes daily quota used, limit, and percent used on every HTTP response to help local dev and automated tests read quota status without calling /health. Committed locally (no push).
- 2026-02-02: Dev: Added lightweight /health endpoint to server.js — returns uptime, PID, port, YouTube API key presence, and quota status (getQuotaStatus). Committed locally (no push).
- 2026-02-02: Dev: Added public/robots.txt to disallow crawling on local development server. Committed locally (no push).
- 2026-02-02: Dev: Added /version endpoint that returns package name/version and latest git commit hash (if available). Committed locally (no push).
- 2026-02-02: Dev: Accessibility: make header quota meter screen-reader friendly (role=status + aria-live) — updated public/index.html and committed locally (no push).
- 2026-02-02 13:19: Transcript MVP: Added POST /api/transcript-to-title route (server/transcriptToTitle.js), unit tests (test/transcriptToTitle.test.js + fixtures), and simple transcript fetcher using Google's timedtext endpoint. Returns 5 candidate titles + topics. Committed locally (no push).
- 2026-02-02 14:07: Transcript: Improve caption track discovery — request timedtext type=list to enumerate available caption tracks, prefer English if present, fallback to first available track or direct English fetch when needed. Committed locally (no push).
- 2026-02-02 16:08: Test/Robustness: Ran full test suite (jest) locally — 3 test suites, 6 tests passed. Confirmed transcript caching prevents duplicate external fetches via nock-based test. No code changes required. Committed test run and results to PROGRESS.md. (local commit only)

- 2026-02-02 17:30: Test: Add smoke test for /api/transcript-to-title that uses transcriptCache to avoid network calls. Adds test/transcriptToTitle.cache.test.js and clears cache between tests. (local commit only)

- 2026-02-02 19:21: Dev: Add YouTube URL -> videoId extractor (server/ytUtils.js) + unit tests (test/ytUtils.test.js). Committed locally. This helper will be used to accept full YouTube URLs (including youtu.be, shorts, unlisted links) in the transcript-to-title endpoint input.

- 2026-02-02 19:45: Add: transcript-to-title endpoint now accepts raw `videoId` or full YouTube `url` (server/transcriptToTitle.js). Added unit tests (test/transcriptToTitle.videoId.test.js) that mock transcript cache to avoid network calls. Committed locally (no push).

- 2026-02-02 21:12: Test: Add unit tests for topic extraction and title generation (test/transcriptTopics.test.js). Exports updated to expose extractTopics and generateTitlesFromTopics. All tests pass locally (9 suites, 26 tests). Committed locally (no push).

(End of automated progress log)
