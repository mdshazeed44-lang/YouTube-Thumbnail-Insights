from collections import Counter
import re

STOPWORDS = set(["the","and","to","of","a","in","is","it","that","you","for","on","with","as","are","this","be","have","was","but","not","they","I","we","he","she","or","an","by","from"])

def extract_topics(transcript_text, top_n=8):
    """Simple topic extractor: tokenize, count nouns/phrases (bigrams), filter stopwords."""
    # basic cleanup
    text = re.sub(r"[^\w\s]", " ", transcript_text.lower())
    words = [w for w in text.split() if w and w not in STOPWORDS and len(w) > 2]
    # single-word counts
    uni = Counter(words)
    # bigrams
    bigrams = Counter()
    for i in range(len(words)-1):
        big = f"{words[i]} {words[i+1]}"
        bigrams[big] += 1
    # merge scores favoring bigrams
    candidates = Counter()
    for w,c in uni.items():
        candidates[w] += c
    for b,c in bigrams.items():
        candidates[b] += c*2
    # return top N topics
    return [t for t,_ in candidates.most_common(top_n)]


def generate_title_candidates(transcript_text, topics=None, max_candidates=10):
    """Generate simple title candidates by combining top topics with templates."""
    if topics is None:
        topics = extract_topics(transcript_text, top_n=6)
    templates = [
        "How to {topic} in {n} Minutes",
        "I Tried {topic} So You Don't Have To",
        "{topic}: 5 Things You Need to Know",
        "The Truth About {topic}",
        "{topic} — What They Won't Tell You",
        "{topic} Explained in Simple Terms",
        "Stop Doing This When {topic}",
        "{topic} — My Honest Review",
    ]
    candidates = []
    n = 7
    for t in topics:
        for temp in templates:
            title = temp.format(topic=t.title(), n=n)
            candidates.append(title)
            if len(candidates) >= max_candidates:
                return candidates
    return candidates
