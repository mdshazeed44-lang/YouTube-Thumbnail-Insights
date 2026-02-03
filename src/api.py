from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, HttpUrl
from typing import Optional

from src.transcript_fetcher import fetch_transcript_from_url
from src.title_generator import extract_topics, generate_title_candidates, score_title

app = FastAPI(title="YouTube Title Analyzer API")

class UrlIn(BaseModel):
    url: HttpUrl
    languages: Optional[list] = None

@app.post("/api/transcript")
async def get_transcript(payload: UrlIn):
    url = str(payload.url)
    try:
        data = fetch_transcript_from_url(url, languages=payload.languages)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail="internal error")

    transcript_segments = data.get('transcript') or []
    # join segment texts into a single transcript string for analysis
    if isinstance(transcript_segments, list):
        transcript_text = "\n".join(seg.get('text', '') for seg in transcript_segments)
    elif isinstance(transcript_segments, str):
        transcript_text = transcript_segments
    else:
        transcript_text = ''

    topics = extract_topics(transcript_text, top_n=8)

    # generate candidates across styles
    styles = ['default', 'clickbait', 'concise']
    candidates = []
    for style in styles:
        for t in generate_title_candidates(topics, style=style, max_candidates=6):
            candidates.append({
                'title': t,
                'style': style,
                'score': score_title(t, topics)
            })

    # sort candidates by overall score desc
    candidates = sorted(candidates, key=lambda c: c['score']['overall'], reverse=True)

    return {
        "video_url": url,
        "transcript": transcript_segments,
        "cached": data.get('cached', False),
        "topics": topics,
        "title_candidates": candidates
    }
