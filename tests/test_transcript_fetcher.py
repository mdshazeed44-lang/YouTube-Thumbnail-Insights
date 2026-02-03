import pytest
from unittest.mock import patch, MagicMock
from src.transcript_fetcher import fetch_transcript_from_url, _cache_path
from youtube_transcript_api import TranscriptsDisabled
import json
from pathlib import Path


def test_fetch_transcript_success_tmpdir(tmp_path, monkeypatch):
    video_id = "abc123"
    url = f"https://www.youtube.com/watch?v={video_id}"

    sample_transcript = [{"text": "hello world", "start": 0.0, "duration": 2.0}]

    mock_get = MagicMock(return_value=sample_transcript)
    monkeypatch.setattr('src.transcript_fetcher.YouTubeTranscriptApi.get_transcript', mock_get)

    # ensure cache dir is inside tmp and doesn't interfere with local cache
    cache_file = _cache_path(video_id)
    # remove any existing cache file for cleanliness
    try:
        cache_file.unlink()
    except Exception:
        pass

    result = fetch_transcript_from_url(url)
    assert result['video_id'] == video_id
    assert result['transcript'] == sample_transcript
    assert result['cached'] is False

    # second call should use cache
    result2 = fetch_transcript_from_url(url)
    assert result2['cached'] is True


def test_fetch_transcript_transcripts_disabled(monkeypatch):
    video_id = "nodoc"
    url = f"https://youtu.be/{video_id}"

    def raise_disabled(vid):
        raise TranscriptsDisabled('disabled')

    monkeypatch.setattr('src.transcript_fetcher.YouTubeTranscriptApi.get_transcript', raise_disabled)

    with pytest.raises(ValueError) as ei:
        fetch_transcript_from_url(url)
    assert 'Transcripts are disabled' in str(ei.value)


def test_fetch_transcript_with_languages(monkeypatch):
    video_id = "withlang"
    url = f"https://www.youtube.com/watch?v={video_id}&t=10s"

    mock_list = MagicMock()
    mock_transcript_obj = MagicMock()
    mock_transcript_obj.fetch.return_value = [{"text": "hola", "start": 0.0, "duration": 1.0}]
    mock_list.find_transcript.return_value = mock_transcript_obj

    monkeypatch.setattr('src.transcript_fetcher.YouTubeTranscriptApi.list_transcripts', lambda vid: mock_list)

    result = fetch_transcript_from_url(url, languages=['es'])
    assert result['video_id'] == video_id
    assert isinstance(result['transcript'], list)
    assert result['transcript'][0]['text'] == 'hola'


def test_captions_api_fallback_with_injected_fetch(monkeypatch):
    """Simulate TranscriptsDisabled and test that captions API fallback works when providing a custom fetch_func."""
    video_id = "unlisted123"
    url = f"https://www.youtube.com/watch?v={video_id}"

    # make get_transcript raise TranscriptsDisabled
    def raise_disabled(vid):
        raise TranscriptsDisabled('disabled')

    monkeypatch.setattr('src.transcript_fetcher.YouTubeTranscriptApi.get_transcript', raise_disabled)

    # Prepare fake captions.list JSON response
    captions_list_json = {
        'items': [
            {
                'id': 'cap1',
                'snippet': {'trackKind': 'ASR'}
            }
        ]
    }

    # Prepare fake VTT content
    vtt_text = """WEBVTT

00:00:00.000 --> 00:00:02.000
Hello from captions

00:00:02.000 --> 00:00:04.000
Second line
"""

    class FakeResponse:
        def __init__(self, status_code, text=None, json_data=None):
            self.status_code = status_code
            self.text = text
            self._json = json_data

        def json(self):
            return self._json

    # fetch_func will return captions.list JSON for the captions endpoint, and VTT for timedtext
    def fake_fetch(url, timeout=10):
        if 'youtube/v3/captions' in url:
            return FakeResponse(200, json_data=captions_list_json)
        if 'api/timedtext' in url:
            return FakeResponse(200, text=vtt_text)
        return FakeResponse(404)

    result = fetch_transcript_from_url(url, fetch_func=fake_fetch)
    assert result['video_id'] == video_id
    assert isinstance(result['transcript'], list)
    # check that the parsed segments contain our captions text
    texts = [seg['text'] for seg in result['transcript']]
    assert 'Hello from captions' in texts
    assert 'Second line' in texts
