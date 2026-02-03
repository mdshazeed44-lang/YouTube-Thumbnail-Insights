import json
from fastapi.testclient import TestClient
from src.api import app

client = TestClient(app)


def test_transcript_ui_endpoint(monkeypatch):
    # Monkeypatch the backend transcript fetch to return a predictable result
    def fake_fetch(url):
        return {
            'video_url': url,
            'transcript': 'hello world this is a test transcript about cats and baking',
            'topics': ['cats','baking']
        }
    monkeypatch.setattr('src.api.fetch_transcript_from_url', lambda u: fake_fetch(u))

    resp = client.post('/api/transcript', json={'url':'https://youtu.be/dummy'})
    assert resp.status_code == 200
    data = resp.json()
    assert 'transcript' in data
    assert 'topics' in data
    assert isinstance(data.get('title_candidates', []), list)
