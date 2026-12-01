import os
from pathlib import Path
import tempfile
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient
import pytest

from app.core.config import get_settings
from app.main import app
from app.models.orm import AssessmentResult, MasteryScore
from app.services.db import get_session_factory, init_db, reset_engine
from app.services.seed import seed_initial_data


@pytest.fixture()
def sqlite_client():
    with tempfile.TemporaryDirectory() as tmpdir:
        db_path = Path(tmpdir) / "test_learnova.db"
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
            seed_initial_data(db)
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


def test_health_sqlite_connected(sqlite_client):
    client, _ = sqlite_client
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok", "database": "connected", "detail": None}


def test_protected_routes_require_jwt(sqlite_client):
    client, _ = sqlite_client
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/dashboard").status_code == 401
    assert client.get("/api/assessments").status_code == 401
    assert client.get("/api/knowledge-graph").status_code == 401
    assert client.get("/api/analytics").status_code == 401


def test_signup_login_and_me_flow(sqlite_client):
    client, _ = sqlite_client

    signup_resp = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Ada Lovelace",
            "email": "ada@learnova.ai",
            "password": "securepassword123",
        },
    )
    assert signup_resp.status_code == 201
    signup_data = signup_resp.json()
    assert signup_data["access_token"]
    assert signup_data["user"]["email"] == "ada@learnova.ai"
    assert signup_data["user"]["full_name"] == "Ada Lovelace"

    # Duplicate email returns 409
    dup_resp = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Ada Duplicate",
            "email": "ada@learnova.ai",
            "password": "securepassword123",
        },
    )
    assert dup_resp.status_code == 409

    # Wrong password returns 401
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "ada@learnova.ai", "password": "wrongpassword"},
    )
    assert bad_login.status_code == 401

    # Valid login returns JWT
    login_resp = client.post(
        "/api/auth/login",
        json={"email": "ada@learnova.ai", "password": "securepassword123"},
    )
    assert login_resp.status_code == 200
    token = login_resp.json()["access_token"]

    me_resp = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_resp.status_code == 200
    assert me_resp.json()["email"] == "ada@learnova.ai"


def test_dashboard_assessments_and_mastery_writes(sqlite_client):
    client, session_factory = sqlite_client

    signup_resp = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Grace Hopper",
            "email": "grace@learnova.ai",
            "password": "securepassword123",
        },
    )
    assert signup_resp.status_code == 201
    token = signup_resp.json()["access_token"]
    user_id = signup_resp.json()["user"]["id"]
    headers = {"Authorization": f"Bearer {token}"}

    # Dashboard returns seeded courses & concepts
    dash_resp = client.get("/api/dashboard", headers=headers)
    assert dash_resp.status_code == 200
    dash = dash_resp.json()
    assert len(dash["courses"]) >= 2
    assert dash["total_concepts_count"] >= 6
    assert len(dash["weekly_activity"]) == 7

    # Seed diagnostic questions for the first concept in the SQLite test DB
    db = session_factory()
    try:
        from app.models.orm import Concept, Question

        first_concept = db.query(Concept).order_by(Concept.order_index.asc()).first()
        assert first_concept is not None
        for diff in range(1, 6):
            for idx in range(2):
                db.add(
                    Question(
                        concept_id=first_concept.id,
                        difficulty=diff,
                        question_type="mcq",
                        question_text=f"Sample D{diff} Q{idx}",
                        options=["ans", "wrong"],
                        correct_answer="ans",
                        explanation=f"Explanation D{diff}",
                    )
                )
        db.commit()
    finally:
        db.close()

    # Adaptive diagnostic catalog returns seeded courses & concepts
    catalog_resp = client.get("/api/assessments/adaptive/catalog", headers=headers)
    assert catalog_resp.status_code == 200
    catalog = catalog_resp.json()
    assert len(catalog) >= 1
    target_concept_id = catalog[0]["concepts"][0]["id"]

    start_resp = client.post(
        "/api/assessments/adaptive/start",
        headers=headers,
        json={"concept_ids": [target_concept_id]},
    )
    assert start_resp.status_code == 201
    session_id = start_resp.json()["session"]["session_id"]
    current_q = start_resp.json()["question"]

    last_answer_body = None
    while current_q is not None:
        db = session_factory()
        try:
            from app.models.orm import Question

            q_row = db.query(Question).filter(Question.id == current_q["id"]).first()
            assert q_row is not None
            correct_ans = q_row.correct_answer
        finally:
            db.close()

        ans_resp = client.post(
            "/api/assessments/adaptive/answer",
            headers=headers,
            json={
                "session_id": session_id,
                "question_id": current_q["id"],
                "answer": correct_ans,
            },
        )
        assert ans_resp.status_code == 200
        last_answer_body = ans_resp.json()
        current_q = last_answer_body["next_question"]

    assert last_answer_body is not None
    assert last_answer_body["concept_completed"] is True
    assert last_answer_body["concept_result"]["new_score"] == 95.0

    # Verify rows persisted in SQLite
    db = session_factory()
    try:
        res_rows = db.query(AssessmentResult).filter(AssessmentResult.user_id == user_id).all()
        assert len(res_rows) == 1
        mastery_rows = db.query(MasteryScore).filter(MasteryScore.user_id == user_id).all()
        assert len(mastery_rows) == 1
        assert mastery_rows[0].score == 95.0
    finally:
        db.close()

    # Verify analytics & knowledge-graph reflect the submission
    kg_resp = client.get("/api/knowledge-graph", headers=headers)
    assert kg_resp.status_code == 200
    assert kg_resp.json()["assessed_count"] == 1
    assert kg_resp.json()["overall_mastery"] == 95.0

    analytics_resp = client.get("/api/analytics", headers=headers)
    assert analytics_resp.status_code == 200
    assert analytics_resp.json()["summary"]["total_attempts"] == 1
    assert analytics_resp.json()["summary"]["pass_rate"] == 100.0


def test_placeholder_gemini_key_behavior(sqlite_client):
    client, session_factory = sqlite_client

    signup_resp = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Alan Turing",
            "email": "alan@learnova.ai",
            "password": "securepassword123",
        },
    )
    assert signup_resp.status_code == 201
    token = signup_resp.json()["access_token"]
    user_id = signup_resp.json()["user"]["id"]
    headers = {"Authorization": f"Bearer {token}"}

    prev_key = os.environ.get("GEMINI_API_KEY")
    os.environ["GEMINI_API_KEY"] = "your-gemini-api-key"
    get_settings.cache_clear()
    try:
        chat_resp = client.post(
            "/api/chat",
            headers=headers,
            json={"messages": [{"role": "user", "content": "Hi"}], "stream": False},
        )
        assert chat_resp.status_code == 503

        # Seed diagnostic questions for the first concept
        db = session_factory()
        try:
            from app.models.orm import Concept, Question

            first_concept = db.query(Concept).order_by(Concept.order_index.asc()).first()
            assert first_concept is not None
            for diff in range(1, 6):
                for idx in range(2):
                    db.add(
                        Question(
                            concept_id=first_concept.id,
                            difficulty=diff,
                            question_type="mcq",
                            question_text=f"Offline D{diff} Q{idx}",
                            options=["ans", "wrong"],
                            correct_answer="ans",
                            explanation=f"Offline explanation D{diff}",
                        )
                    )
            db.commit()
        finally:
            db.close()

        # Adaptive diagnostic is rule-based and works without Gemini API key
        catalog = client.get("/api/assessments/adaptive/catalog", headers=headers).json()
        concept_id = catalog[0]["concepts"][0]["id"]
        start_resp = client.post(
            "/api/assessments/adaptive/start",
            headers=headers,
            json={"concept_ids": [concept_id]},
        )
        assert start_resp.status_code == 201
        session_id = start_resp.json()["session"]["session_id"]
        current_q = start_resp.json()["question"]
        while current_q is not None:
            db = session_factory()
            try:
                from app.models.orm import Question

                q_row = db.query(Question).filter(Question.id == current_q["id"]).first()
                assert q_row is not None
                correct_ans = q_row.correct_answer
            finally:
                db.close()
            ans_resp = client.post(
                "/api/assessments/adaptive/answer",
                headers=headers,
                json={
                    "session_id": session_id,
                    "question_id": current_q["id"],
                    "answer": correct_ans,
                },
            )
            assert ans_resp.status_code == 200
            current_q = ans_resp.json()["next_question"]

        db = session_factory()
        try:
            assert db.query(AssessmentResult).filter(AssessmentResult.user_id == user_id).count() == 1
            assert db.query(MasteryScore).filter(MasteryScore.user_id == user_id).count() == 1
        finally:
            db.close()

        # Verify /api/knowledge-graph and /api/recommendation work with placeholder GEMINI_API_KEY
        kg_resp = client.get("/api/knowledge-graph", headers=headers)
        assert kg_resp.status_code == 200
        assert kg_resp.json()["assessed_count"] == 1

        rec_resp = client.get("/api/recommendation", headers=headers)
        assert rec_resp.status_code == 200
        rec_data = rec_resp.json()
        assert rec_data["concept_title"]
        assert rec_data["recommendation"]
    finally:
        if prev_key is not None:
            os.environ["GEMINI_API_KEY"] = prev_key
        else:
            os.environ.pop("GEMINI_API_KEY", None)
        get_settings.cache_clear()
