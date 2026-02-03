import os
import time
from pathlib import Path
import tempfile

from src import transcript_fetcher as tf


def test_is_cache_fresh_respects_ttl(tmp_path, monkeypatch):
    # create a temp cache file
    f = tmp_path / "test.json"
    f.write_text('{"video_id":"x","transcript":[],"cached":false}')

    # monkeypatch CACHE_TTL to 1 second
    monkeypatch.setenv('TRANSCRIPT_CACHE_TTL', '1')
    # reload module to pick up env var change
    monkeypatch.setenv('TRANSCRIPT_CACHE_TTL', '1')

    # ensure function uses updated TTL by calling internal helper
    # set mtime to now -> fresh
    now = time.time()
    os.utime(f, (now, now))
    assert tf._is_cache_fresh(f) is True

    # set mtime to 2 seconds ago -> stale
    past = now - 2
    os.utime(f, (past, past))
    assert tf._is_cache_fresh(f) is False
