from fastapi.testclient import TestClient
from src.api import app

client = TestClient(app)

class DummyFetcher:
    def get_transcript(self, video_id):
        return [{'text': 'hello world', 'start': 0.0, 'duration': 2.0}]

def test_transcript_endpoint(monkeypatch):
    # inject dummy fetcher into transcript.fetch_transcript_from_url
    from src import transcript

    def dummy_fetch(url, fetcher=None):
        return DummyFetcher().get_transcript('dummy')

    monkeypatch.setattr(transcript, 'fetch_transcript_from_url', dummy_fetch)

    resp = client.post('/api/transcript', json={'url': 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'})
    assert resp.status_code == 200
    data = resp.json()
    assert data['video_url'].startswith('https://')
    assert isinstance(data['transcript'], list)
    assert data['transcript'][0]['text'] == 'hello world'
