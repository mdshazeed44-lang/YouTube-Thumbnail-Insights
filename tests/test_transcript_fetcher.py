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
