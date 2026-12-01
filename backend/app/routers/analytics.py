from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.models.analytics import (
    AnalyticsResponse,
    AnalyticsSummaryOut,
    LearningTrendPointOut,
    TopicScoreOut,
)
from app.models.orm import Assessment, AssessmentResult, Concept, Course, MasteryScore
from app.services.auth import AuthenticatedUser, get_current_user
from app.services.db import get_db
from app.services.mastery import classify_mastery_status

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


def _fetch_analytics_rows(
    db: Session,
    user_id: str,
    course_id: UUID | None = None,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    concept_q = (
        db.query(Concept, Course.title)
        .join(Course, Course.id == Concept.course_id)
        .filter((Course.is_published == True) | (Course.created_by == user_id))  # noqa: E712
    )
    if course_id is not None:
        concept_q = concept_q.filter(Concept.course_id == str(course_id))
    concept_tuples = concept_q.order_by(Course.created_at.asc(), Concept.order_index.asc()).all()

    mastery_rows = db.query(MasteryScore).filter(MasteryScore.user_id == user_id).all()
    mastery_by_concept = {m.concept_id: m for m in mastery_rows}

    concept_rows: list[dict[str, Any]] = []
    for co, course_title in concept_tuples:
        ms = mastery_by_concept.get(co.id)
        concept_rows.append(
            {
                "concept_id": co.id,
                "course_id": co.course_id,
                "course_title": course_title,
                "concept_title": co.title,
                "order_index": co.order_index,
                "mastery_score": ms.score if ms else None,
                "last_assessed_at": ms.last_assessed_at if ms else None,
            }
        )

    res_q = (
        db.query(AssessmentResult, Assessment, Course.title, Concept.title)
        .join(Assessment, Assessment.id == AssessmentResult.assessment_id)
        .join(Course, Course.id == Assessment.course_id)
        .outerjoin(Concept, Concept.id == Assessment.concept_id)
        .filter(
            AssessmentResult.user_id == user_id,
            (Course.is_published == True) | (Course.created_by == user_id),  # noqa: E712
        )
    )
    if course_id is not None:
        res_q = res_q.filter(Assessment.course_id == str(course_id))
    res_tuples = res_q.order_by(AssessmentResult.completed_at.asc()).all()

    result_rows = [
        {
            "result_id": ar.id,
            "assessment_id": ar.assessment_id,
            "score": ar.score,
            "passed": ar.passed,
            "completed_at": ar.completed_at,
            "assessment_title": a.title,
            "concept_id": a.concept_id,
            "concept_title": concept_title,
            "course_title": course_title,
        }
        for ar, a, course_title, concept_title in res_tuples
    ]

    return concept_rows, result_rows


@router.get("", response_model=AnalyticsResponse)
def get_analytics(
    course_id: UUID | None = Query(default=None),
    user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    concept_rows, result_rows = _fetch_analytics_rows(db, user.id, course_id)

    learning_trends: list[LearningTrendPointOut] = []
    scores_by_concept: dict[str, list[float]] = {}
    all_scores: list[float] = []
    passed_count = 0

    for row in result_rows:
        score_val = float(row["score"])
        passed_val = bool(row["passed"])
        all_scores.append(score_val)
        if passed_val:
            passed_count += 1

        if row.get("concept_id") is not None:
            scores_by_concept.setdefault(str(row["concept_id"]), []).append(score_val)

        learning_trends.append(
            LearningTrendPointOut(
                result_id=UUID(str(row["result_id"])),
                assessment_id=UUID(str(row["assessment_id"])),
                assessment_title=row["assessment_title"],
                concept_id=UUID(str(row["concept_id"])) if row.get("concept_id") else None,
                concept_title=row.get("concept_title"),
                course_title=row.get("course_title"),
                score=round(score_val, 1),
                passed=passed_val,
                completed_at=row["completed_at"],
            )
        )

    topic_scores: list[TopicScoreOut] = []
    assessed_mastery: list[float] = []
    concept_deltas: list[float] = []
    mastered_count = 0
    improving_count = 0
    weak_count = 0

    for row in concept_rows:
        cid = str(row["concept_id"])
        raw_mastery = row.get("mastery_score")
        last_assessed = row.get("last_assessed_at")
        mastery_val = float(raw_mastery) if raw_mastery is not None else None
        status_val = classify_mastery_status(mastery_val, last_assessed)

        if status_val == "mastered":
            mastered_count += 1
        elif status_val == "improving":
            improving_count += 1
        elif status_val == "weak":
            weak_count += 1

        effective_mastery = (
            round(mastery_val, 1)
            if status_val != "not_assessed" and mastery_val is not None
            else None
        )
        if effective_mastery is not None:
            assessed_mastery.append(effective_mastery)

        concept_attempts = scores_by_concept.get(cid, [])
        first_score = round(concept_attempts[0], 1) if concept_attempts else None
        latest_score = round(concept_attempts[-1], 1) if concept_attempts else None
        delta = (
            round(latest_score - first_score, 1)
            if len(concept_attempts) >= 2 and first_score is not None and latest_score is not None
            else None
        )
        if delta is not None:
            concept_deltas.append(delta)

        topic_scores.append(
            TopicScoreOut(
                concept_id=UUID(str(row["concept_id"])),
                concept_title=row["concept_title"],
                course_id=UUID(str(row["course_id"])),
                course_title=row["course_title"],
                mastery_score=effective_mastery,
                first_score=first_score,
                latest_score=latest_score,
                delta=delta,
                attempt_count=len(concept_attempts),
                status=status_val,  # type: ignore[arg-type]
            )
        )

    total_attempts = len(all_scores)
    average_score = round(sum(all_scores) / total_attempts, 1) if total_attempts else 0.0
    pass_rate = round((passed_count / total_attempts) * 100, 1) if total_attempts else 0.0
    overall_mastery = (
        round(sum(assessed_mastery) / len(assessed_mastery), 1)
        if assessed_mastery
        else 0.0
    )

    if concept_deltas:
        improvement_delta = round(sum(concept_deltas) / len(concept_deltas), 1)
    elif len(all_scores) >= 2:
        improvement_delta = round(all_scores[-1] - all_scores[0], 1)
    else:
        improvement_delta = 0.0

    return AnalyticsResponse(
        summary=AnalyticsSummaryOut(
            overall_mastery=overall_mastery,
            average_score=average_score,
            total_attempts=total_attempts,
            pass_rate=pass_rate,
            improvement_delta=improvement_delta,
            mastered_count=mastered_count,
            improving_count=improving_count,
            weak_count=weak_count,
            total_concepts=len(topic_scores),
        ),
        learning_trends=learning_trends,
        topic_scores=topic_scores,
    )
