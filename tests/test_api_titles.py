from fastapi.testclient import TestClient
from src.api import app

client = TestClient(app)

DUMMY_TRANSCRIPT = [
    {"text": "Today we're talking about machine learning, models, and deployment."},
    {"text": "The model achieved remarkable accuracy on the validation set."},
    {"text": "Deploying models to production requires testing and monitoring."}
]

# Monkeypatch fetch_transcript_from_url to return our dummy transcript
import src.transcript_fetcher as tf

class Dummy:
    def __init__(self, resp):
        self.resp = resp
    def __call__(self, url, languages=None):
        return {"video_id": "dummy", "transcript": self.resp, "cached": False}


def test_transcript_endpoint_titles(monkeypatch):
    monkeypatch.setattr(tf, 'fetch_transcript_from_url', Dummy(DUMMY_TRANSCRIPT))
    resp = client.post('/api/transcript', json={'url': 'https://youtube.com/watch?v=dummy'})
    assert resp.status_code == 200
    data = resp.json()
    assert 'topics' in data
    assert isinstance(data['topics'], list)
    assert len(data['topics']) > 0
    assert 'title_candidates' in data
    assert isinstance(data['title_candidates'], list)
    assert len(data['title_candidates']) > 0
    # verify each candidate has title, style, and score
    for c in data['title_candidates']:
        assert 'title' in c and 'style' in c and 'score' in c
        assert isinstance(c['score'], dict)
