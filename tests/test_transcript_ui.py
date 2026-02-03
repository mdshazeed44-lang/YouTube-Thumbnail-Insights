import json
from fastapi.testclient import TestClient
from src.api import app

client = TestClient(app)

def test_transcript_endpoint_basic(monkeypatch):
    # Monkeypatch fetch_transcript_from_url to avoid external calls
    def fake_fetch(url):
        return "This is a fake transcript. Topic: testing, python."
    monkeypatch.setattr('src.api.fetch_transcript_from_url', fake_fetch)

    resp = client.post('/api/transcript', json={'url':'https://www.youtube.com/watch?v=FAKEID'})
    assert resp.status_code == 200
    data = resp.json()
    assert 'transcript' in data
    assert 'topics' in data
    assert 'title_candidates' in data
    # basic shape checks
    assert isinstance(data['topics'], list)
    assert isinstance(data['title_candidates'], list)
    if data['title_candidates']:
        tc = data['title_candidates'][0]
        assert 'title' in tc
        assert 'score' in tc
        assert 'style' in tc
