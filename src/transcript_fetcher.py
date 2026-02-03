from typing import Optional, Callable
import hashlib
import json
import os
import time
import logging
from pathlib import Path

from youtube_transcript_api import YouTubeTranscriptApi, TranscriptsDisabled
import requests

LOG = logging.getLogger(__name__)

CACHE_DIR = Path(__file__).resolve().parents[1] / ".cache" / "transcripts"
CACHE_DIR.mkdir(parents=True, exist_ok=True)

# TTL in seconds for cached transcripts. Default 24 hours. Set via env var TRANSCRIPT_CACHE_TTL
CACHE_TTL = int(os.getenv("TRANSCRIPT_CACHE_TTL", str(60 * 60 * 24)))

# Optional YouTube Data API key for captions fallback
YT_API_KEY = os.getenv("YT_API_KEY") or os.getenv("YOUTUBE_API_KEY") or os.getenv("GOOGLE_API_KEY")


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


def _attempt_captions_api(video_id: str, fetch_func: Optional[Callable] = None) -> Optional[list]:
    """Attempt to fetch captions via YouTube Data API captions.list -> downloadCaption.
    This will only work for captions that are publicly accessible with an API key. Private captions will require OAuth; in that case this will fail gracefully.
    Returns list of transcript segments ({'text', 'start', 'duration'}) or None on failure.
    """
    # If no YT API key is provided, still allow tests to inject a fetch_func to exercise the
    # captions fallback behaviour. In normal operation we require an API key to use the
    # captions.list endpoint.
    if not YT_API_KEY and not fetch_func:
        LOG.debug("No YouTube API key provided; skipping captions API fallback")
        return None

    # allow tests to inject a custom fetch function (signature: (url, timeout) -> response-like)
    fetch = fetch_func or requests.get

    try:
        # List captions for the video
        url = (
            f"https://www.googleapis.com/youtube/v3/captions?part=snippet&videoId={video_id}&key={YT_API_KEY}"
        )
        r = fetch(url, timeout=10)
        if getattr(r, 'status_code', None) != 200:
            LOG.debug("YouTube captions.list returned %s: %s", getattr(r, 'status_code', None), getattr(r, 'text', None))
            return None
        data = r.json()
        items = data.get('items', [])
        if not items:
            LOG.debug("No captions listed for video %s via captions.list", video_id)
            return None

        # prefer 'asr' (auto) or the first item
        caption_id = None
        for item in items:
            # snippet trackKind can be 'ASR' for auto-captions
            snippet = item.get('snippet', {})
            if snippet.get('trackKind', '').lower() == 'asr':
                caption_id = item['id']
                break
        if not caption_id:
            caption_id = items[0]['id']

        # Download caption. The API requires an OAuth authorized request to download non-trascript formats; however there is a vtt download endpoint for some captions
        download_url = f"https://www.youtube.com/api/timedtext?v={video_id}&id={caption_id}&fmt=vtt"
        r2 = fetch(download_url, timeout=10)
        if getattr(r2, 'status_code', None) != 200:
            LOG.debug("Failed to download caption %s via timedtext: %s", caption_id, getattr(r2, 'status_code', None))
            return None

        vtt = r2.text
        # Very small parser: split by cues and produce start/duration/text where possible
        segments = []
        for block in vtt.split('\n\n'):
            lines = block.strip().splitlines()
            if not lines:
                continue
            # first line may be cue number; second time range
            if len(lines) >= 2 and '-->' in lines[1]:
                time_range = lines[1]
                try:
                    start_s = _vtt_time_to_seconds(time_range.split('-->')[0].strip())
                    end_s = _vtt_time_to_seconds(time_range.split('-->')[1].split(' ')[0].strip())
                    text = ' '.join(lines[2:]) if len(lines) > 2 else lines[-1]
                    segments.append({'text': text, 'start': start_s, 'duration': max(0.0, end_s - start_s)})
                except Exception:
                    continue
            elif '-->' in lines[0]:
                # no cue number
                try:
                    start_s = _vtt_time_to_seconds(lines[0].split('-->')[0].strip())
                    end_s = _vtt_time_to_seconds(lines[0].split('-->')[1].split(' ')[0].strip())
                    text = ' '.join(lines[1:])
                    segments.append({'text': text, 'start': start_s, 'duration': max(0.0, end_s - start_s)})
                except Exception:
                    continue
        if segments:
            LOG.debug("Parsed %s segments from captions API for %s", len(segments), video_id)
            return segments
    except Exception as e:
        LOG.debug("Captions API fallback failed for %s: %s", video_id, e)
    return None


def _vtt_time_to_seconds(ts: str) -> float:
    # formats like 00:01:23.456 or 01:23.456
    parts = ts.split(':')
    parts = [float(p) for p in parts]
    if len(parts) == 3:
        h, m, s = parts
        return h * 3600 + m * 60 + s
    if len(parts) == 2:
        m, s = parts
        return m * 60 + s
    return parts[0]


def fetch_transcript_from_url(url: str, languages: Optional[list] = None, fetch_func: Optional[Callable] = None) -> dict:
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
        # try captions API fallback for cases like unlisted videos where transcript API refuses
        LOG.debug("TranscriptsDisabled for %s; attempting captions API fallback", video_id)
        captions = _attempt_captions_api(video_id, fetch_func=fetch_func)
        if captions:
            transcript = captions
        else:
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
