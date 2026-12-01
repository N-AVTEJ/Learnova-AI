from dataclasses import dataclass
import re
from threading import Lock
from time import monotonic

from sqlalchemy.orm import Session

from app.models.orm import Concept, Course, MasteryScore
from app.services.mastery import classify_mastery_status

CATALOG_CACHE_TTL_SECONDS = 5 * 60
_catalog_cache: tuple[float, tuple["CatalogCourse", ...]] | None = None
_catalog_lock = Lock()


@dataclass(frozen=True)
class CatalogConcept:
    id: str
    title: str
    summary: str | None


@dataclass(frozen=True)
class CatalogCourse:
    id: str
    title: str
    concepts: tuple[CatalogConcept, ...]


def clear_catalog_cache() -> None:
    global _catalog_cache
    with _catalog_lock:
        _catalog_cache = None


def _load_catalog(db: Session) -> tuple[CatalogCourse, ...]:
    global _catalog_cache
    now = monotonic()
    with _catalog_lock:
        if _catalog_cache is not None and _catalog_cache[0] > now:
            return _catalog_cache[1]

    courses = (
        db.query(Course.id, Course.title)
        .filter(Course.is_published.is_(True))
        .order_by(Course.title)
        .all()
    )
    concept_rows = (
        db.query(Concept.id, Concept.course_id, Concept.title, Concept.summary)
        .join(Course, Course.id == Concept.course_id)
        .filter(Course.is_published.is_(True))
        .order_by(Course.title, Concept.order_index, Concept.title)
        .all()
    )

    concepts_by_course: dict[str, list[CatalogConcept]] = {}
    for concept_id, course_id, title, summary in concept_rows:
        concepts_by_course.setdefault(course_id, []).append(
            CatalogConcept(
                id=concept_id,
                title=title,
                summary=summary.strip()[:180] if summary and summary.strip() else None,
            )
        )

    catalog = tuple(
        CatalogCourse(
            id=course_id,
            title=title,
            concepts=tuple(concepts_by_course.get(course_id, [])),
        )
        for course_id, title in courses
    )
    with _catalog_lock:
        _catalog_cache = (monotonic() + CATALOG_CACHE_TTL_SECONDS, catalog)
    return catalog


def _normalize_name(value: str) -> str:
    return re.sub(r"[\W_]+", " ", value.casefold()).strip()


def build_tutor_context(
    db: Session,
    user_id: str,
    latest_user_message: str,
    topic: str | None = None,
) -> str:
    catalog = _load_catalog(db)
    catalog_lines = []
    for course in catalog:
        concept_lines = []
        for concept in course.concepts:
            suffix = f" — {concept.summary}" if concept.summary else ""
            concept_lines.append(f"{concept.title}{suffix}")
        catalog_lines.append(
            f"- {course.title}: {', '.join(concept_lines) if concept_lines else '(no concepts listed)'}"
        )

    context_lines = [
        "Current Learnova course catalog (database reference data):",
        *(catalog_lines or ["- No published courses are currently available."]),
        "Answer within this scope primarily. If asked about something outside it, still help and mention that it is outside the current course content.",
    ]

    message_text = _normalize_name(f"{latest_user_message} {topic or ''}")
    matched_concepts = [
        (course, concept)
        for course in catalog
        for concept in course.concepts
        if f" {_normalize_name(concept.title)} " in f" {message_text} "
    ]
    if matched_concepts:
        concept_ids = [concept.id for _, concept in matched_concepts]
        mastery_rows = (
            db.query(MasteryScore.concept_id, MasteryScore.score, MasteryScore.last_assessed_at)
            .filter(
                MasteryScore.user_id == user_id,
                MasteryScore.concept_id.in_(concept_ids),
            )
            .all()
        )
        mastery_by_concept = {row.concept_id: row for row in mastery_rows}
        context_lines.append("Relevant learner mastery; reference it naturally when useful:")
        for course, concept in matched_concepts:
            mastery = mastery_by_concept.get(concept.id)
            if mastery is None:
                context_lines.append(
                    f"- {concept.title} ({course.title}): not assessed yet."
                )
                continue
            status_label = classify_mastery_status(mastery.score, mastery.last_assessed_at)
            if status_label == "not_assessed":
                detail = "not assessed yet"
            else:
                detail = f"{round(mastery.score)}% mastery, {status_label}"
            context_lines.append(f"- {concept.title} ({course.title}): {detail}.")

    return "\n".join(context_lines)
