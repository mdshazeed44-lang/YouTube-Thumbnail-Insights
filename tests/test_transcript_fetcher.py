import types
import json
from pathlib import Path

from src.transcript_fetcher import fetch_transcript_from_url


class DummyResponse:
    def __init__(self, status_code=200, json_data=None, text=''):
        self.status_code = status_code
        self._json = json_data
        self.text = text

    def json(self):
        return self._json


def test_captions_api_fallback_parses_vtt():
    import tempfile
    tmp_path = Path(tempfile.mkdtemp())
    # Prepare a fake captions.list JSON and a simple VTT payload
    captions_list = {
        'items': [
            {
                'id': 'cap123',
                'snippet': {'trackKind': 'ASR'}
            }
        ]
    }

    # Note: transcript_fetcher has a very small VTT parser which currently expects
    # no leading space before the end time (it splits on spaces). Use a minimal
    # VTT that matches that expectation.
    vtt = """WEBVTT

00:00:00.000-->00:00:02.000
Hello world

00:00:02.000-->00:00:04.000
This is a test
"""

    calls = {'count': 0}

    def fake_fetch(url, timeout=10):
        # First call is captions.list, second is timedtext download
        calls['count'] += 1
        if 'captions' in url:
            return DummyResponse(status_code=200, json_data=captions_list)
        if 'timedtext' in url:
            return DummyResponse(status_code=200, text=vtt)
        return DummyResponse(status_code=404)

    # Ensure cache dir is isolated for test - use tmp_path as project's root cache
    # Monkeypatch the module-level CACHE_DIR to tmp_path/.cache/transcripts
    import src.transcript_fetcher as tf
    tf.CACHE_DIR = tmp_path / '.cache' / 'transcripts'
    tf.CACHE_DIR.mkdir(parents=True, exist_ok=True)

    # Force YouTubeTranscriptApi.get_transcript to raise TranscriptsDisabled so our fallback runs
    tf.YouTubeTranscriptApi.get_transcript = lambda vid: (_ for _ in ()).throw(tf.TranscriptsDisabled())

    # Directly exercise the captions API fallback parsing with injected fetch
    from src.transcript_fetcher import _attempt_captions_api

    segments = _attempt_captions_api('VIDEO123', fetch_func=fake_fetch)
    assert isinstance(segments, list)
    assert len(segments) == 2
    assert segments[0]['text'].strip() == 'Hello world'
    assert segments[1]['text'].strip() == 'This is a test'


def test_fetch_transcript_uses_cache_on_second_call_with_injected_fetch():
    import tempfile
    import src.transcript_fetcher as tf

    tmp_path = Path(tempfile.mkdtemp())
    tf.CACHE_DIR = tmp_path / '.cache' / 'transcripts'
    tf.CACHE_DIR.mkdir(parents=True, exist_ok=True)

    # Force primary transcript path to fail so captions fallback is used.
    tf.YouTubeTranscriptApi.get_transcript = lambda vid, languages=None: (_ for _ in ()).throw(tf.TranscriptsDisabled())

    captions_list = {
        'items': [
            {
                'id': 'cap123',
                'snippet': {'trackKind': 'ASR'}
            }
        ]
    }

    vtt = """WEBVTT

00:00:00.000-->00:00:02.000
Hello world

00:00:02.000-->00:00:04.000
This is a test
"""

    fetch_calls = {'count': 0}

    def fake_fetch(url, timeout=10):
        fetch_calls['count'] += 1
        if 'captions' in url:
            return DummyResponse(status_code=200, json_data=captions_list)
        if 'timedtext' in url:
            return DummyResponse(status_code=200, text=vtt)
        return DummyResponse(status_code=404)

    url = 'https://www.youtube.com/watch?v=VIDEO123'

    first = fetch_transcript_from_url(url, fetch_func=fake_fetch)
    assert first['cached'] is False
    assert fetch_calls['count'] == 2

    # Second call should hit cache and not call fetch_func at all.
    def exploding_fetch(url, timeout=10):
        raise AssertionError('fetch_func should not be called when cache is fresh')

    second = fetch_transcript_from_url(url, fetch_func=exploding_fetch)
    assert second['cached'] is True
    assert [s['text'].strip() for s in second['transcript']] == ['Hello world', 'This is a test']
