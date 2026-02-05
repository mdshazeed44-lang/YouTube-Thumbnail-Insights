Run: 2026-02-05 (Europe/London)

## Task (this run): Add transcript→titles endpoint (Priority A)

What I did:
- Implemented transcript-to-titles flow: src/transcript/transcriptToTitles.js
  - Uses the existing youtube_transcript_api helper to fetch captions/transcript for a provided video URL
  - Uses src/services/retrieverStub.getTopicsFromTranscript to extract deterministic topics for local/dev runs
  - Uses the title ideas generator (src/ideas/titleIdeas.js) to return instant title candidates based on the top topic
- Added API endpoint: POST /api/transcript-to-titles
  - src/routes/api/transcript-to-titles.js
  - Accepts { videoUrl, count? } and returns { videoUrl, topics, primaryTopic, ideas }

Commit: feat(transcript): add transcript-to-titles flow + API endpoint (uses retrieverStub)

Status: done.

---


