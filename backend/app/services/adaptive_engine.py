from datetime import datetime, timezone
import random
from typing import Any

from sqlalchemy.orm import Session

from app.models.orm import Assessment, AssessmentResult, Concept, MasteryScore, Question
from app.services.mastery import classify_mastery_status

START_DIFFICULTY = 3
MIN_DIFFICULTY = 1
MAX_DIFFICULTY = 5
MAX_QUESTIONS_PER_CONCEPT = 8
XP_PER_DIFFICULTY = 10

# Maps final mastery difficulty level (0..5) to 0..100 score aligned with classify_mastery_status:
# >= 80 -> mastered (levels 4-5)
# 50..79 -> improving (level 3)
# < 50 -> weak (levels 0-2)
MASTERY_LEVEL_TO_SCORE: dict[int, float] = {
    0: 15.0,
    1: 25.0,
    2: 40.0,
    3: 65.0,
    4: 85.0,
    5: 95.0,
}

STATUS_RANK: dict[str, int] = {
    "not_assessed": 0,
    "weak": 1,
    "improving": 2,
    "mastered": 3,
}


def next_difficulty(current_difficulty: int, is_correct: bool) -> int:
    clamped = max(MIN_DIFFICULTY, min(MAX_DIFFICULTY, int(current_difficulty)))
    if is_correct:
        return min(MAX_DIFFICULTY, clamped + 1)
    return max(MIN_DIFFICULTY, clamped - 1)


def should_stop_concept(history: list[dict[str, Any]]) -> tuple[bool, str | None]:
    """
    Stop condition for a concept:
    1. 2 consecutive answers at the same difficulty level, OR
    2. 8 questions asked for this concept — whichever comes first.
    """
    if len(history) >= MAX_QUESTIONS_PER_CONCEPT:
        return True, "max_questions"
    if len(history) >= 2 and int(history[-1]["difficulty"]) == int(history[-2]["difficulty"]):
        return True, "consecutive_same_difficulty"
    return False, None


def compute_final_mastery_level(history: list[dict[str, Any]]) -> int:
    """
    Final mastery level for concept = highest difficulty level the user
    answered correctly at least twice in a row.

    Fallback when a session reaches the 8-question cap without 2 consecutive
    correct answers at the exact same difficulty (e.g., oscillating 3->4->3->4):
    - If no correct answers at all -> 0 (Weak).
    - If any difficulty has >= 2 total correct answers -> min(3, highest such difficulty)
      so Mastered (4-5) still requires 2 consecutive correct answers at 4 or 5.
    - Otherwise -> max(1, min(3, highest_correct_difficulty - 1)).
    """
    if not history:
        return 0

    best_consecutive_level = 0
    for idx in range(1, len(history)):
        prev = history[idx - 1]
        curr = history[idx]
        if (
            prev.get("correct") is True
            and curr.get("correct") is True
            and int(prev["difficulty"]) == int(curr["difficulty"])
        ):
            best_consecutive_level = max(best_consecutive_level, int(curr["difficulty"]))

    if best_consecutive_level > 0:
        return max(MIN_DIFFICULTY, min(MAX_DIFFICULTY, best_consecutive_level))

    correct_diffs = [int(item["difficulty"]) for item in history if item.get("correct") is True]
    if not correct_diffs:
        return 0

    counts: dict[int, int] = {}
    for d in correct_diffs:
        counts[d] = counts.get(d, 0) + 1
    repeated_diffs = [d for d, count in counts.items() if count >= 2]
    if repeated_diffs:
        return min(3, max(repeated_diffs))

    return max(1, min(3, max(correct_diffs) - 1))


def map_level_to_mastery_score(level: int) -> float:
    clamped = max(0, min(MAX_DIFFICULTY, int(level)))
    return MASTERY_LEVEL_TO_SCORE[clamped]


def is_level_up(previous_status: str, new_status: str) -> bool:
    prev_rank = STATUS_RANK.get(previous_status, 0)
    new_rank = STATUS_RANK.get(new_status, 0)
    return new_rank > prev_rank and new_status in ("improving", "mastered")


def check_answer(question: Question, user_answer: str) -> bool:
    return user_answer.strip().lower() == question.correct_answer.strip().lower()


def select_next_question(
    db: Session,
    concept_id: str,
    target_difficulty: int,
    asked_question_ids: list[str],
    rng: random.Random | None = None,
) -> Question | None:
    """
    Pull next question from `questions` table at target_difficulty,
    excluding already-asked questions this session.
    Falls back to nearest available difficulty if the exact bucket is exhausted.
    """
    excluded = set(asked_question_ids)
    all_questions = (
        db.query(Question)
        .filter(Question.concept_id == concept_id)
        .order_by(Question.id.asc())
        .all()
    )
    available = [q for q in all_questions if q.id not in excluded]
    if not available:
        return None

    picker = rng or random
    exact = [q for q in available if int(q.difficulty) == int(target_difficulty)]
    if exact:
        return picker.choice(exact)

    # Nearest difficulty fallback
    available.sort(key=lambda q: (abs(int(q.difficulty) - int(target_difficulty)), int(q.difficulty)))
    nearest_dist = abs(int(available[0].difficulty) - int(target_difficulty))
    nearest = [q for q in available if abs(int(q.difficulty) - int(target_difficulty)) == nearest_dist]
    return picker.choice(nearest)


def finalize_concept_result(
    db: Session,
    user_id: str,
    concept: Concept,
    history: list[dict[str, Any]],
    stop_reason: str,
    now: datetime | None = None,
) -> dict[str, Any]:
    """
    Compute final mastery level, map to Mastered/Improving/Weak, and write
    to existing `assessment_results` and `mastery_scores` tables.
    """
    current_time = now or datetime.now(timezone.utc)

    existing_mastery = (
        db.query(MasteryScore)
        .filter(
            MasteryScore.user_id == user_id,
            MasteryScore.concept_id == concept.id,
        )
        .first()
    )
    previous_score = float(existing_mastery.score) if existing_mastery else None
    previous_status = classify_mastery_status(
        previous_score,
        existing_mastery.last_assessed_at if existing_mastery else None,
    )

    mastery_level = compute_final_mastery_level(history)
    new_score = map_level_to_mastery_score(mastery_level)
    new_status = classify_mastery_status(new_score, current_time)
    confidence = round(min(1.0, 0.4 + 0.075 * len(history)), 2)

    # Ensure an Assessment row exists for this concept so AssessmentResult FK is satisfied
    assessment = (
        db.query(Assessment)
        .filter(
            Assessment.concept_id == concept.id,
            Assessment.assessment_type == "diagnostic",
        )
        .first()
    )
    if not assessment:
        assessment = (
            db.query(Assessment)
            .filter(Assessment.concept_id == concept.id)
            .first()
        )
    if not assessment:
        assessment = Assessment(
            course_id=concept.course_id,
            concept_id=concept.id,
            title=f"{concept.title} Diagnostic",
            assessment_type="diagnostic",
            questions=[],
            passing_score=65.0,
            created_at=current_time,
            updated_at=current_time,
        )
        db.add(assessment)
        db.flush()

    submitted_map: dict[str, str] = {}
    question_results: list[dict[str, Any]] = []
    correct_count = 0
    xp_earned = 0

    for item in history:
        qid = str(item["question_id"])
        is_correct = bool(item["correct"])
        if is_correct:
            correct_count += 1
        xp_earned += int(item.get("xp_earned", 0))
        submitted_map[qid] = str(item.get("user_answer", ""))
        question_results.append(
            {
                "question_id": qid,
                "correct": is_correct,
                "score": 1.0 if is_correct else 0.0,
                "feedback": str(item.get("explanation") or ""),
                "difficulty": int(item["difficulty"]),
                "prompt": str(item.get("question_text") or ""),
            }
        )

    passed = new_score >= float(assessment.passing_score or 65.0)
    result_row = AssessmentResult(
        user_id=user_id,
        assessment_id=assessment.id,
        score=new_score,
        passed=passed,
        answers={
            "mode": "adaptive",
            "concept_id": concept.id,
            "mastery_level": mastery_level,
            "stop_reason": stop_reason,
            "xp_earned": xp_earned,
            "submitted": submitted_map,
            "question_results": question_results,
        },
        completed_at=current_time,
    )
    db.add(result_row)

    if existing_mastery:
        existing_mastery.score = new_score
        existing_mastery.confidence = confidence
        existing_mastery.last_assessed_at = current_time
    else:
        db.add(
            MasteryScore(
                user_id=user_id,
                concept_id=concept.id,
                score=new_score,
                confidence=confidence,
                last_assessed_at=current_time,
            )
        )

    leveled_up = is_level_up(previous_status, new_status)
    score_delta = round(new_score - (previous_score if previous_score is not None else 0.0), 1)

    return {
        "concept_id": concept.id,
        "concept_title": concept.title,
        "mastery_level": mastery_level,
        "previous_score": previous_score,
        "new_score": new_score,
        "score_delta": score_delta,
        "previous_status": previous_status,
        "new_status": new_status,
        "leveled_up": leveled_up,
        "confidence": confidence,
        "questions_answered": len(history),
        "correct_count": correct_count,
        "xp_earned": xp_earned,
        "stop_reason": stop_reason,
    }
