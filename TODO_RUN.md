RUN TASK (cron): Transcript → Title MVP

Goal:
- Implement a minimal, reliable MVP endpoint that accepts a YouTube URL (including unlisted), fetches the video's transcript/captions (if available), extracts top topics, and returns 5 candidate titles with simple scoring.

Success criteria for this run:
1) POST /api/transcript-to-title accepts { url: string } and returns JSON:
   { status: 'ok', titles: [ { text, score, reason }, ... ], topics: [string] }
2) Transcript fetching uses YouTube captions where possible; when unavailable, returns a clear error.
3) Basic topic extraction (TF-IDF / keyword frequency) implemented.
4) Simple title generator: take dominant topics and produce 5 variations (numbered list, question, curiosity hook, direct promise, short punchy).
5) Add a small unit test covering: valid URL with mocked transcript -> expected JSON shape.
6) Commit changes locally (no push).

Notes:
- Keep implementation simple and well-factored; this is groundwork for A-track features.
- If YouTube API quota or transcript fetching hits rate limits, mock transcript retrieval and leave a clear note in PROGRESS for the next run.

Planned files created this run:
- server/transcriptToTitle.js (route + logic)
- test/transcriptToTitle.test.js (unit test, uses jest + nock or local mock)
- TODO_RUN.md (this file)

If anything blocks (429 or missing libs), stop and leave a short note in PROGRESS.md so the next run can resume.
