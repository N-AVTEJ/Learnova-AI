import os
from pathlib import Path
import tempfile

from fastapi.testclient import TestClient
import pytest

from app.core.config import get_settings
from app.main import app
from app.models.orm import Concept, ConceptDependency, Course, Question
from app.services.db import get_session_factory, init_db, reset_engine
from seed_courses import seed_courses_and_questions


@pytest.fixture()
def seeded_sqlite_client():
    with tempfile.TemporaryDirectory() as tmpdir:
        db_path = Path(tmpdir) / "test_seeded_learnova.db"
        prev_db_url = os.environ.get("DATABASE_URL")
        prev_auth_disabled = os.environ.get("AUTH_DISABLED")

        os.environ["DATABASE_URL"] = f"sqlite:///{db_path.as_posix()}"
        os.environ["AUTH_DISABLED"] = "false"
        get_settings.cache_clear()
        reset_engine()

        init_db()
        session_factory = get_session_factory()
        db = session_factory()
        try:
            seed_courses_and_questions(db)
        finally:
            db.close()

        with TestClient(app) as client:
            yield client, session_factory

        reset_engine()
        if prev_db_url is not None:
            os.environ["DATABASE_URL"] = prev_db_url
        else:
            os.environ.pop("DATABASE_URL", None)
        if prev_auth_disabled is not None:
            os.environ["AUTH_DISABLED"] = prev_auth_disabled
        else:
            os.environ.pop("AUTH_DISABLED", None)
        get_settings.cache_clear()


def test_seed_courses_idempotent_and_complete(seeded_sqlite_client):
    _, session_factory = seeded_sqlite_client
    db = session_factory()
    try:
        # Running a second time creates 0 duplicates
        second_stats = seed_courses_and_questions(db)
        assert second_stats == {
            "courses_created": 0,
            "concepts_created": 0,
            "dependencies_created": 0,
            "questions_created": 0,
        }

        courses = db.query(Course).all()
        assert len(courses) == 6
        expected_slugs = {
            "python-fundamentals",
            "dsa-foundations",
            "web-development",
            "sql-databases",
            "oop-concepts",
            "git-version-control",
        }
        assert {c.slug for c in courses} == expected_slugs

        concepts = db.query(Concept).all()
        assert len(concepts) == 33

        deps = db.query(ConceptDependency).all()
        assert len(deps) == 31

        # Verify no orphan nodes: every concept participates in at least one edge
        connected_ids = {d.prerequisite_concept_id for d in deps} | {
            d.dependent_concept_id for d in deps
        }
        for co in concepts:
            assert co.id in connected_ids, f"Orphan concept: {co.slug}"

        # Verify every concept has 15-20 questions across all difficulties 1-5
        for co in concepts:
            qs = db.query(Question).filter(Question.concept_id == co.id).all()
            assert 15 <= len(qs) <= 20, f"{co.slug} has {len(qs)} questions"
            assert {q.difficulty for q in qs} == {1, 2, 3, 4, 5}
            for q in qs:
                assert q.correct_answer in q.options
                assert q.question_type in {"mcq", "code_output"}
    finally:
        db.close()


def test_dashboard_and_knowledge_graph_serve_all_6_courses(seeded_sqlite_client):
    client, _ = seeded_sqlite_client
    signup_resp = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Test Learner",
            "email": "learner6@learnova.ai",
            "password": "securepassword123",
        },
    )
    assert signup_resp.status_code == 201
    token = signup_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    dash_resp = client.get("/api/dashboard", headers=headers)
    assert dash_resp.status_code == 200
    dash = dash_resp.json()
    assert len(dash["courses"]) == 6
    assert dash["total_concepts_count"] == 33

    kg_resp = client.get("/api/knowledge-graph", headers=headers)
    assert kg_resp.status_code == 200
    kg = kg_resp.json()
    assert kg["total_count"] == 33
    assert len(kg["nodes"]) == 33
    assert len(kg["edges"]) == 31
