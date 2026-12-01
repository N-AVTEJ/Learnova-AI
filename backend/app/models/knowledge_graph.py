from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

MasteryStatus = Literal["mastered", "improving", "weak", "not_assessed"]


class MistakeItemOut(BaseModel):
    question_id: str
    prompt: str
    feedback: str
    student_answer: str = ""


class ConceptAttemptOut(BaseModel):
    result_id: UUID
    assessment_id: UUID
    assessment_title: str
    score: float
    passed: bool
    completed_at: datetime
    mistakes: list[MistakeItemOut] = Field(default_factory=list)


class RecommendedExerciseOut(BaseModel):
    assessment_id: UUID
    title: str
    assessment_type: str
    passing_score: float


class KnowledgeGraphNodeOut(BaseModel):
    id: UUID
    course_id: UUID
    course_title: str
    slug: str
    title: str
    summary: str | None = None
    order_index: int = 0
    mastery_score: float | None = None
    confidence: float | None = None
    status: MasteryStatus
    last_assessed_at: datetime | None = None
    past_attempts: list[ConceptAttemptOut] = Field(default_factory=list)
    recommended_exercises: list[RecommendedExerciseOut] = Field(default_factory=list)


class KnowledgeGraphEdgeOut(BaseModel):
    id: UUID
    course_id: UUID
    source: UUID
    target: UUID
    weight: float = 1.0


class KnowledgeGraphResponse(BaseModel):
    overall_mastery: float
    assessed_count: int
    total_count: int
    status_counts: dict[str, int]
    nodes: list[KnowledgeGraphNodeOut]
    edges: list[KnowledgeGraphEdgeOut]


class RecommendationResponse(BaseModel):
    concept_id: UUID | None = None
    concept_title: str | None = None
    course_title: str | None = None
    mastery_score: float | None = None
    status: MasteryStatus | None = None
    prerequisites: list[str] = Field(default_factory=list)
    recommendation: str
    generated_at: datetime
