Run: 2026-02-03 02:06 Europe/London
Task picked (A): Integrate topic extractor + title generation into transcript API endpoint
What I built:
- src/api.py: enhanced /api/transcript to assemble transcript text, extract topics (top 8 keywords), generate title candidates across styles (default/clickbait/concise), score each title, and return topics + ranked title_candidates in the response.
- tests/test_api_titles.py: TestClient unit test that monkeypatches fetch_transcript_from_url to return a dummy transcript and asserts the endpoint returns topics and title_candidates with score objects.
- Committed changes locally (git commit). No push.
Notes / next steps:
1) Add frontend UI to paste URL and visualize transcript, topics, and title candidates; debounce generation on paste.
2) Improve topic extraction (spaCy noun-chunking, phrase/bigram extraction, speaker weighting) and make styles more diverse.
3) Add integration test that mocks YouTubeTranscriptApi end-to-end and exercise caching + generation together.

No HTTP 429 encountered.



Run: 2026-02-03 01:50 Europe/London
Task picked (A): Topic extraction + Title candidate generation + simple scoring pipeline
What I built:
- src/title_generator.py: utilities to extract topic keywords from transcripts, generate title candidates (default/clickbait/concise styles), and score titles by topic coverage and length.
- tests/test_title_generator.py: unit tests for topic extraction, candidate generation, scoring, and empty-input edge cases.
- Committed changes locally (git commit). No push.
Notes / next steps:
1) Integrate extractor with transcript endpoint to return topics + title candidates after fetching transcript.
2) Improve topic extraction: add noun-chunking (spaCy), phrase/bigram extraction, and stop-word expansion; add weighting by recency and speaker emphasis.
3) Add UI: simple paste-URL → show transcript, topics, candidates, and scores; debounce generation on paste.

No HTTP 429 encountered.


Run: 2026-02-03 00:45 Europe/London
Task picked (A): Add HTTP endpoint (FastAPI) to accept YouTube URL and return transcript JSON.
What I built:
- src/api.py: FastAPI app with POST /api/transcript accepting JSON {"url": "<youtube_url>"} and returning {video_url, transcript}.
- tests/test_api.py: TestClient unit test that monkeypatches transcript.fetch_transcript_from_url to use a dummy fetcher and asserts endpoint returns expected JSON structure.
- requirements.txt: added fastapi and uvicorn to support running the API.
Commit: local git commit created (see HEAD) - no push.
Notes / next steps:
1) Integrate real YouTubeTranscriptApi in production container; ensure API key usage isn't required for transcripts (captions). Add server-side caching (Redis or file-cache) to avoid repeated transcript fetches and rate limits.
2) Add endpoint docs (OpenAPI) and simple frontend UI to paste URL and view transcript.
3) A2: Topic extraction from transcript + title candidate generation + scoring pipeline.

No HTTP 429 encountered.


Run: 2026-02-03 01:17 Europe/London
Task picked (A): Improve transcript caching — add TTL-based freshness and atomic cache writes; add unit test for cache freshness.
What I built:
- src/transcript_fetcher.py: honor TRANSCRIPT_CACHE_TTL (seconds, default 24h); only return cached transcript if fresh; write cache atomically via .tmp replace.
- tests/test_transcript_cache.py: unit test for _is_cache_fresh ensuring TTL behavior.
- Committed changes locally (git commit). No push.
Notes / next steps:
1) Integrate Redis as optional cache backend (config flag) for multi-instance deployments.
2) Add higher-level cache invalidation UI or admin endpoint to purge transcript cache when needed.
3) Add integration test that mocks YouTubeTranscriptApi to verify fetch+cache cycle end-to-end.

No HTTP 429 encountered.
