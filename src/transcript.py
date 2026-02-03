"""
Simple transcript fetcher for YouTube videos using youtube_transcript_api.
Provides: fetch_transcript_from_url(url) -> list of segments
"""
from typing import List, Dict
import re

VIDEO_ID_RE = re.compile(r"(?:v=|youtu\.be/|/embed/)([A-Za-z0-9_-]{11})")


def extract_video_id(url: str) -> str:
    """Extract YouTube video id from a URL. Raises ValueError if not found."""
    m = VIDEO_ID_RE.search(url)
    if not m:
        raise ValueError("Could not extract video id from URL")
    return m.group(1)


def fetch_transcript_from_url(url: str, fetcher=None) -> List[Dict]:
    """
    Fetch transcript segments for a given YouTube URL.
    `fetcher` is injectable for testing; it should implement get_transcript(video_id).
    Returns list of dicts with keys: text, start, duration
    """
    video_id = extract_video_id(url)
    if fetcher is None:
        # lazy import to avoid hard dependency during static analysis
        try:
            from youtube_transcript_api import YouTubeTranscriptApi
        except Exception as e:
            raise RuntimeError("youtube_transcript_api is required to fetch transcripts: %s" % e)

        segments = YouTubeTranscriptApi.get_transcript(video_id)
    else:
        segments = fetcher.get_transcript(video_id)

    # normalize
    normalized = []
    for seg in segments:
        normalized.append({
            "text": seg.get("text") or "",
            "start": float(seg.get("start", 0.0)),
            "duration": float(seg.get("duration", 0.0)),
        })
    return normalized
