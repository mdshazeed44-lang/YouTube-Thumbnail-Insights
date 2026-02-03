from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from .topics import extract_topics, generate_title_candidates

router = APIRouter()

class TranscriptIn(BaseModel):
    url: str = None
    transcript: str

class TitlesOut(BaseModel):
    video_url: str = None
    topics: list
    title_candidates: list

@router.post('/api/generate-titles', response_model=TitlesOut)
async def generate_titles(payload: TranscriptIn):
    if not payload.transcript:
        raise HTTPException(status_code=400, detail='transcript required')
    topics = extract_topics(payload.transcript, top_n=8)
    titles = generate_title_candidates(payload.transcript, topics=topics, max_candidates=12)
    return {'video_url': payload.url, 'topics': topics, 'title_candidates': titles}
