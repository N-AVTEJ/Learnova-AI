from unittest import IsolatedAsyncioTestCase
import unittest
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.models.orm import Base, Concept, Course
from app.services.auth import AuthenticatedUser, get_current_user
from app.services.db import get_db
from app.models.resources import ConceptResource
from app.services.youtube_resources import fetch_concept_resources


class TestYouTubeResourceService(IsolatedAsyncioTestCase):
    @patch("app.services.youtube_resources.get_settings")
    @patch("app.services.youtube_resources.httpx.AsyncClient")
    async def test_search_maps_videos_biases_channels_and_uses_cache(
        self, mock_client_class: MagicMock, mock_settings: MagicMock
    ) -> None:
        mock_settings.return_value.youtube_api_key = "server-test-key"
        response = MagicMock()
        response.status_code = 200
        response.json.return_value = {
            "items": [
                {
                    "id": {"videoId": "unbiased"},
                    "snippet": {
                        "title": "General tutorial",
                        "channelTitle": "Another Channel",
                        "thumbnails": {"medium": {"url": "https://img.example/general.jpg"}},
                    },
                },
                {
                    "id": {"videoId": "corey"},
                    "snippet": {
                        "title": "For loops explained",
                        "channelTitle": "Corey Schafer",
                        "thumbnails": {"high": {"url": "https://img.example/corey.jpg"}},
                    },
                },
            ]
        }
        client = MagicMock()
        client.__aenter__ = AsyncMock(return_value=client)
        client.__aexit__ = AsyncMock(return_value=None)
        client.get = AsyncMock(return_value=response)
        mock_client_class.return_value = client
        concept_id = str(uuid4())

        results = await fetch_concept_resources(
            concept_id,
            "Python Fundamentals",
            "python-fundamentals",
            "For Loops",
        )
        cached_results = await fetch_concept_resources(
            concept_id,
            "Python Fundamentals",
            "python-fundamentals",
            "For Loops",
        )

        self.assertEqual([resource.video_id for resource in results], ["corey", "unbiased"])
        self.assertEqual(results[0].title, "For loops explained")
        self.assertEqual(results[0].thumbnail_url, "https://img.example/corey.jpg")
        self.assertEqual(results[0].url, "https://www.youtube.com/watch?v=corey")
        self.assertEqual(cached_results, results)
        client.get.assert_awaited_once()
        params = client.get.await_args.kwargs["params"]
        self.assertEqual(params["q"], "Python Fundamentals For Loops tutorial")
        self.assertEqual(params["type"], "video")
        self.assertEqual(params["order"], "relevance")
        self.assertEqual(params["maxResults"], 4)
        self.assertEqual(params["safeSearch"], "strict")

    @patch("app.services.youtube_resources.get_settings")
    async def test_missing_key_returns_empty_without_request(self, mock_settings: MagicMock) -> None:
        mock_settings.return_value.youtube_api_key = ""
        result = await fetch_concept_resources(
            str(uuid4()), "Python Fundamentals", "python-fundamentals", "For Loops"
        )
        self.assertEqual(result, [])

    @patch("app.services.youtube_resources.get_settings")
    @patch("app.services.youtube_resources.httpx.AsyncClient")
    async def test_quota_error_returns_and_caches_empty_list(
        self, mock_client_class: MagicMock, mock_settings: MagicMock
    ) -> None:
        mock_settings.return_value.youtube_api_key = "server-test-key"
        response = MagicMock(status_code=403)
        client = MagicMock()
        client.__aenter__ = AsyncMock(return_value=client)
        client.__aexit__ = AsyncMock(return_value=None)
        client.get = AsyncMock(return_value=response)
        mock_client_class.return_value = client
        concept_id = str(uuid4())

        result = await fetch_concept_resources(
            concept_id, "Python Fundamentals", "python-fundamentals", "For Loops"
        )
        cached_result = await fetch_concept_resources(
            concept_id, "Python Fundamentals", "python-fundamentals", "For Loops"
        )

        self.assertEqual(result, [])
        self.assertEqual(cached_result, [])
        client.get.assert_awaited_once()


class TestResourcesEndpoint(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine(
            "sqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(bind=self.engine)
        self.session_factory = sessionmaker(bind=self.engine)
        self.course_id = str(uuid4())
        self.concept_id = str(uuid4())
        db = self.session_factory()
        db.add(
            Course(
                id=self.course_id,
                slug="python-fundamentals",
                title="Python Fundamentals",
                is_published=True,
            )
        )
        db.add(
            Concept(
                id=self.concept_id,
                course_id=self.course_id,
                slug="for-loops",
                title="For Loops",
            )
        )
        db.commit()
        db.close()

        def override_get_db():
            session = self.session_factory()
            try:
                yield session
            finally:
                session.close()

        app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
            id=str(uuid4()), email="learner@example.test"
        )
        app.dependency_overrides[get_db] = override_get_db
        self.client = TestClient(app)

    def tearDown(self) -> None:
        app.dependency_overrides.clear()
        self.engine.dispose()

    @patch("app.routers.resources.fetch_concept_resources", new_callable=AsyncMock)
    def test_endpoint_returns_resources_for_published_concept(
        self, mock_fetch: AsyncMock
    ) -> None:
        mock_fetch.return_value = [
            ConceptResource(
                video_id="abc123",
                title="Loop tutorial",
                thumbnail_url="https://img.example/loop.jpg",
                channel_title="Corey Schafer",
                url="https://www.youtube.com/watch?v=abc123",
            )
        ]

        response = self.client.get(f"/api/resources/{self.concept_id}")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()[0]["video_id"], "abc123")
        mock_fetch.assert_awaited_once_with(
            concept_id=self.concept_id,
            course_title="Python Fundamentals",
            course_slug="python-fundamentals",
            concept_title="For Loops",
        )

    @patch("app.routers.resources.fetch_concept_resources", new_callable=AsyncMock)
    def test_endpoint_returns_404_for_unknown_concept(self, mock_fetch: AsyncMock) -> None:
        response = self.client.get(f"/api/resources/{uuid4()}")
        self.assertEqual(response.status_code, 404)
        mock_fetch.assert_not_awaited()

    @patch("app.services.auth.get_settings")
    def test_endpoint_requires_authentication(self, mock_settings: MagicMock) -> None:
        mock_settings.return_value.auth_disabled = False
        app.dependency_overrides.pop(get_current_user, None)

        response = self.client.get(f"/api/resources/{self.concept_id}")

        self.assertEqual(response.status_code, 401)
