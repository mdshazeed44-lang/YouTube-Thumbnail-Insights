import pytest
from src import transcript


class DummyFetcher:
    def get_transcript(self, video_id):
        assert video_id == "dQw4w9WgXcQ"
        return [
            {"text": "Hello world", "start": 0.0, "duration": 2.0},
            {"text": "Second line", "start": 2.0, "duration": 3.0},
        ]


def test_extract_video_id():
    url = "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
    assert transcript.extract_video_id(url) == "dQw4w9WgXcQ"


def test_fetch_transcript_with_dummy():
    url = "https://youtu.be/dQw4w9WgXcQ"
    segs = transcript.fetch_transcript_from_url(url, fetcher=DummyFetcher())
    assert isinstance(segs, list)
    assert len(segs) == 2
    assert segs[0]["text"] == "Hello world"


def test_extract_video_id_fail():
    with pytest.raises(ValueError):
        transcript.extract_video_id("https://example.com/")
