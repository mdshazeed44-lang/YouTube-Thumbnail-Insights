import re
from collections import Counter

# Simple topic extraction and title generation utilities

def clean_text(text: str) -> str:
    text = text.lower()
    text = re.sub(r"https?://\S+", " ", text)
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text

STOP_WORDS = set([
    'the','and','is','in','to','of','a','for','on','with','that','this','it','as','are','was','but','be','by','an','from','or','we','you','i'
])

def extract_topics(transcript: str, top_n: int = 8) -> list:
    """Return top_n topic keywords from a transcript string."""
    if not transcript:
        return []
    text = clean_text(transcript)
    words = [w for w in text.split() if w not in STOP_WORDS and len(w) > 2]
    counts = Counter(words)
    topics = [w for w,_ in counts.most_common(top_n)]
    return topics


def generate_title_candidates(topics: list, style: str = "default", max_candidates: int = 6) -> list:
    """Generate simple title candidates from topic keywords.

    style: 'default' or 'clickbait' or 'concise'
    """
    if not topics:
        return []

    base = " ".join(topics[:3])
    candidates = []

    if style == 'concise':
        candidates.append(base.title())
        candidates.append((topics[0] + ': ' + topics[1]).title() if len(topics) > 1 else base.title())
    elif style == 'clickbait':
        candidates.append(f"You won't believe how {base} changed everything".title())
        candidates.append(f"The {topics[0].title()} Trick Everyone Missed" if topics else base.title())
        candidates.append(f"{topics[0].title()}: The Ultimate Guide")
    else:
        candidates.append(base.title())
        candidates.append(f"How to {topics[0]} & {topics[1]}".title() if len(topics) > 1 else base.title())
        candidates.append(f"Top {len(topics)} {topics[0].title()} Tips")

    # dedupe and trim
    seen = set()
    out = []
    for c in candidates:
        c = re.sub(r"\s+", " ", c).strip()
        if c.lower() not in seen:
            out.append(c)
            seen.add(c.lower())
        if len(out) >= max_candidates:
            break
    return out


def score_title(title: str, topics: list) -> dict:
    """Return a simple scoring object for a title.

    Scores:
    - topic_coverage: fraction of topic keywords present
    - length_score: 1.0 if length between 30-70 chars, otherwise scaled down
    - overall: weighted sum
    """
    if not title:
        return {'topic_coverage': 0.0, 'length_score': 0.0, 'overall': 0.0}
    t = clean_text(title)
    title_words = set(t.split())
    topics_clean = [clean_text(w) for w in topics]
    if topics_clean:
        coverage = sum(1 for w in topics_clean if w in title_words) / len(topics_clean)
    else:
        coverage = 0.0

    length = len(title)
    if 30 <= length <= 70:
        length_score = 1.0
    else:
        # scale down linearly to 0 at length 0 or 140
        length_score = max(0.0, 1.0 - abs(length - 50) / 50.0)

    overall = 0.6 * coverage + 0.4 * length_score
    return {'topic_coverage': round(coverage, 3), 'length_score': round(length_score, 3), 'overall': round(overall, 3)}
