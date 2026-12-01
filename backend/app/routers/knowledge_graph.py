from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.models.knowledge_graph import (
    ConceptAttemptOut,
    KnowledgeGraphEdgeOut,
    KnowledgeGraphNodeOut,
    KnowledgeGraphResponse,
    MistakeItemOut,
    RecommendationResponse,
    RecommendedExerciseOut,
)
from app.models.orm import (
    Assessment,
    AssessmentResult,
    Concept,
    ConceptDependency,
    Course,
    MasteryScore,
)
from app.services.auth import AuthenticatedUser, get_current_user
from app.services.db import get_db
from app.services.gemini import generate_concept_recommendation
from app.services.mastery import classify_mastery_status

router = APIRouter(tags=["knowledge-graph"])


def _extract_mistakes(
    questions: list[dict[str, Any]],
    stored_answers: Any,
) -> list[MistakeItemOut]:
    if not isinstance(stored_answers, dict):
        return []

    submitted = stored_answers.get("submitted")
    submitted_map = submitted if isinstance(submitted, dict) else {}
    q_results = stored_answers.get("question_results")
    if not isinstance(q_results, list):
        return []

    question_by_id: dict[str, dict[str, Any]] = {}
    for idx, q in enumerate(questions):
        if isinstance(q, dict):
            qid = str(q.get("id") or f"q{idx + 1}")
            question_by_id[qid] = q

    mistakes: list[MistakeItemOut] = []
    for item in q_results:
        if not isinstance(item, dict):
            continue
        if item.get("correct") is True:
            continue
        qid = str(item.get("question_id") or "")
        q_meta = question_by_id.get(qid, {})
        prompt = str(q_meta.get("prompt") or q_meta.get("question") or f"Question {qid}")
        feedback = str(item.get("feedback") or "Needs review.")
        student_ans = str(submitted_map.get(qid) or "")
        mistakes.append(
            MistakeItemOut(
                question_id=qid,
                prompt=prompt,
                feedback=feedback,
                student_answer=student_ans,
            )
        )
    return mistakes


def _fetch_graph_rows(
    db: Session,
    user_id: str,
    course_id: UUID | None = None,
) -> tuple[
    list[dict[str, Any]],
    list[dict[str, Any]],
    list[dict[str, Any]],
    list[dict[str, Any]],
]:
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
                "id": co.id,
                "course_id": co.course_id,
                "course_title": course_title,
                "slug": co.slug,
                "title": co.title,
                "summary": co.summary,
                "order_index": co.order_index,
                "mastery_score": ms.score if ms else None,
                "confidence": ms.confidence if ms else None,
                "last_assessed_at": ms.last_assessed_at if ms else None,
            }
        )

    dep_q = (
        db.query(ConceptDependency)
        .join(Course, Course.id == ConceptDependency.course_id)
        .filter((Course.is_published == True) | (Course.created_by == user_id))  # noqa: E712
    )
    if course_id is not None:
        dep_q = dep_q.filter(ConceptDependency.course_id == str(course_id))
    edge_objs = dep_q.order_by(ConceptDependency.created_at.asc()).all()
    edge_rows = [
        {
            "id": e.id,
            "course_id": e.course_id,
            "prerequisite_concept_id": e.prerequisite_concept_id,
            "dependent_concept_id": e.dependent_concept_id,
            "weight": e.weight,
        }
        for e in edge_objs
    ]

    assess_q = (
        db.query(Assessment)
        .join(Course, Course.id == Assessment.course_id)
        .filter(
            Assessment.concept_id.isnot(None),
            (Course.is_published == True) | (Course.created_by == user_id),  # noqa: E712
        )
    )
    if course_id is not None:
        assess_q = assess_q.filter(Assessment.course_id == str(course_id))
    assess_objs = assess_q.order_by(Assessment.created_at.asc()).all()
    assessment_rows = [
        {
            "id": a.id,
            "concept_id": a.concept_id,
            "title": a.title,
            "assessment_type": a.assessment_type,
            "passing_score": a.passing_score,
            "questions": a.questions,
        }
        for a in assess_objs
    ]

    res_q = (
        db.query(AssessmentResult, Assessment)
        .join(Assessment, Assessment.id == AssessmentResult.assessment_id)
        .filter(
            AssessmentResult.user_id == user_id,
            Assessment.concept_id.isnot(None),
        )
    )
    if course_id is not None:
        res_q = res_q.filter(Assessment.course_id == str(course_id))
    res_tuples = res_q.order_by(AssessmentResult.completed_at.desc()).all()
    result_rows = [
        {
            "result_id": ar.id,
            "assessment_id": ar.assessment_id,
            "score": ar.score,
            "passed": ar.passed,
            "answers": ar.answers,
            "completed_at": ar.completed_at,
            "concept_id": a.concept_id,
            "assessment_title": a.title,
            "questions": a.questions,
        }
        for ar, a in res_tuples
    ]

    return concept_rows, edge_rows, assessment_rows, result_rows


@router.get("/api/knowledge-graph", response_model=KnowledgeGraphResponse)
def get_knowledge_graph(
    course_id: UUID | None = Query(default=None),
    user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    concept_rows, edge_rows, assessment_rows, result_rows = _fetch_graph_rows(
        db, user.id, course_id
    )

    exercises_by_concept: dict[str, list[RecommendedExerciseOut]] = {}
    for row in assessment_rows:
        cid = str(row["concept_id"])
        exercises_by_concept.setdefault(cid, []).append(
            RecommendedExerciseOut(
                assessment_id=UUID(str(row["id"])),
                title=row["title"],
                assessment_type=row["assessment_type"],
                passing_score=float(row["passing_score"]),
            )
        )

    attempts_by_concept: dict[str, list[ConceptAttemptOut]] = {}
    for row in result_rows:
        cid = str(row["concept_id"])
        questions = row["questions"] if isinstance(row["questions"], list) else []
        mistakes = _extract_mistakes(questions, row.get("answers"))
        attempts_by_concept.setdefault(cid, []).append(
            ConceptAttemptOut(
                result_id=UUID(str(row["result_id"])),
                assessment_id=UUID(str(row["assessment_id"])),
                assessment_title=row["assessment_title"],
                score=float(row["score"]),
                passed=bool(row["passed"]),
                completed_at=row["completed_at"],
                mistakes=mistakes,
            )
        )

    nodes: list[KnowledgeGraphNodeOut] = []
    status_counts = {
        "mastered": 0,
        "improving": 0,
        "weak": 0,
        "not_assessed": 0,
    }
    assessed_scores: list[float] = []

    for row in concept_rows:
        cid = str(row["id"])
        raw_score = row.get("mastery_score")
        last_assessed = row.get("last_assessed_at")
        score_val = float(raw_score) if raw_score is not None else None
        conf_val = float(row["confidence"]) if row.get("confidence") is not None else None
        status_val = classify_mastery_status(score_val, last_assessed)

        status_counts[status_val] += 1
        if status_val != "not_assessed" and score_val is not None:
            assessed_scores.append(score_val)

        nodes.append(
            KnowledgeGraphNodeOut(
                id=UUID(str(row["id"])),
                course_id=UUID(str(row["course_id"])),
                course_title=row["course_title"],
                slug=row["slug"],
                title=row["title"],
                summary=row.get("summary"),
                order_index=int(row.get("order_index") or 0),
                mastery_score=score_val if status_val != "not_assessed" else None,
                confidence=conf_val,
                status=status_val,  # type: ignore[arg-type]
                last_assessed_at=last_assessed,
                past_attempts=attempts_by_concept.get(cid, [])[:5],
                recommended_exercises=exercises_by_concept.get(cid, []),
            )
        )

    edges = [
        KnowledgeGraphEdgeOut(
            id=UUID(str(row["id"])),
            course_id=UUID(str(row["course_id"])),
            source=UUID(str(row["prerequisite_concept_id"])),
            target=UUID(str(row["dependent_concept_id"])),
            weight=float(row.get("weight") or 1.0),
        )
        for row in edge_rows
    ]

    overall_mastery = (
        round(sum(assessed_scores) / len(assessed_scores), 1)
        if assessed_scores
        else 0.0
    )

    return KnowledgeGraphResponse(
        overall_mastery=overall_mastery,
        assessed_count=len(assessed_scores),
        total_count=len(nodes),
        status_counts=status_counts,
        nodes=nodes,
        edges=edges,
    )


@router.get("/api/recommendation", response_model=RecommendationResponse)
async def get_recommendation(
    course_id: UUID | None = Query(default=None),
    user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    concept_rows, edge_rows, _, result_rows = _fetch_graph_rows(
        db, user.id, course_id
    )

    now = datetime.now(timezone.utc)
    if not concept_rows:
        return RecommendationResponse(
            recommendation="No concepts are available yet. Enroll in a published course or seed concepts to receive personalized recommendations.",
            generated_at=now,
        )

    title_by_id = {str(row["id"]): row["title"] for row in concept_rows}
    prereqs_by_concept: dict[str, list[str]] = {}
    for edge in edge_rows:
        dep_id = str(edge["dependent_concept_id"])
        pre_id = str(edge["prerequisite_concept_id"])
        if pre_id in title_by_id:
            prereqs_by_concept.setdefault(dep_id, []).append(title_by_id[pre_id])

    assessed = [
        row
        for row in concept_rows
        if row.get("mastery_score") is not None and row.get("last_assessed_at") is not None
    ]

    if assessed:
        target_row = min(
            assessed,
            key=lambda r: (float(r["mastery_score"]), int(r.get("order_index") or 0)),
        )
    else:
        target_row = min(
            concept_rows,
            key=lambda r: int(r.get("order_index") or 0),
        )

    target_id = str(target_row["id"])
    raw_score = target_row.get("mastery_score")
    last_assessed = target_row.get("last_assessed_at")
    score_val = float(raw_score) if (raw_score is not None and last_assessed is not None) else None
    status_val = classify_mastery_status(score_val, last_assessed)
    prerequisites = prereqs_by_concept.get(target_id, [])

    recent_mistakes: list[str] = []
    for res in result_rows:
        if str(res.get("concept_id")) != target_id:
            continue
        questions = res["questions"] if isinstance(res["questions"], list) else []
        for m in _extract_mistakes(questions, res.get("answers")):
            recent_mistakes.append(f"{m.prompt} ({m.feedback})")

    recommendation_text = await generate_concept_recommendation(
        concept_title=target_row["title"],
        course_title=target_row["course_title"],
        mastery_score=score_val,
        status_label=status_val,
        prerequisites=prerequisites,
        recent_mistakes=recent_mistakes,
    )

    return RecommendationResponse(
        concept_id=UUID(str(target_row["id"])),
        concept_title=target_row["title"],
        course_title=target_row["course_title"],
        mastery_score=score_val,
        status=status_val,  # type: ignore[arg-type]
        prerequisites=prerequisites,
        recommendation=recommendation_text,
        generated_at=now,
    )
