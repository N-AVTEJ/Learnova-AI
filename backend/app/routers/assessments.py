from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified

from app.models.assessments import (
    AdaptiveAnswerRequest,
    AdaptiveAnswerResponse,
    AdaptiveCatalogConceptOut,
    AdaptiveCatalogCourseOut,
    AdaptiveConceptSummaryOut,
    AdaptiveFeedbackOut,
    AdaptiveLevelUpOut,
    AdaptiveQuestionOut,
    AdaptiveSessionStateOut,
    AdaptiveSessionSummaryOut,
    AdaptiveStartRequest,
    AdaptiveStartResponse,
    AssessmentCreate,
    AssessmentOut,
    AssessmentUpdate,
)
from app.models.orm import (
    AdaptiveSession,
    Assessment,
    AssessmentResult,
    Concept,
    Course,
    MasteryScore,
    Question,
    User,
)
from app.services.adaptive_engine import (
    MAX_QUESTIONS_PER_CONCEPT,
    START_DIFFICULTY,
    XP_PER_DIFFICULTY,
    check_answer,
    finalize_concept_result,
    next_difficulty,
    select_next_question,
    should_stop_concept,
)
from app.services.auth import AuthenticatedUser, get_current_user
from app.services.db import get_db
from app.services.mastery import classify_mastery_status

router = APIRouter(prefix="/api/assessments", tags=["assessments"])


def _to_assessment_out(
    assessment: Assessment,
    course_title: str | None = None,
    concept_title: str | None = None,
    latest_result: AssessmentResult | None = None,
) -> AssessmentOut:
    return AssessmentOut(
        id=UUID(assessment.id),
        course_id=UUID(assessment.course_id),
        concept_id=UUID(assessment.concept_id) if assessment.concept_id else None,
        title=assessment.title,
        assessment_type=assessment.assessment_type,
        questions=assessment.questions if isinstance(assessment.questions, list) else [],
        passing_score=float(assessment.passing_score),
        created_at=assessment.created_at,
        updated_at=assessment.updated_at,
        course_title=course_title,
        concept_title=concept_title,
        latest_score=float(latest_result.score) if latest_result else None,
        latest_passed=bool(latest_result.passed) if latest_result else None,
        latest_completed_at=latest_result.completed_at if latest_result else None,
    )


def _to_question_out(
    question: Question,
    concept_title: str,
    question_number: int,
) -> AdaptiveQuestionOut:
    return AdaptiveQuestionOut(
        id=UUID(question.id),
        concept_id=UUID(question.concept_id),
        concept_title=concept_title,
        difficulty=int(question.difficulty),
        question_type=question.question_type,
        question_text=question.question_text,
        options=list(question.options) if isinstance(question.options, list) else [],
        question_number=question_number,
        max_questions=MAX_QUESTIONS_PER_CONCEPT,
    )


def _to_session_state_out(
    session_row: AdaptiveSession,
    course_title: str | None = None,
) -> AdaptiveSessionStateOut:
    state = session_row.state or {}
    queue = state.get("concept_queue", [])
    return AdaptiveSessionStateOut(
        session_id=UUID(session_row.id),
        course_id=UUID(session_row.course_id) if session_row.course_id else None,
        course_title=course_title,
        status=session_row.status,  # type: ignore[arg-type]
        xp_earned=int(state.get("xp_earned", 0)),
        streak=int(state.get("streak", 0)),
        best_streak=int(state.get("best_streak", 0)),
        total_answered=int(state.get("total_answered", 0)),
        total_correct=int(state.get("total_correct", 0)),
        current_concept_index=int(state.get("current_concept_index", 0)),
        total_concepts=len(queue),
        current_difficulty=int(state.get("current_difficulty", START_DIFFICULTY)),
    )


def _build_session_summary(session_row: AdaptiveSession) -> AdaptiveSessionSummaryOut:
    state = session_row.state or {}
    completed = [
        AdaptiveConceptSummaryOut(**item) for item in state.get("completed_concepts", [])
    ]
    leveled_up = [c for c in completed if c.leveled_up]
    total_answered = int(state.get("total_answered", 0))
    total_correct = int(state.get("total_correct", 0))
    accuracy = round((total_correct / total_answered) * 100.0, 1) if total_answered > 0 else 0.0

    most_improved: AdaptiveConceptSummaryOut | None = None
    if completed:
        most_improved = max(
            completed,
            key=lambda c: (c.score_delta, c.leveled_up, c.new_score),
        )

    return AdaptiveSessionSummaryOut(
        session_id=UUID(session_row.id),
        total_xp=int(state.get("xp_earned", 0)),
        total_answered=total_answered,
        total_correct=total_correct,
        accuracy=accuracy,
        best_streak=int(state.get("best_streak", 0)),
        concepts_assessed=completed,
        concepts_leveled_up=leveled_up,
        most_improved_concept=most_improved,
    )


@router.get("/adaptive/catalog", response_model=list[AdaptiveCatalogCourseOut])
def get_adaptive_catalog(
    user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    courses = (
        db.query(Course)
        .filter((Course.is_published == True) | (Course.created_by == user.id))  # noqa: E712
        .order_by(Course.created_at.asc())
        .all()
    )
    if not courses:
        return []

    course_ids = [c.id for c in courses]
    concepts = (
        db.query(Concept)
        .filter(Concept.course_id.in_(course_ids))
        .order_by(Concept.order_index.asc())
        .all()
    )

    q_counts_rows = (
        db.query(Question.concept_id, func.count(Question.id))
        .group_by(Question.concept_id)
        .all()
    )
    q_count_by_concept = {cid: int(cnt) for cid, cnt in q_counts_rows}

    mastery_rows = db.query(MasteryScore).filter(MasteryScore.user_id == user.id).all()
    mastery_by_concept = {m.concept_id: m for m in mastery_rows}

    concepts_by_course: dict[str, list[AdaptiveCatalogConceptOut]] = {cid: [] for cid in course_ids}
    for co in concepts:
        q_count = q_count_by_concept.get(co.id, 0)
        if q_count == 0:
            continue
        ms = mastery_by_concept.get(co.id)
        score = float(ms.score) if ms else None
        status_str = classify_mastery_status(score, ms.last_assessed_at if ms else None)
        concepts_by_course.setdefault(co.course_id, []).append(
            AdaptiveCatalogConceptOut(
                id=UUID(co.id),
                title=co.title,
                summary=co.summary,
                order_index=co.order_index,
                question_count=q_count,
                mastery_score=score,
                status=status_str,  # type: ignore[arg-type]
            )
        )

    catalog: list[AdaptiveCatalogCourseOut] = []
    for course in courses:
        course_concepts = concepts_by_course.get(course.id, [])
        if not course_concepts:
            continue
        catalog.append(
            AdaptiveCatalogCourseOut(
                id=UUID(course.id),
                slug=course.slug,
                title=course.title,
                description=course.description,
                difficulty=course.difficulty,
                concepts=course_concepts,
            )
        )
    return catalog


@router.post("/adaptive/start", response_model=AdaptiveStartResponse, status_code=status.HTTP_201_CREATED)
def start_adaptive_session(
    payload: AdaptiveStartRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    selected_concepts: list[Concept] = []
    course_title: str | None = None
    course_id_str = str(payload.course_id) if payload.course_id else None

    if payload.concept_ids:
        requested_ids = [str(cid) for cid in payload.concept_ids]
        rows = (
            db.query(Concept, Course.title)
            .join(Course, Course.id == Concept.course_id)
            .filter(
                Concept.id.in_(requested_ids),
                (Course.is_published == True) | (Course.created_by == user.id),  # noqa: E712
            )
            .all()
        )
        by_id = {co.id: (co, c_title) for co, c_title in rows}
        for cid in requested_ids:
            if cid in by_id:
                selected_concepts.append(by_id[cid][0])
                if course_title is None:
                    course_title = by_id[cid][1]
        if not course_id_str and selected_concepts:
            course_id_str = selected_concepts[0].course_id
    elif course_id_str:
        course = (
            db.query(Course)
            .filter(
                Course.id == course_id_str,
                (Course.is_published == True) | (Course.created_by == user.id),  # noqa: E712
            )
            .first()
        )
        if not course:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
        course_title = course.title
        course_concepts = (
            db.query(Concept)
            .filter(Concept.course_id == course.id)
            .order_by(Concept.order_index.asc())
            .all()
        )
        mastery_rows = db.query(MasteryScore).filter(MasteryScore.user_id == user.id).all()
        mastery_by_concept = {m.concept_id: m for m in mastery_rows}
        priority = {"not_assessed": 0, "weak": 1, "improving": 2, "mastered": 3}

        eligible: list[tuple[int, int, Concept]] = []
        for co in course_concepts:
            has_questions = db.query(Question.id).filter(Question.concept_id == co.id).first() is not None
            if not has_questions:
                continue
            ms = mastery_by_concept.get(co.id)
            st = classify_mastery_status(
                float(ms.score) if ms else None,
                ms.last_assessed_at if ms else None,
            )
            eligible.append((priority.get(st, 0), co.order_index, co))

        eligible.sort(key=lambda item: (item[0], item[1]))
        selected_concepts = [item[2] for item in eligible[: payload.max_concepts]]
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide either course_id or concept_ids to start an adaptive diagnostic.",
        )

    if not selected_concepts:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No concepts with diagnostic questions found for this selection.",
        )

    first_concept = selected_concepts[0]
    first_question = select_next_question(
        db=db,
        concept_id=first_concept.id,
        target_difficulty=START_DIFFICULTY,
        asked_question_ids=[],
    )
    if not first_question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No diagnostic questions available for the selected concept.",
        )

    now = datetime.now(timezone.utc)
    state: dict[str, Any] = {
        "course_title": course_title,
        "concept_queue": [c.id for c in selected_concepts],
        "concept_titles": {c.id: c.title for c in selected_concepts},
        "current_concept_index": 0,
        "current_difficulty": START_DIFFICULTY,
        "current_question_id": first_question.id,
        "asked_question_ids": [first_question.id],
        "concept_history": [],
        "completed_concepts": [],
        "xp_earned": 0,
        "streak": 0,
        "best_streak": 0,
        "total_answered": 0,
        "total_correct": 0,
    }

    session_row = AdaptiveSession(
        user_id=user.id,
        course_id=course_id_str,
        status="in_progress",
        state=state,
        created_at=now,
        updated_at=now,
    )
    db.add(session_row)
    db.commit()
    db.refresh(session_row)

    return AdaptiveStartResponse(
        session=_to_session_state_out(session_row, course_title=course_title),
        question=_to_question_out(first_question, first_concept.title, question_number=1),
    )


@router.post("/adaptive/answer", response_model=AdaptiveAnswerResponse)
def submit_adaptive_answer(
    payload: AdaptiveAnswerRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session_row = (
        db.query(AdaptiveSession)
        .filter(
            AdaptiveSession.id == str(payload.session_id),
            AdaptiveSession.user_id == user.id,
        )
        .first()
    )
    if not session_row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Adaptive session not found")
    if session_row.status == "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Adaptive session is already completed",
        )

    state: dict[str, Any] = dict(session_row.state or {})
    expected_qid = state.get("current_question_id")
    if str(payload.question_id) != str(expected_qid):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Submitted question does not match the active question in this session",
        )

    question = db.query(Question).filter(Question.id == str(payload.question_id)).first()
    if not question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")

    is_correct = check_answer(question, payload.answer)
    prev_diff = int(question.difficulty)
    xp_awarded = prev_diff * XP_PER_DIFFICULTY if is_correct else 0
    nxt_diff = next_difficulty(prev_diff, is_correct)

    state["xp_earned"] = int(state.get("xp_earned", 0)) + xp_awarded
    state["total_answered"] = int(state.get("total_answered", 0)) + 1
    if is_correct:
        state["total_correct"] = int(state.get("total_correct", 0)) + 1
        state["streak"] = int(state.get("streak", 0)) + 1
        state["best_streak"] = max(int(state.get("best_streak", 0)), state["streak"])
    else:
        state["streak"] = 0

    concept_history = list(state.get("concept_history", []))
    concept_history.append(
        {
            "question_id": question.id,
            "difficulty": prev_diff,
            "correct": is_correct,
            "xp_earned": xp_awarded,
            "user_answer": payload.answer,
            "question_text": question.question_text,
            "explanation": question.explanation or "",
        }
    )
    state["concept_history"] = concept_history

    stop_triggered, stop_reason = should_stop_concept(concept_history)
    asked_ids = list(state.get("asked_question_ids", []))
    queue = list(state.get("concept_queue", []))
    c_idx = int(state.get("current_concept_index", 0))
    current_concept_id = queue[c_idx]

    next_q: Question | None = None
    if not stop_triggered:
        next_q = select_next_question(
            db=db,
            concept_id=current_concept_id,
            target_difficulty=nxt_diff,
            asked_question_ids=asked_ids,
        )
        if next_q is None:
            stop_triggered = True
            stop_reason = "questions_exhausted"

    now = datetime.now(timezone.utc)
    concept_result_out: AdaptiveConceptSummaryOut | None = None
    level_up_out: AdaptiveLevelUpOut | None = None
    next_question_out: AdaptiveQuestionOut | None = None
    session_summary_out: AdaptiveSessionSummaryOut | None = None

    if stop_triggered:
        concept = db.query(Concept).filter(Concept.id == current_concept_id).first()
        if not concept:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Concept not found")

        summary_dict = finalize_concept_result(
            db=db,
            user_id=user.id,
            concept=concept,
            history=concept_history,
            stop_reason=stop_reason or "completed",
            now=now,
        )
        concept_result_out = AdaptiveConceptSummaryOut(**summary_dict)

        completed_concepts = list(state.get("completed_concepts", []))
        completed_concepts.append(summary_dict)
        state["completed_concepts"] = completed_concepts

        if summary_dict["leveled_up"]:
            level_up_out = AdaptiveLevelUpOut(
                concept_id=UUID(summary_dict["concept_id"]),
                concept_title=summary_dict["concept_title"],
                from_status=summary_dict["previous_status"],
                to_status=summary_dict["new_status"],
                previous_score=summary_dict["previous_score"],
                new_score=summary_dict["new_score"],
                mastery_level=summary_dict["mastery_level"],
            )

        # Advance to next concept in queue if available
        next_idx = c_idx + 1
        found_next = False
        while next_idx < len(queue):
            candidate_cid = queue[next_idx]
            candidate_q = select_next_question(
                db=db,
                concept_id=candidate_cid,
                target_difficulty=START_DIFFICULTY,
                asked_question_ids=asked_ids,
            )
            if candidate_q is not None:
                state["current_concept_index"] = next_idx
                state["current_difficulty"] = START_DIFFICULTY
                state["concept_history"] = []
                state["current_question_id"] = candidate_q.id
                asked_ids.append(candidate_q.id)
                state["asked_question_ids"] = asked_ids
                concept_title = state.get("concept_titles", {}).get(candidate_cid, "Concept")
                next_question_out = _to_question_out(candidate_q, concept_title, question_number=1)
                found_next = True
                break
            next_idx += 1

        if not found_next:
            state["current_question_id"] = None
            state["concept_history"] = []
            session_row.status = "completed"
            session_row.completed_at = now
    else:
        assert next_q is not None
        state["current_difficulty"] = int(next_q.difficulty)
        state["current_question_id"] = next_q.id
        asked_ids.append(next_q.id)
        state["asked_question_ids"] = asked_ids
        concept_title = state.get("concept_titles", {}).get(current_concept_id, "Concept")
        next_question_out = _to_question_out(
            next_q,
            concept_title,
            question_number=len(concept_history) + 1,
        )

    session_row.state = state
    session_row.updated_at = now
    flag_modified(session_row, "state")

    db.commit()
    db.refresh(session_row)

    if session_row.status == "completed":
        session_summary_out = _build_session_summary(session_row)

    feedback_out = AdaptiveFeedbackOut(
        question_id=UUID(question.id),
        correct=is_correct,
        correct_answer=question.correct_answer,
        explanation=question.explanation or "Review the underlying concept and keep going.",
        xp_awarded=xp_awarded,
        previous_difficulty=prev_diff,
        next_difficulty=int(state.get("current_difficulty", nxt_diff)),
    )

    return AdaptiveAnswerResponse(
        session=_to_session_state_out(session_row, course_title=state.get("course_title")),
        feedback=feedback_out,
        concept_completed=stop_triggered,
        concept_result=concept_result_out,
        level_up=level_up_out,
        next_question=next_question_out,
        session_summary=session_summary_out,
    )


@router.get("/adaptive/session/{session_id}", response_model=AdaptiveSessionSummaryOut)
def get_adaptive_session_summary(
    session_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session_row = (
        db.query(AdaptiveSession)
        .filter(
            AdaptiveSession.id == str(session_id),
            AdaptiveSession.user_id == user.id,
        )
        .first()
    )
    if not session_row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Adaptive session not found")
    return _build_session_summary(session_row)


@router.get("", response_model=list[AssessmentOut])
def list_assessments(
    course_id: UUID | None = Query(default=None),
    user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = (
        db.query(Assessment, Course.title, Concept.title)
        .join(Course, Course.id == Assessment.course_id)
        .outerjoin(Concept, Concept.id == Assessment.concept_id)
        .filter((Course.is_published == True) | (Course.created_by == user.id))  # noqa: E712
    )
    if course_id is not None:
        query = query.filter(Assessment.course_id == str(course_id))

    rows = query.order_by(Assessment.created_at.asc()).all()

    assessment_ids = [a.id for a, _, _ in rows]
    latest_by_assessment: dict[str, AssessmentResult] = {}
    if assessment_ids:
        results = (
            db.query(AssessmentResult)
            .filter(
                AssessmentResult.user_id == user.id,
                AssessmentResult.assessment_id.in_(assessment_ids),
            )
            .order_by(AssessmentResult.completed_at.desc())
            .all()
        )
        for res in results:
            if res.assessment_id not in latest_by_assessment:
                latest_by_assessment[res.assessment_id] = res

    return [
        _to_assessment_out(
            assessment,
            course_title=course_title,
            concept_title=concept_title,
            latest_result=latest_by_assessment.get(assessment.id),
        )
        for assessment, course_title, concept_title in rows
    ]


@router.get("/{assessment_id}", response_model=AssessmentOut)
def get_assessment(
    assessment_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(Assessment, Course.title, Concept.title)
        .join(Course, Course.id == Assessment.course_id)
        .outerjoin(Concept, Concept.id == Assessment.concept_id)
        .filter(
            Assessment.id == str(assessment_id),
            (Course.is_published == True) | (Course.created_by == user.id),  # noqa: E712
        )
        .first()
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found")

    assessment, course_title, concept_title = row
    latest = (
        db.query(AssessmentResult)
        .filter(
            AssessmentResult.assessment_id == assessment.id,
            AssessmentResult.user_id == user.id,
        )
        .order_by(AssessmentResult.completed_at.desc())
        .first()
    )
    return _to_assessment_out(
        assessment,
        course_title=course_title,
        concept_title=concept_title,
        latest_result=latest,
    )


def _assert_user_can_manage_course(
    db: Session,
    course_id: str,
    user_id: str,
) -> None:
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    db_user = db.query(User).filter(User.id == user_id).first()
    role = db_user.role if db_user else None
    if str(course.created_by) != str(user_id) and role not in ("instructor", "admin"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the course creator or an instructor/admin can manage assessments",
        )


@router.post("", response_model=AssessmentOut, status_code=status.HTTP_201_CREATED)
def create_assessment(
    payload: AssessmentCreate,
    user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _assert_user_can_manage_course(db, str(payload.course_id), user.id)
    now = datetime.now(timezone.utc)
    assessment = Assessment(
        course_id=str(payload.course_id),
        concept_id=str(payload.concept_id) if payload.concept_id else None,
        title=payload.title,
        assessment_type=payload.assessment_type,
        questions=payload.questions,
        passing_score=payload.passing_score,
        created_at=now,
        updated_at=now,
    )
    db.add(assessment)
    db.commit()
    db.refresh(assessment)
    return _to_assessment_out(assessment)


@router.put("/{assessment_id}", response_model=AssessmentOut)
def update_assessment(
    assessment_id: UUID,
    payload: AssessmentUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    assessment = db.query(Assessment).filter(Assessment.id == str(assessment_id)).first()
    if not assessment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found")

    _assert_user_can_manage_course(db, assessment.course_id, user.id)

    has_updates = False
    if payload.title is not None:
        assessment.title = payload.title
        has_updates = True
    if payload.concept_id is not None:
        assessment.concept_id = str(payload.concept_id)
        has_updates = True
    if payload.assessment_type is not None:
        assessment.assessment_type = payload.assessment_type
        has_updates = True
    if payload.questions is not None:
        assessment.questions = payload.questions
        has_updates = True
    if payload.passing_score is not None:
        assessment.passing_score = payload.passing_score
        has_updates = True

    if not has_updates:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields to update")

    assessment.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(assessment)
    return _to_assessment_out(assessment)


@router.delete("/{assessment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_assessment(
    assessment_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    assessment = db.query(Assessment).filter(Assessment.id == str(assessment_id)).first()
    if not assessment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found")

    _assert_user_can_manage_course(db, assessment.course_id, user.id)
    db.delete(assessment)
    db.commit()
