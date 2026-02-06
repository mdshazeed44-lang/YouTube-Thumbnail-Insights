#!/usr/bin/env python3
"""
Fetch YouTube transcript and output as JSON.
Usage: python3 transcript_fetcher.py <video_id>
"""
import sys
import json

# Remove current directory from path to avoid shadowing
if '' in sys.path:
    sys.path.remove('')
if '.' in sys.path:
    sys.path.remove('.')

try:
    from youtube_transcript_api import YouTubeTranscriptApi
except ImportError as e:
    print(json.dumps({"error": f"youtube-transcript-api not installed: {e}"}))
    sys.exit(1)

if len(sys.argv) < 2:
    print(json.dumps({"error": "no video_id provided"}))
    sys.exit(1)

video_id = sys.argv[1]
api = YouTubeTranscriptApi()

try:
    # New API: instantiate and call .fetch()
    transcript = api.fetch(video_id, languages=['en', 'en-US', 'en-GB'])
    result = [{"text": item.text, "start": item.start, "duration": item.duration} for item in transcript]
    print(json.dumps(result))
except Exception as e:
    # Try without language preference
    try:
        transcript = api.fetch(video_id)
        result = [{"text": item.text, "start": item.start, "duration": item.duration} for item in transcript]
        print(json.dumps(result))
    except Exception as e2:
        print(json.dumps({"error": str(e2)}))
        sys.exit(1)
