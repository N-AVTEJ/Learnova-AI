import os
from pathlib import Path
import tempfile

from fastapi.testclient import TestClient
import pytest

from app.core.config import get_settings
from app.main import app
from app.models.orm import AssessmentResult, Concept, Course, MasteryScore, Question
from app.services.adaptive_engine import (
    compute_final_mastery_level,
    is_level_up,
    map_level_to_mastery_score,
    next_difficulty,
    should_stop_concept,
)
from app.services.db import get_session_factory, init_db, reset_engine
from seed_courses import seed_courses_and_questions


def test_next_difficulty_stepping_and_clamping():
    assert next_difficulty(3, True) == 4
    assert next_difficulty(4, True) == 5
    assert next_difficulty(5, True) == 5
    assert next_difficulty(3, False) == 2
    assert next_difficulty(2, False) == 1
    assert next_difficulty(1, False) == 1


def test_should_stop_concept_conditions():
    assert should_stop_concept([]) == (False, None)
    assert should_stop_concept([{"difficulty": 3}]) == (False, None)
    assert should_stop_concept([{"difficulty": 3}, {"difficulty": 4}]) == (False, None)
    assert should_stop_concept([{"difficulty": 3}, {"difficulty": 4}, {"difficulty": 5}, {"difficulty": 5}]) == (
        True,
        "consecutive_same_difficulty",
    )
    oscillating = [{"difficulty": 3 if i % 2 == 0 else 4} for i in range(8)]
    assert should_stop_concept(oscillating) == (True, "max_questions")


def test_compute_final_mastery_level_and_score_mapping():
    # Two consecutive correct at difficulty 5 -> level 5 -> 95.0
    hist_5 = [
        {"difficulty": 3, "correct": True},
        {"difficulty": 4, "correct": True},
        {"difficulty": 5, "correct": True},
        {"difficulty": 5, "correct": True},
    ]
    assert compute_final_mastery_level(hist_5) == 5
    assert map_level_to_mastery_score(5) == 95.0

    # Two consecutive at difficulty 4, then wrong at 5
    hist_4 = [
        {"difficulty": 3, "correct": True},
        {"difficulty": 4, "correct": True},
        {"difficulty": 4, "correct": True},
    ]
    assert compute_final_mastery_level(hist_4) == 4
    assert map_level_to_mastery_score(4) == 85.0

    # All wrong -> 0 -> 15.0
    hist_0 = [
        {"difficulty": 3, "correct": False},
        {"difficulty": 2, "correct": False},
        {"difficulty": 1, "correct": False},
        {"difficulty": 1, "correct": False},
    ]
    assert compute_final_mastery_level(hist_0) == 0
    assert map_level_to_mastery_score(0) == 15.0

    # Oscillating 3->2->3->2->3->2->3->2 (correct at 2, wrong at 3) -> level 2 (Weak)
    hist_osc = [
        {"difficulty": 3, "correct": False},
        {"difficulty": 2, "correct": True},
    ] * 4
    assert compute_final_mastery_level(hist_osc) == 2
    assert map_level_to_mastery_score(2) == 40.0


def test_is_level_up_boundaries():
    assert is_level_up("not_assessed", "improving") is True
    assert is_level_up("not_assessed", "mastered") is True
    assert is_level_up("weak", "improving") is True
    assert is_level_up("improving", "mastered") is True
    assert is_level_up("weak", "mastered") is True

    assert is_level_up("not_assessed", "weak") is False
    assert is_level_up("mastered", "mastered") is False
    assert is_level_up("mastered", "weak") is False


@pytest.fixture()
def adaptive_sqlite_client():
    with tempfile.TemporaryDirectory() as tmpdir:
        db_path = Path(tmpdir) / "test_adaptive_learnova.db"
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
            signup_resp = client.post(
                "/api/auth/signup",
                json={
                    "full_name": "Adaptive Tester",
                    "email": "adaptive@learnova.ai",
                    "password": "securepassword123",
                },
            )
            assert signup_resp.status_code == 201
            token = signup_resp.json()["access_token"]
            headers = {"Authorization": f"Bearer {token}"}
            yield client, session_factory, headers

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


def _pick_answer(session_factory, question_id: str, want_correct: bool) -> str:
    db = session_factory()
    try:
        q = db.query(Question).filter(Question.id == question_id).first()
        assert q is not None
        if want_correct:
            return q.correct_answer
        for opt in q.options:
            if opt.strip().lower() != q.correct_answer.strip().lower():
                return opt
        return "wrong_fallback_answer"
    finally:
        db.close()


def test_adaptive_flow_wrong_then_right_and_level_up_syncs_with_kg_and_analytics(
    adaptive_sqlite_client,
):
    client, session_factory, headers = adaptive_sqlite_client

    cat_resp = client.get("/api/assessments/adaptive/catalog", headers=headers)
    assert cat_resp.status_code == 200
    catalog = cat_resp.json()
    assert len(catalog) == 6
    first_course = catalog[0]
    concept_id = first_course["concepts"][0]["id"]

    # Session 1: Answer wrong -> right -> wrong -> wrong -> wrong (3 -> 2 -> 3 -> 2 -> 1 -> 1)
    start1 = client.post(
        "/api/assessments/adaptive/start",
        headers=headers,
        json={"concept_ids": [concept_id]},
    )
    assert start1.status_code == 201
    s1 = start1.json()
    sid1 = s1["session"]["session_id"]
    q = s1["question"]
    assert q["difficulty"] == 3

    pattern = [False, True, False, False, False, False]
    observed_diffs = [q["difficulty"]]
    last_resp = None
    for want_correct in pattern:
        ans = _pick_answer(session_factory, q["id"], want_correct)
        r = client.post(
            "/api/assessments/adaptive/answer",
            headers=headers,
            json={"session_id": sid1, "question_id": q["id"], "answer": ans},
        )
        assert r.status_code == 200
        last_resp = r.json()
        if last_resp["concept_completed"]:
            break
        q = last_resp["next_question"]
        observed_diffs.append(q["difficulty"])

    assert observed_diffs == [3, 2, 3, 2, 1, 1]
    assert last_resp is not None
    assert last_resp["concept_completed"] is True
    assert last_resp["concept_result"]["new_status"] == "weak"
    assert last_resp["level_up"] is None

    # Verify Learning Twin (knowledge-graph) & Analytics reflect Weak
    kg1 = client.get("/api/knowledge-graph", headers=headers).json()
    node1 = next(n for n in kg1["nodes"] if n["id"] == concept_id)
    assert node1["status"] == "weak"
    assert node1["mastery_score"] == 25.0

    # Session 2: Retake and answer 4 in a row right (3 -> 4 -> 5 -> 5) -> Weak -> Mastered!
    start2 = client.post(
        "/api/assessments/adaptive/start",
        headers=headers,
        json={"concept_ids": [concept_id]},
    )
    assert start2.status_code == 201
    s2 = start2.json()
    sid2 = s2["session"]["session_id"]
    q2 = s2["question"]
    assert q2["difficulty"] == 3

    for expected_diff in (3, 4, 5, 5):
        assert q2["difficulty"] == expected_diff
        ans = _pick_answer(session_factory, q2["id"], True)
        r = client.post(
            "/api/assessments/adaptive/answer",
            headers=headers,
            json={"session_id": sid2, "question_id": q2["id"], "answer": ans},
        )
        assert r.status_code == 200
        last_resp = r.json()
        q2 = last_resp["next_question"]

    assert last_resp["concept_completed"] is True
    assert last_resp["concept_result"]["new_status"] == "mastered"
    assert last_resp["concept_result"]["new_score"] == 95.0
    assert last_resp["session"]["xp_earned"] == 30 + 40 + 50 + 50
    assert last_resp["level_up"] is not None
    assert last_resp["level_up"]["from_status"] == "weak"
    assert last_resp["level_up"]["to_status"] == "mastered"

    # Verify Learning Twin & Analytics updated
    kg2 = client.get("/api/knowledge-graph", headers=headers).json()
    node2 = next(n for n in kg2["nodes"] if n["id"] == concept_id)
    assert node2["status"] == "mastered"
    assert node2["mastery_score"] == 95.0

    analytics = client.get("/api/analytics", headers=headers).json()
    assert analytics["summary"]["total_attempts"] == 2


def test_adaptive_flow_8_question_cap_and_no_repeated_questions(adaptive_sqlite_client):
    client, session_factory, headers = adaptive_sqlite_client

    cat_resp = client.get("/api/assessments/adaptive/catalog", headers=headers)
    concept_id = cat_resp.json()[0]["concepts"][1]["id"]

    start = client.post(
        "/api/assessments/adaptive/start",
        headers=headers,
        json={"concept_ids": [concept_id]},
    )
    assert start.status_code == 201
    sid = start.json()["session"]["session_id"]
    q = start.json()["question"]
    seen_qids = {q["id"]}

    # Oscillate: right (3->4), wrong (4->3), right (3->4), wrong (4->3)...
    last_resp = None
    for idx in range(8):
        want_correct = idx % 2 == 0
        ans = _pick_answer(session_factory, q["id"], want_correct)
        r = client.post(
            "/api/assessments/adaptive/answer",
            headers=headers,
            json={"session_id": sid, "question_id": q["id"], "answer": ans},
        )
        assert r.status_code == 200
        last_resp = r.json()
        if last_resp["concept_completed"]:
            break
        q = last_resp["next_question"]
        assert q["id"] not in seen_qids
        seen_qids.add(q["id"])

    assert len(seen_qids) == 8
    assert last_resp is not None
    assert last_resp["concept_completed"] is True
    assert last_resp["concept_result"]["stop_reason"] == "max_questions"
    assert last_resp["concept_result"]["questions_answered"] == 8
    assert last_resp["session_summary"]["accuracy"] == 50.0
