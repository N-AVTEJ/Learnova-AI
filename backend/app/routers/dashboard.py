from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.models.orm import Assessment, AssessmentResult, Concept, Course, MasteryScore
from app.services.auth import AuthenticatedUser, get_current_user
from app.services.db import get_db

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


class DashboardCourseItem(BaseModel):
    id: str
    slug: str
    title: str
    description: str | None = None
    difficulty: str
    concept_count: int
    mastery_percent: int


class WeeklyActivityPoint(BaseModel):
    day: str
    assessments: int
    avg_score: int


class RecentPerformanceItem(BaseModel):
    id: str
    assessment_title: str
    assessment_type: str
    score: float
    passed: bool
    completed_at: datetime


class RecommendedLessonItem(BaseModel):
    concept_id: str
    concept_title: str
    course_title: str
    summary: str | None = None
    mastery_score: float


class DashboardResponse(BaseModel):
    user_email: str
    user_name: str | None = None
    overall_mastery: float
    streak_days: int
    completed_count: int
    mastered_concepts_count: int
    total_concepts_count: int
    courses: list[DashboardCourseItem]
    weekly_activity: list[WeeklyActivityPoint]
    recent_performance: list[RecentPerformanceItem]
    recommended_lessons: list[RecommendedLessonItem]


def _to_utc_date_str(dt: datetime) -> str:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc).date().isoformat()


def _compute_streak_days(completed_dates: list[datetime]) -> int:
    if not completed_dates:
        return 0

    unique_days = {_to_utc_date_str(dt) for dt in completed_dates}
    today = datetime.now(timezone.utc).date()
    yesterday = today - timedelta(days=1)

    if today.isoformat() not in unique_days and yesterday.isoformat() not in unique_days:
        return 0

    streak = 0
    cursor = today if today.isoformat() in unique_days else yesterday
    while cursor.isoformat() in unique_days:
        streak += 1
        cursor -= timedelta(days=1)
    return streak


def _build_weekly_activity(results: list[AssessmentResult]) -> list[WeeklyActivityPoint]:
    today = datetime.now(timezone.utc).date()
    points: list[WeeklyActivityPoint] = []

    for offset in range(6, -1, -1):
        day_date = today - timedelta(days=offset)
        day_key = day_date.isoformat()
        label = day_date.strftime("%a")

        day_results = [r for r in results if _to_utc_date_str(r.completed_at) == day_key]
        avg_score = (
            round(sum(float(r.score) for r in day_results) / len(day_results))
            if day_results
            else 0
        )
        points.append(
            WeeklyActivityPoint(
                day=label,
                assessments=len(day_results),
                avg_score=avg_score,
            )
        )
    return points


@router.get("", response_model=DashboardResponse)
def get_dashboard(
    user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DashboardResponse:
    courses = (
        db.query(Course)
        .filter((Course.is_published == True) | (Course.created_by == user.id))  # noqa: E712
        .order_by(Course.created_at.asc())
        .all()
    )
    course_ids = [c.id for c in courses]

    concepts = (
        db.query(Concept)
        .filter(Concept.course_id.in_(course_ids))
        .order_by(Concept.order_index.asc())
        .all()
        if course_ids
        else []
    )

    mastery_rows = (
        db.query(MasteryScore)
        .filter(MasteryScore.user_id == user.id)
        .all()
    )
    mastery_map = {m.concept_id: float(m.score) for m in mastery_rows}

    results = (
        db.query(AssessmentResult)
        .filter(AssessmentResult.user_id == user.id)
        .order_by(AssessmentResult.completed_at.desc())
        .limit(50)
        .all()
    )
    assessment_ids = list({r.assessment_id for r in results})
    assessments = (
        db.query(Assessment).filter(Assessment.id.in_(assessment_ids)).all()
        if assessment_ids
        else []
    )
    assessment_map = {a.id: a for a in assessments}

    course_title_map = {c.id: c.title for c in courses}

    dashboard_courses: list[DashboardCourseItem] = []
    for course in courses:
        course_concepts = [co for co in concepts if co.course_id == course.id]
        avg_mastery = (
            sum(mastery_map.get(co.id, 0.0) for co in course_concepts) / len(course_concepts)
            if course_concepts
            else 0.0
        )
        dashboard_courses.append(
            DashboardCourseItem(
                id=course.id,
                slug=course.slug,
                title=course.title,
                description=course.description,
                difficulty=course.difficulty,
                concept_count=len(course_concepts),
                mastery_percent=round(avg_mastery),
            )
        )

    overall_mastery = (
        sum(float(m.score) for m in mastery_rows) / len(mastery_rows)
        if mastery_rows
        else 0.0
    )
    mastered_concepts_count = sum(1 for m in mastery_rows if float(m.score) >= 80.0)
    streak_days = _compute_streak_days([r.completed_at for r in results])
    weekly_activity = _build_weekly_activity(results)

    recent_performance: list[RecentPerformanceItem] = []
    for r in results[:4]:
        assess = assessment_map.get(r.assessment_id)
        recent_performance.append(
            RecentPerformanceItem(
                id=r.id,
                assessment_title=assess.title if assess else "Assessment",
                assessment_type=assess.assessment_type if assess else "quiz",
                score=float(r.score),
                passed=bool(r.passed),
                completed_at=r.completed_at,
            )
        )

    recommended_lessons = sorted(
        [
            RecommendedLessonItem(
                concept_id=co.id,
                concept_title=co.title,
                course_title=course_title_map.get(co.course_id, "Course"),
                summary=co.summary,
                mastery_score=mastery_map.get(co.id, 0.0),
            )
            for co in concepts
        ],
        key=lambda item: item.mastery_score,
    )[:4]

    return DashboardResponse(
        user_email=user.email or "learner@learnova.ai",
        user_name=user.full_name,
        overall_mastery=round(overall_mastery, 1),
        streak_days=streak_days,
        completed_count=len(results),
        mastered_concepts_count=mastered_concepts_count,
        total_concepts_count=len(concepts),
        courses=dashboard_courses,
        weekly_activity=weekly_activity,
        recent_performance=recent_performance,
        recommended_lessons=recommended_lessons,
    )
