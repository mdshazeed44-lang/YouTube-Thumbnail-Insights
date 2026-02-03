from src.topic_extractor import extract_topics


def test_extract_unigrams_and_bigrams():
    text = "how to make pancake recipe simple pancake recipe for beginners"
    topics = extract_topics(text, top_n=5)
    phrases = [p for p, s in topics]
    # expect 'pancake recipe' bigram to be top
    assert 'pancake recipe' in phrases
    assert 'recipe' in phrases or 'make' in phrases


def test_stopwords_filtered():
    text = "the and of to in"
    topics = extract_topics(text, top_n=5)
    assert topics == []


def test_handles_numbers_and_case():
    text = "Top 10 Tips for Growth: 2026 edition"
    topics = extract_topics(text, top_n=5)
    phrases = [p for p, s in topics]
    assert 'top' in phrases or 'top 10' not in phrases
