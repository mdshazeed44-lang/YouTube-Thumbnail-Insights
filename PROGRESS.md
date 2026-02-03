Run: 2026-02-03 00:30 Europe/London
Task picked (A): Implement transcript fetching from YouTube URL as foundation for Transcript → Title pipeline.
What I built:
- src/transcript.py: extract_video_id(url), fetch_transcript_from_url(url, fetcher=None) with injectable fetcher for tests.
- tests/test_transcript.py: unit tests covering id extraction, successful fetch with dummy fetcher, and failure case.
- requirements.txt listing youtube-transcript-api and pytest.
Commit: local git commit created (see HEAD) - no push.
Notes / next steps:
1) Add HTTP endpoint (FastAPI) to accept YouTube URL and return transcript JSON.
2) Integrate real YouTubeTranscriptApi in CI / container; add caching layer.
3) Follow-up task: A2 - extract topics from transcript + generate title candidates + scoring.

No HTTP 429 encountered.
