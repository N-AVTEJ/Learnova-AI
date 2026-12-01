from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.models.orm import Course
from app.services.db import get_db

router = APIRouter(prefix="/api/courses", tags=["courses"])


class CourseSummaryOut(BaseModel):
    id: str
    slug: str
    title: str


@router.get("", response_model=list[CourseSummaryOut])
def list_courses(db: Session = Depends(get_db)):
    courses = (
        db.query(Course)
        .filter(Course.is_published == True)  # noqa: E712
        .order_by(Course.created_at.asc())
        .all()
    )
    return [
        CourseSummaryOut(id=str(c.id), slug=c.slug, title=c.title)
        for c in courses
    ]
