from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, HttpUrl
from typing import Optional

from src.transcript_fetcher import fetch_transcript_from_url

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
    return {"video_url": url, "transcript": data.get('transcript'), "cached": data.get('cached', False)}
