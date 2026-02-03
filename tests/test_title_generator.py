from src.title_generator import extract_topics, generate_title_candidates, score_title


def test_extract_topics_basic():
    transcript = """
    Today we're talking about python programming. Python is great for scripting, data, and web development.
    We'll also touch on machine learning and data science. Python, data, machine learning!
    """
    topics = extract_topics(transcript, top_n=5)
    assert 'python' in topics
    assert 'data' in topics
    assert 'machine' in topics or 'learning' in topics


def test_generate_title_candidates_and_scores():
    topics = ['python', 'data', 'machine', 'learning']
    cands = generate_title_candidates(topics, style='default')
    assert len(cands) >= 1
    scores = [score_title(c, topics) for c in cands]
    for s in scores:
        assert 'overall' in s
        assert 0.0 <= s['overall'] <= 1.0


def test_empty_inputs():
    assert extract_topics('', top_n=5) == []
    assert generate_title_candidates([], style='default') == []
    assert score_title('', [])['overall'] == 0.0
