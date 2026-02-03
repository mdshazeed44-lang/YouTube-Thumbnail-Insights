import re
from collections import Counter

DEFAULT_STOPWORDS = set("""
 a about above after again against all am an and any are aren't as at be because been before being
 below between both but by can can't cannot could couldn't did didn't do does doesn't doing don't down
 during each few for from further had hadn't has hasn't have haven't having he he'd he'll he's her here
 here's hers herself him himself his how how's i i'd i'll i'm i've if in into is isn't it it's its itself
 let's me more most mustn't my myself no nor not of off on once only or other ought our ours ourselves
 out over own same shan't she she'd she'll she's should shouldn't so some such than that that's the their
 theirs them themselves then there there's these they they'd they'll they're they've this those through to too
 under until up very was wasn't we we'd we'll we're we've were weren't what what's when when's where where's
 which while who who's whom why why's with won't would wouldn't you you'd you'll you're you've your yours yourself yourselves
""".split())

WORD_RE = re.compile(r"\b[\w']+\b")

def normalize(text):
    return text.lower()


def extract_topics(text, top_n=8, stopwords=None):
    """Extracts unigram and bigram topics from text.

    Returns list of (phrase, score) sorted by score desc.
    """
    if stopwords is None:
        stopwords = DEFAULT_STOPWORDS

    text = normalize(text)
    tokens = WORD_RE.findall(text)
    # filter tokens
    tokens = [t for t in tokens if t not in stopwords and not t.isdigit()]

    unigrams = Counter(tokens)
    bigrams = Counter()
    for i in range(len(tokens)-1):
        a, b = tokens[i], tokens[i+1]
        if a in stopwords or b in stopwords:
            continue
        bigrams[f"{a} {b}"] += 1

    # score bigrams higher (weight 2)
    combined = Counter()
    for k,v in unigrams.items():
        combined[k] += v
    for k,v in bigrams.items():
        combined[k] += v * 2

    # return top_n phrases with their scores
    most = combined.most_common(top_n)
    return most

if __name__ == '__main__':
    sample = "I tried the 7-minute workout and it changed my life. This short workout for beginners is perfect."
    print(extract_topics(sample))
