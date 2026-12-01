import asyncio
from datetime import datetime, timezone
import unittest
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.models.orm import Base, Concept, Course, MasteryScore, User
from app.services.auth import AuthenticatedUser, get_current_user
from app.services.db import get_db
from app.services.tutor_context import build_tutor_context, clear_catalog_cache


class TestTutorContext(unittest.TestCase):
    def setUp(self) -> None:
        clear_catalog_cache()
        self.engine = create_engine(
            "sqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(bind=self.engine)
        self.session_factory = sessionmaker(bind=self.engine)
        self.db = self.session_factory()
        self.user_id = str(uuid4())
        self.python_course_id = str(uuid4())
        self.sql_course_id = str(uuid4())
        self.loops_id = str(uuid4())
        self.joins_id = str(uuid4())
        self.db.add(
            User(
                id=self.user_id,
                email="tutor-context@example.test",
                hashed_password="unused",
            )
        )
        self.db.add_all(
            [
                Course(
                    id=self.python_course_id,
                    slug="python-fundamentals",
                    title="Python Fundamentals",
                    is_published=True,
                ),
                Course(
                    id=self.sql_course_id,
                    slug="sql-databases",
                    title="SQL & Databases",
                    is_published=True,
                ),
                Concept(
                    id=self.loops_id,
                    course_id=self.python_course_id,
                    slug="for-loops",
                    title="For Loops",
                    summary="Repeat a block for each item in a sequence.",
                ),
                Concept(
                    id=self.joins_id,
                    course_id=self.sql_course_id,
                    slug="joins",
                    title="JOINs",
                    summary="Combine related rows from multiple tables.",
                ),
                MasteryScore(
                    user_id=self.user_id,
                    concept_id=self.loops_id,
                    score=35,
                    confidence=0.6,
                    last_assessed_at=datetime.now(timezone.utc),
                ),
            ]
        )
        self.db.commit()

    def tearDown(self) -> None:
        app.dependency_overrides.clear()
        self.db.close()
        self.engine.dispose()
        clear_catalog_cache()

    def test_context_lists_live_catalog_and_matching_user_mastery(self) -> None:
        context = build_tutor_context(
            self.db,
            self.user_id,
            "I am struggling with for loops",
        )

        self.assertIn("Python Fundamentals: For Loops — Repeat a block", context)
        self.assertIn("SQL & Databases: JOINs — Combine related rows", context)
        self.assertIn("For Loops (Python Fundamentals): 35% mastery, weak.", context)
        self.assertNotIn("question bank", context.casefold())

    def test_matching_unassessed_concept_is_identified(self) -> None:
        context = build_tutor_context(
            self.db,
            self.user_id,
            "Explain JOINs to me",
        )
        self.assertIn("JOINs (SQL & Databases): not assessed yet.", context)

    def test_catalog_cache_refreshes_after_its_short_ttl(self) -> None:
        with patch("app.services.tutor_context.monotonic") as clock:
            clock.return_value = 100
            before = build_tutor_context(self.db, self.user_id, "")
            new_course_id = str(uuid4())
            self.db.add(
                Course(
                    id=new_course_id,
                    slug="new-course",
                    title="New Course",
                    is_published=True,
                )
            )
            self.db.commit()

            clock.return_value = 200
            cached = build_tutor_context(self.db, self.user_id, "")
            self.assertNotIn("New Course", cached)

            clock.return_value = 500
            refreshed = build_tutor_context(self.db, self.user_id, "")

        self.assertNotIn("New Course", before)
        self.assertIn("New Course", refreshed)

    @patch("app.routers.chat.build_tutor_context", return_value="dynamic catalog and mastery")
    @patch("app.routers.chat.generate_chat_response", new_callable=AsyncMock)
    def test_chat_route_passes_database_context_to_gemini(
        self, mock_generate: AsyncMock, mock_build_context: MagicMock
    ) -> None:
        from fastapi.testclient import TestClient

        mock_generate.return_value = "Tutor reply"

        def override_get_db():
            session = self.session_factory()
            try:
                yield session
            finally:
                session.close()

        app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
            id=self.user_id,
            email="tutor-context@example.test",
        )
        app.dependency_overrides[get_db] = override_get_db

        response = TestClient(app).post(
            "/api/chat",
            json={
                "messages": [
                    {"role": "user", "content": "Help me with For Loops"}
                ],
                "topic": "For Loops",
                "stream": False,
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["reply"], "Tutor reply")
        mock_build_context.assert_called_once()
        mock_generate.assert_awaited_once_with(
            [{"role": "user", "content": "Help me with For Loops"}],
            topic="For Loops",
            system_context="dynamic catalog and mastery",
        )


class TestGeminiTutorContext(unittest.TestCase):
    @patch("app.services.gemini._require_gemini_key", return_value=("test-key", "test-model"))
    @patch("app.services.gemini.httpx.AsyncClient")
    def test_non_streaming_request_sends_dynamic_context(
        self, mock_client_class: MagicMock, mock_key: MagicMock
    ) -> None:
        from app.services.gemini import generate_chat_response

        response = MagicMock(status_code=200)
        response.json.return_value = {
            "candidates": [{"content": {"parts": [{"text": "Let us review loops."}]}}]
        }
        client = AsyncMock()
        client.post.return_value = response
        mock_client_class.return_value.__aenter__.return_value = client

        reply = asyncio.run(
            generate_chat_response(
                [{"role": "user", "content": "Help me with loops"}],
                system_context="For Loops: 35% mastery, weak.",
            )
        )

        body = client.post.await_args.kwargs["json"]
        instruction = body["systemInstruction"]["parts"][0]["text"]
        self.assertEqual(reply, "Let us review loops.")
        self.assertIn("For Loops: 35% mastery, weak.", instruction)
        mock_key.assert_called_once()

    @patch("app.services.gemini._require_gemini_key", return_value=("test-key", "test-model"))
    @patch("app.services.gemini.httpx.AsyncClient")
    def test_streaming_request_sends_dynamic_context(
        self, mock_client_class: MagicMock, mock_key: MagicMock
    ) -> None:
        from app.services.gemini import stream_chat_response

        async def response_lines():
            yield 'data: {"candidates":[{"content":{"parts":[{"text":"Hello"}]}}]}'

        response = MagicMock(status_code=200)
        response.aiter_lines = response_lines
        stream_context = MagicMock()
        stream_context.__aenter__ = AsyncMock(return_value=response)
        stream_context.__aexit__ = AsyncMock(return_value=None)
        client = MagicMock()
        client.stream.return_value = stream_context
        mock_client_class.return_value.__aenter__.return_value = client

        async def consume() -> list[str]:
            return [
                chunk
                async for chunk in stream_chat_response(
                    [{"role": "user", "content": "Help me with loops"}],
                    system_context="For Loops: 35% mastery, weak.",
                )
            ]

        chunks = asyncio.run(consume())

        body = client.stream.call_args.kwargs["json"]
        instruction = body["systemInstruction"]["parts"][0]["text"]
        self.assertTrue(any("Hello" in chunk for chunk in chunks))
        self.assertIn("For Loops: 35% mastery, weak.", instruction)
        mock_key.assert_called_once()
