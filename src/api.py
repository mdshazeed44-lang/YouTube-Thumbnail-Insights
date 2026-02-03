from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, HttpUrl
from .transcript import fetch_transcript_from_url

app = FastAPI(title="YouTube Title Analyzer API")

class UrlIn(BaseModel):
    url: HttpUrl

@app.post("/api/transcript")
async def get_transcript(payload: UrlIn):
    url = str(payload.url)
    try:
        transcript = fetch_transcript_from_url(url)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"video_url": url, "transcript": transcript}
