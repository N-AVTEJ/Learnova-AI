"""Idempotent seed script for all 6 courses, concepts, prerequisite edges, and diagnostic questions."""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.models.orm import Concept, ConceptDependency, Course, Question
from app.services.db import get_session_factory, init_db
from seed_data.courses_structure import COURSES, DEPENDENCIES
from seed_data.q_dsa import QUESTIONS_DSA
from seed_data.q_git_version_control import QUESTIONS_GIT_VERSION_CONTROL
from seed_data.q_oop_concepts import QUESTIONS_OOP_CONCEPTS
from seed_data.q_python_fundamentals import QUESTIONS_PYTHON_FUNDAMENTALS
from seed_data.q_sql_databases import QUESTIONS_SQL_DATABASES
from seed_data.q_web_dev import QUESTIONS_WEB_DEV

ALL_QUESTION_BANKS: dict[str, dict[str, list[dict]]] = {
    "python-fundamentals": QUESTIONS_PYTHON_FUNDAMENTALS,
    "dsa-foundations": QUESTIONS_DSA,
    "web-development": QUESTIONS_WEB_DEV,
    "sql-databases": QUESTIONS_SQL_DATABASES,
    "oop-concepts": QUESTIONS_OOP_CONCEPTS,
    "git-version-control": QUESTIONS_GIT_VERSION_CONTROL,
}


def seed_courses_and_questions(db: Session) -> dict[str, int]:
    """Populate/extend the 6 core courses, concepts, dependencies, and questions idempotently."""
    stats = {
        "courses_created": 0,
        "concepts_created": 0,
        "dependencies_created": 0,
        "questions_created": 0,
    }

    course_by_slug: dict[str, Course] = {
        c.slug: c for c in db.query(Course).all()
    }
    concept_by_key: dict[tuple[str, str], Concept] = {}

    for course_def in COURSES:
        slug = course_def["slug"]
        course = course_by_slug.get(slug)
        if course is None:
            course = Course(
                slug=slug,
                title=course_def["title"],
                description=course_def["description"],
                difficulty=course_def["difficulty"],
                is_published=True,
            )
            db.add(course)
            db.flush()
            course_by_slug[slug] = course
            stats["courses_created"] += 1
        else:
            course.title = course_def["title"]
            course.description = course_def["description"]
            course.difficulty = course_def["difficulty"]
            course.is_published = True

        existing_concepts = {
            co.slug: co
            for co in db.query(Concept).filter(Concept.course_id == course.id).all()
        }

        for c_slug, c_title, c_summary, c_order in course_def["concepts"]:
            concept = existing_concepts.get(c_slug)
            if concept is None:
                concept = Concept(
                    course_id=course.id,
                    slug=c_slug,
                    title=c_title,
                    summary=c_summary,
                    order_index=c_order,
                )
                db.add(concept)
                db.flush()
                existing_concepts[c_slug] = concept
                stats["concepts_created"] += 1
            else:
                concept.title = c_title
                concept.summary = c_summary
                concept.order_index = c_order
            concept_by_key[(slug, c_slug)] = concept

    existing_edges = {
        (e.course_id, e.prerequisite_concept_id, e.dependent_concept_id)
        for e in db.query(ConceptDependency).all()
    }
    for course_slug, pre_slug, dep_slug in DEPENDENCIES:
        course = course_by_slug[course_slug]
        pre = concept_by_key[(course_slug, pre_slug)]
        dep = concept_by_key[(course_slug, dep_slug)]
        edge_key = (course.id, pre.id, dep.id)
        if edge_key not in existing_edges:
            db.add(
                ConceptDependency(
                    course_id=course.id,
                    prerequisite_concept_id=pre.id,
                    dependent_concept_id=dep.id,
                    weight=1.0,
                )
            )
            existing_edges.add(edge_key)
            stats["dependencies_created"] += 1

    existing_questions = {
        (q.concept_id, q.question_text) for q in db.query(Question).all()
    }
    for course_slug, concept_questions in ALL_QUESTION_BANKS.items():
        for c_slug, q_list in concept_questions.items():
            concept = concept_by_key[(course_slug, c_slug)]
            for q in q_list:
                diff = int(q["difficulty"])
                if not 1 <= diff <= 5:
                    raise ValueError(f"Invalid difficulty {diff} in {course_slug}/{c_slug}")
                if q["correct_answer"] not in q["options"]:
                    raise ValueError(
                        f"Answer {q['correct_answer']!r} not in options for {course_slug}/{c_slug}: {q['question_text'][:40]}"
                    )
                q_key = (concept.id, q["question_text"])
                if q_key not in existing_questions:
                    db.add(
                        Question(
                            concept_id=concept.id,
                            difficulty=diff,
                            question_type=q["question_type"],
                            question_text=q["question_text"],
                            options=q["options"],
                            correct_answer=q["correct_answer"],
                            explanation=q.get("explanation"),
                        )
                    )
                    existing_questions.add(q_key)
                    stats["questions_created"] += 1

    db.commit()
    return stats


def main() -> None:
    init_db()
    session_factory = get_session_factory()
    db = session_factory()
    try:
        stats = seed_courses_and_questions(db)
        print("Seed completed:", stats)
    finally:
        db.close()


if __name__ == "__main__":
    main()
