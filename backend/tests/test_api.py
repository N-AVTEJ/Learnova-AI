from datetime import datetime, timezone
import unittest
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

from fastapi.testclient import TestClient

from app.main import app
from app.services.auth import AuthenticatedUser, get_current_user


class TestApiEndpoints(unittest.TestCase):
    def setUp(self) -> None:
        self.user_id = str(uuid4())
        app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
            id=self.user_id, email="student@learnova.ai"
        )
        self.client = TestClient(app)

    def tearDown(self) -> None:
        app.dependency_overrides.clear()

    @patch("app.services.auth.get_settings")
    def test_chat_requires_auth_when_no_override(self, mock_settings: MagicMock) -> None:
        mock_settings.return_value.auth_disabled = False
        app.dependency_overrides.clear()
        resp = self.client.post(
            "/api/chat",
            json={"messages": [{"role": "user", "content": "Explain recursion"}]},
        )
        self.assertEqual(resp.status_code, 401)

    @patch("app.routers.chat.generate_chat_response", new_callable=AsyncMock)
    @patch("app.services.auth.get_settings")
    def test_chat_allows_guest_when_auth_disabled(
        self, mock_settings: MagicMock, mock_gen: AsyncMock
    ) -> None:
        mock_settings.return_value.auth_disabled = True
        mock_gen.return_value = "Guest mode reply."
        app.dependency_overrides.clear()
        resp = self.client.post(
            "/api/chat",
            json={"messages": [{"role": "user", "content": "Hi"}], "stream": False},
        )
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["reply"], "Guest mode reply.")

    @patch("app.routers.chat.generate_chat_response", new_callable=AsyncMock)
    def test_chat_returns_gemini_reply(self, mock_gen: AsyncMock) -> None:
        mock_gen.return_value = "Recursion is a function calling itself."
        resp = self.client.post(
            "/api/chat",
            json={"messages": [{"role": "user", "content": "Explain recursion"}], "stream": False},
        )
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["reply"], "Recursion is a function calling itself.")

    @patch("app.routers.chat.generate_practice_questions", new_callable=AsyncMock)
    def test_practice_questions_returns_structured_cards(self, mock_pq: AsyncMock) -> None:
        mock_pq.return_value = [
            {
                "id": "pq-1",
                "type": "mcq",
                "concept": "Graphs",
                "question": "What is a DAG?",
                "options": ["Directed Acyclic Graph", "Tree", "Heap", "Stack"],
                "answer": "Directed Acyclic Graph",
                "explanation": "A DAG has directed edges and no cycles.",
            }
        ]
        resp = self.client.post(
            "/api/chat/practice-questions",
            json={"topic": "Graphs", "difficulty": "beginner", "count": 1},
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(len(data["questions"]), 1)
        self.assertEqual(data["questions"][0]["concept"], "Graphs")

    def test_adaptive_assessment_stores_result_and_updates_mastery(self) -> None:
        from sqlalchemy import create_engine
        from sqlalchemy.orm import sessionmaker
        from sqlalchemy.pool import StaticPool
        from app.models.orm import Base, Course, Concept, Question, User
        from app.services.db import get_db

        engine = create_engine(
            "sqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(bind=engine)
        TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)

        course_id = uuid4()
        concept_id = uuid4()

        db = TestingSession()
        db.add(User(id=self.user_id, email="student@learnova.ai", hashed_password="x", role="learner"))
        db.add(Course(id=str(course_id), slug="trees", title="Trees", is_published=True))
        db.add(Concept(id=str(concept_id), course_id=str(course_id), slug="bt", title="Binary Trees"))
        for diff in range(1, 6):
            for idx in range(2):
                db.add(
                    Question(
                        concept_id=str(concept_id),
                        difficulty=diff,
                        question_type="mcq",
                        question_text=f"D{diff} Q{idx}",
                        options=["ans", "wrong"],
                        correct_answer="ans",
                        explanation=f"Explanation D{diff}",
                    )
                )
        db.commit()
        db.close()

        def override_get_db():
            s = TestingSession()
            try:
                yield s
            finally:
                s.close()

        app.dependency_overrides[get_db] = override_get_db

        start_resp = self.client.post(
            "/api/assessments/adaptive/start",
            json={"concept_ids": [str(concept_id)]},
        )
        self.assertEqual(start_resp.status_code, 201)
        start_body = start_resp.json()
        session_id = start_body["session"]["session_id"]
        current_q = start_body["question"]
        self.assertEqual(current_q["difficulty"], 3)

        # Answer 4 times correctly: 3 -> 4 -> 5 -> 5 (stops on 2 consecutive at 5)
        last_body = None
        for expected_diff in (3, 4, 5, 5):
            self.assertEqual(current_q["difficulty"], expected_diff)
            ans_resp = self.client.post(
                "/api/assessments/adaptive/answer",
                json={
                    "session_id": session_id,
                    "question_id": current_q["id"],
                    "answer": "ans",
                },
            )
            self.assertEqual(ans_resp.status_code, 200)
            last_body = ans_resp.json()
            current_q = last_body["next_question"]

        assert last_body is not None
        self.assertTrue(last_body["concept_completed"])
        self.assertEqual(last_body["concept_result"]["new_score"], 95.0)
        self.assertEqual(last_body["concept_result"]["new_status"], "mastered")
        self.assertIsNotNone(last_body["session_summary"])

    def test_delete_assessment_forbidden_for_non_owner_learner(self) -> None:
        from sqlalchemy import create_engine
        from sqlalchemy.orm import sessionmaker
        from sqlalchemy.pool import StaticPool
        from app.models.orm import Assessment, Base, Course, User
        from app.services.db import get_db

        engine = create_engine(
            "sqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(bind=engine)
        TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)

        assessment_id = uuid4()
        course_id = uuid4()
        other_user_id = uuid4()

        db = TestingSession()
        db.add(User(id=self.user_id, email="student@learnova.ai", hashed_password="x", role="learner"))
        db.add(User(id=str(other_user_id), email="other@learnova.ai", hashed_password="x", role="learner"))
        db.add(Course(id=str(course_id), slug="c1", title="C1", created_by=str(other_user_id), is_published=True))
        db.add(Assessment(id=str(assessment_id), course_id=str(course_id), title="Quiz", questions=[]))
        db.commit()
        db.close()

        def override_get_db():
            s = TestingSession()
            try:
                yield s
            finally:
                s.close()

        app.dependency_overrides[get_db] = override_get_db

        resp = self.client.delete(f"/api/assessments/{assessment_id}")
        self.assertEqual(resp.status_code, 403)

    @patch("app.services.gemini.get_settings")
    @patch("app.services.gemini.httpx.AsyncClient")
    def test_evaluate_assessment_handles_malformed_scores_and_fences(
        self, mock_client_cls: MagicMock, mock_settings: MagicMock
    ) -> None:
        import asyncio
        from app.services.gemini import evaluate_assessment_with_gemini

        mock_settings.return_value.gemini_api_key = "test-key"
        mock_settings.return_value.gemini_model = "gemini-2.5-flash"

        fenced_json = (
            "```json\n"
            '{"summary": "Solid effort.", "question_results": ['
            '{"question_id": "q1", "correct": true, "score": null, "feedback": "Good."},'
            '{"question_id": "q2", "correct": false, "score": 50, "feedback": "Partial credit."}'
            "]}\n```"
        )
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "candidates": [{"content": {"parts": [{"text": fenced_json}]}}]
        }
        mock_client = AsyncMock()
        mock_client.post.return_value = mock_resp
        mock_client_cls.return_value.__aenter__.return_value = mock_client

        result = asyncio.run(
            evaluate_assessment_with_gemini(
                assessment_title="Trees",
                questions=[{"id": "q1", "type": "mcq"}, {"id": "q2", "type": "code"}],
                answers={"q1": "A", "q2": "pass"},
            )
        )
        self.assertEqual(result["score"], 75.0)
        self.assertEqual(result["correct_count"], 1)
        self.assertEqual(result["total_count"], 2)
        self.assertEqual(result["question_results"][0]["score"], 1.0)
        self.assertEqual(result["question_results"][1]["score"], 0.5)

    @patch("app.services.gemini.get_settings")
    @patch("app.services.gemini.httpx.AsyncClient")
    def test_practice_questions_handles_wrapped_object_and_null_options(
        self, mock_client_cls: MagicMock, mock_settings: MagicMock
    ) -> None:
        import asyncio
        from app.services.gemini import generate_practice_questions

        mock_settings.return_value.gemini_api_key = "test-key"
        mock_settings.return_value.gemini_model = "gemini-2.5-flash"

        wrapped_json = (
            '{"questions": [{"id": 1, "type": "code", "concept": "DFS", '
            '"question": "Implement DFS", "options": null, "answer": "def dfs(): ...", '
            '"explanation": "Use recursion."}]}'
        )
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "candidates": [{"content": {"parts": [{"text": wrapped_json}]}}]
        }
        mock_client = AsyncMock()
        mock_client.post.return_value = mock_resp
        mock_client_cls.return_value.__aenter__.return_value = mock_client

        questions = asyncio.run(generate_practice_questions("DFS", "intermediate", 1))
        self.assertEqual(len(questions), 1)
        self.assertEqual(questions[0]["id"], "1")
        self.assertEqual(questions[0]["options"], [])

    @patch("app.services.gemini.get_settings")
    def test_chat_stream_returns_503_before_streaming_when_gemini_unconfigured(
        self, mock_settings: MagicMock
    ) -> None:
        mock_settings.return_value.gemini_api_key = "your-gemini-api-key"
        resp = self.client.post(
            "/api/chat",
            json={"messages": [{"role": "user", "content": "Hello"}], "stream": True},
        )
        self.assertEqual(resp.status_code, 503)
        self.assertIn("GEMINI_API_KEY", resp.json()["detail"])

    def test_list_courses_returns_published_courses_without_auth(self) -> None:
        from sqlalchemy import create_engine
        from sqlalchemy.orm import sessionmaker
        from sqlalchemy.pool import StaticPool
        from app.models.orm import Base, Course
        from app.services.db import get_db

        engine = create_engine(
            "sqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(bind=engine)
        TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)

        db = TestingSession()
        db.add(Course(id=str(uuid4()), slug="python-dsa", title="Python & Data Structures", is_published=True))
        db.add(Course(id=str(uuid4()), slug="draft-course", title="Draft Course", is_published=False))
        db.commit()
        db.close()

        def override_get_db():
            s = TestingSession()
            try:
                yield s
            finally:
                s.close()

        app.dependency_overrides.clear()
        app.dependency_overrides[get_db] = override_get_db

        resp = self.client.get("/api/courses")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["slug"], "python-dsa")
        self.assertEqual(data[0]["title"], "Python & Data Structures")


if __name__ == "__main__":
    unittest.main()
