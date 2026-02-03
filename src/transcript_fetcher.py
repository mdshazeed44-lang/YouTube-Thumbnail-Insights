from typing import Optional
import hashlib
import json
import os
import time
from pathlib import Path

from youtube_transcript_api import YouTubeTranscriptApi, TranscriptsDisabled

CACHE_DIR = Path(__file__).resolve().parents[1] / ".cache" / "transcripts"
CACHE_DIR.mkdir(parents=True, exist_ok=True)

# TTL in seconds for cached transcripts. Default 24 hours. Set via env var TRANSCRIPT_CACHE_TTL
CACHE_TTL = int(os.getenv("TRANSCRIPT_CACHE_TTL", str(60 * 60 * 24)))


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


def _is_cache_fresh(cache_file: Path) -> bool:
    try:
        stat = cache_file.stat()
        age = time.time() - stat.st_mtime
        return age <= CACHE_TTL
    except Exception:
        return False


def fetch_transcript_from_url(url: str, languages: Optional[list] = None) -> dict:
    """Fetch transcript for a YouTube video URL.

    Returns dict: {"video_id": str, "transcript": [ {"text":..., "start":..., "duration":...}, ... ], "cached": bool}
    Raises ValueError if transcript unavailable.
    """
    video_id = _video_id_from_url(url)
    cache_file = _cache_path(video_id)

    # return cached copy if present and fresh
    if cache_file.exists() and _is_cache_fresh(cache_file):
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
        # write fresh cache atomically
        tmp = cache_file.with_suffix('.tmp')
        with tmp.open('w', encoding='utf-8') as f:
            json.dump(out, f)
        tmp.replace(cache_file)
    except Exception:
        pass

    return out
