from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.models.orm import Concept, Course
from app.models.resources import ConceptResource
from app.services.auth import get_current_user
from app.services.db import get_db
from app.services.youtube_resources import fetch_concept_resources

router = APIRouter(prefix="/api/resources", tags=["resources"])


@router.get(
    "/{concept_id}",
    response_model=list[ConceptResource],
    dependencies=[Depends(get_current_user)],
)
async def get_concept_resources(
    concept_id: UUID,
    db: Session = Depends(get_db),
) -> list[ConceptResource]:
    row = (
        db.query(Concept.id, Concept.title, Course.title, Course.slug)
        .join(Course, Course.id == Concept.course_id)
        .filter(Concept.id == str(concept_id), Course.is_published.is_(True))
        .first()
    )
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Concept not found",
        )

    concept_db_id, concept_title, course_title, course_slug = row
    return await fetch_concept_resources(
        concept_id=concept_db_id,
        course_title=course_title,
        course_slug=course_slug,
        concept_title=concept_title,
    )
