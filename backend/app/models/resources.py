from pydantic import BaseModel


class ConceptResource(BaseModel):
    video_id: str
    title: str
    thumbnail_url: str | None = None
    channel_title: str
    url: str
