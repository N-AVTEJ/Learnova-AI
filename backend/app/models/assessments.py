from datetime import datetime
from typing import Any, Literal
from uuid import UUID
from pydantic import BaseModel, Field


class AssessmentCreate(BaseModel):
    course_id: UUID
    concept_id: UUID | None = None
    title: str = Field(..., min_length=1, max_length=200)
    assessment_type: Literal["diagnostic", "quiz", "mastery_check"] = "quiz"
    questions: list[dict[str, Any]] = Field(default_factory=list)
    passing_score: float = Field(default=70.0, ge=0, le=100)


class AssessmentUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    concept_id: UUID | None = None
    assessment_type: Literal["diagnostic", "quiz", "mastery_check"] | None = None
    questions: list[dict[str, Any]] | None = None
    passing_score: float | None = Field(default=None, ge=0, le=100)


class AssessmentOut(BaseModel):
    id: UUID
    course_id: UUID
    concept_id: UUID | None
    title: str
    assessment_type: str
    questions: list[dict[str, Any]]
    passing_score: float
    created_at: datetime
    updated_at: datetime
    course_title: str | None = None
    concept_title: str | None = None
    latest_score: float | None = None
    latest_passed: bool | None = None
    latest_completed_at: datetime | None = None


class AdaptiveCatalogConceptOut(BaseModel):
    id: UUID
    title: str
    summary: str | None = None
    order_index: int
    question_count: int
    mastery_score: float | None = None
    status: Literal["not_assessed", "weak", "improving", "mastered"]


class AdaptiveCatalogCourseOut(BaseModel):
    id: UUID
    slug: str
    title: str
    description: str | None = None
    difficulty: str
    concepts: list[AdaptiveCatalogConceptOut]


class AdaptiveStartRequest(BaseModel):
    course_id: UUID | None = None
    concept_ids: list[UUID] | None = None
    max_concepts: int = Field(default=3, ge=1, le=10)


class AdaptiveQuestionOut(BaseModel):
    id: UUID
    concept_id: UUID
    concept_title: str
    difficulty: int = Field(..., ge=1, le=5)
    question_type: str
    question_text: str
    options: list[str]
    question_number: int
    max_questions: int = 8


class AdaptiveSessionStateOut(BaseModel):
    session_id: UUID
    course_id: UUID | None = None
    course_title: str | None = None
    status: Literal["in_progress", "completed"]
    xp_earned: int
    streak: int
    best_streak: int
    total_answered: int
    total_correct: int
    current_concept_index: int
    total_concepts: int
    current_difficulty: int


class AdaptiveStartResponse(BaseModel):
    session: AdaptiveSessionStateOut
    question: AdaptiveQuestionOut


class AdaptiveAnswerRequest(BaseModel):
    session_id: UUID
    question_id: UUID
    answer: str = Field(..., min_length=1)


class AdaptiveFeedbackOut(BaseModel):
    question_id: UUID
    correct: bool
    correct_answer: str
    explanation: str
    xp_awarded: int
    previous_difficulty: int
    next_difficulty: int


class AdaptiveLevelUpOut(BaseModel):
    concept_id: UUID
    concept_title: str
    from_status: Literal["not_assessed", "weak", "improving", "mastered"]
    to_status: Literal["not_assessed", "weak", "improving", "mastered"]
    previous_score: float | None = None
    new_score: float
    mastery_level: int


class AdaptiveConceptSummaryOut(BaseModel):
    concept_id: UUID
    concept_title: str
    mastery_level: int
    previous_score: float | None = None
    new_score: float
    score_delta: float
    previous_status: Literal["not_assessed", "weak", "improving", "mastered"]
    new_status: Literal["not_assessed", "weak", "improving", "mastered"]
    leveled_up: bool
    confidence: float
    questions_answered: int
    correct_count: int
    xp_earned: int
    stop_reason: str


class AdaptiveSessionSummaryOut(BaseModel):
    session_id: UUID
    total_xp: int
    total_answered: int
    total_correct: int
    accuracy: float
    best_streak: int
    concepts_assessed: list[AdaptiveConceptSummaryOut]
    concepts_leveled_up: list[AdaptiveConceptSummaryOut]
    most_improved_concept: AdaptiveConceptSummaryOut | None = None


class AdaptiveAnswerResponse(BaseModel):
    session: AdaptiveSessionStateOut
    feedback: AdaptiveFeedbackOut
    concept_completed: bool
    concept_result: AdaptiveConceptSummaryOut | None = None
    level_up: AdaptiveLevelUpOut | None = None
    next_question: AdaptiveQuestionOut | None = None
    session_summary: AdaptiveSessionSummaryOut | None = None
