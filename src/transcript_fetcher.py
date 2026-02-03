from typing import Optional
import hashlib
import json
import os
from pathlib import Path

from youtube_transcript_api import YouTubeTranscriptApi, TranscriptsDisabled

CACHE_DIR = Path(__file__).resolve().parents[1] / ".cache" / "transcripts"
CACHE_DIR.mkdir(parents=True, exist_ok=True)


def _video_id_from_url(url: str) -> str:
    # crude extraction to support common YouTube URL formats
    if "v=" in url:
        return url.split("v=")[1].split("&")[0]
    if url.endswith('/'): 
        url = url[:-1]
    parts = url.split('/')
    return parts[-1]


def _cache_path(video_id: str) -> Path:
    # hashed filenames to be safe
    h = hashlib.sha1(video_id.encode('utf-8')).hexdigest()
    return CACHE_DIR / f"{h}.json"


def fetch_transcript_from_url(url: str, languages: Optional[list] = None) -> dict:
    """Fetch transcript for a YouTube video URL.

    Returns dict: {"video_id": str, "transcript": [ {"text":..., "start":..., "duration":...}, ... ], "cached": bool}
    Raises ValueError if transcript unavailable.
    """
    video_id = _video_id_from_url(url)
    cache_file = _cache_path(video_id)

    # return cached copy if present
    if cache_file.exists():
        try:
            with cache_file.open('r', encoding='utf-8') as f:
                data = json.load(f)
            data['cached'] = True
            return data
        except Exception:
            # ignore cache read issues and continue to fetch
            pass

    try:
        if languages:
            transcript_list = YouTubeTranscriptApi.list_transcripts(video_id)
            # attempt to fetch a transcript in preferred languages
            for lang in languages:
                try:
                    t = transcript_list.find_transcript([lang])
                    transcript = t.fetch()
                    break
                except Exception:
                    transcript = None
            if transcript is None:
                # fallback to manually fetch transcript (may raise)
                transcript = YouTubeTranscriptApi.get_transcript(video_id, languages=languages)
        else:
            transcript = YouTubeTranscriptApi.get_transcript(video_id)
    except TranscriptsDisabled:
        raise ValueError("Transcripts are disabled for this video")
    except Exception as e:
        raise ValueError(f"Failed to fetch transcript: {e}")

    out = {"video_id": video_id, "transcript": transcript, "cached": False}

    try:
        with cache_file.open('w', encoding='utf-8') as f:
            json.dump(out, f)
    except Exception:
        pass

    return out
