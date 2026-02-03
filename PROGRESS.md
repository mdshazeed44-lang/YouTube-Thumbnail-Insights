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
