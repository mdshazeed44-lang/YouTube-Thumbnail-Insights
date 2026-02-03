import pytest
import json
from pathlib import Path

from src.transcript_fetcher import _video_id_from_url, _cache_path, fetch_transcript_from_url


def test_video_id_extraction():
    assert _video_id_from_url('https://www.youtube.com/watch?v=abc123') == 'abc123'
    assert _video_id_from_url('https://youtu.be/xyz789') == 'xyz789'
    assert _video_id_from_url('https://www.youtube.com/watch?v=abc123&list=PL') == 'abc123'


def test_cache_path_and_cache_write(tmp_path, monkeypatch):
    # monkeypatch cache dir to tmp
    from importlib import reload
    import src.transcript_fetcher as tf
    tf.CACHE_DIR = Path(tmp_path) / 'transcripts'
    tf.CACHE_DIR.mkdir(parents=True)
    reload(tf)

    # create a fake cache file
    video_id = 'testvid'
    p = tf._cache_path(video_id)
    data = {"video_id": video_id, "transcript": [{"text": "hello", "start": 0, "duration": 1}], "cached": False}
    with p.open('w', encoding='utf-8') as f:
        json.dump(data, f)

    out = tf.fetch_transcript_from_url('https://youtu.be/testvid')
    assert out['cached'] is True
    assert out['video_id'] == 'testvid'
    assert isinstance(out['transcript'], list)


@pytest.mark.parametrize('bad_url', ['', 'not-a-url'])
def test_fetch_invalid_url_raises(bad_url):
    with pytest.raises(ValueError):
        fetch_transcript_from_url(bad_url)
