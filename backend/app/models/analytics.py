from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.knowledge_graph import MasteryStatus


class AnalyticsSummaryOut(BaseModel):
    overall_mastery: float = 0.0
    average_score: float = 0.0
    total_attempts: int = 0
    pass_rate: float = 0.0
    improvement_delta: float = 0.0
    mastered_count: int = 0
    improving_count: int = 0
    weak_count: int = 0
    total_concepts: int = 0


class LearningTrendPointOut(BaseModel):
    result_id: UUID
    assessment_id: UUID
    assessment_title: str
    concept_id: UUID | None = None
    concept_title: str | None = None
    course_title: str | None = None
    score: float
    passed: bool
    completed_at: datetime


class TopicScoreOut(BaseModel):
    concept_id: UUID
    concept_title: str
    course_id: UUID
    course_title: str
    mastery_score: float | None = None
    first_score: float | None = None
    latest_score: float | None = None
    delta: float | None = None
    attempt_count: int = 0
    status: MasteryStatus


class AnalyticsResponse(BaseModel):
    summary: AnalyticsSummaryOut
    learning_trends: list[LearningTrendPointOut] = Field(default_factory=list)
    topic_scores: list[TopicScoreOut] = Field(default_factory=list)
