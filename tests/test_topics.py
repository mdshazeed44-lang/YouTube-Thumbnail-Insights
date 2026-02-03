from src.topics import extract_topics, generate_title_candidates


def test_extract_topics():
    text = """Today we're talking about quantum computing and how quantum algorithms can speed up certain tasks. Quantum supremacy, qubits, entanglement and error correction are all part of this discussion."""
    topics = extract_topics(text, top_n=5)
    assert 'quantum' in ' '.join(topics)


def test_generate_title_candidates():
    text = "ai automation and product design best practices for teams"
    candidates = generate_title_candidates(text, max_candidates=5)
    assert len(candidates) == 5
    assert any('AI' in t or 'Ai' in t or 'automation' in t.lower() for t in candidates)
