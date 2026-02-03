from fastapi.testclient import TestClient
from src.api import app

client = TestClient(app)

EDGE_TRANSCRIPT = [
    {"text": ""},  # empty segment
    {"text": "So... um..."},  # filler/hesitation
    {"text": "Here's a long pause before the punchline."},
    {"text": "\n\n\n"},  # whitespace-only segment
    {"text": "In this video we cover: AI, ethics, deployment, scalability, and reliability."}
]

import src.transcript_fetcher as tf

class DummyEdge:
    def __init__(self, resp):
        self.resp = resp
    def __call__(self, url, languages=None):
        return {"video_id": "edge-case", "transcript": self.resp, "cached": False}


def test_transcript_endpoint_smoke_edge_cases(monkeypatch):
    """Integration smoke test: POST a mocked transcript containing empty segments,
    filler words, and whitespace-only segments. Assert API responds with expected
    JSON shape and handles edge cases without error.
    """
    monkeypatch.setattr(tf, 'fetch_transcript_from_url', DummyEdge(EDGE_TRANSCRIPT))
    resp = client.post('/api/transcript', json={'url': 'https://youtube.com/watch?v=edge-case'})
    assert resp.status_code == 200
    data = resp.json()

    # Basic shape
    assert isinstance(data, dict)
    assert 'video_id' in data and data['video_id'] == 'edge-case'
    assert 'transcript' in data and isinstance(data['transcript'], list)

    # Topics and title candidates should still be present
    assert 'topics' in data and isinstance(data['topics'], list)
    assert 'title_candidates' in data and isinstance(data['title_candidates'], list)

    # Ensure we didn't produce empty-topic-only results
    assert len(data['topics']) >= 1
    assert len(data['title_candidates']) >= 1

    # Verify candidates have required fields and scores are numeric-ish
    for c in data['title_candidates']:
        assert 'title' in c and isinstance(c['title'], str)
        assert 'score' in c
        # score may be a dict with multiple metrics or a number
        if isinstance(c['score'], dict):
            for v in c['score'].values():
                assert isinstance(v, (int, float))
        else:
            assert isinstance(c['score'], (int, float))
