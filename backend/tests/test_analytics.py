from datetime import datetime, timezone
from pathlib import Path
import sys
import unittest
from unittest.mock import MagicMock, patch
from uuid import uuid4

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.main import app  # noqa: E402
from app.services.auth import AuthenticatedUser, get_current_user  # noqa: E402
from app.services.db import get_db  # noqa: E402


class TestAnalyticsApi(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.user_id = str(uuid4())
        app.dependency_overrides[get_db] = lambda: MagicMock()

    def tearDown(self):
        app.dependency_overrides.clear()

    @patch("app.services.auth.get_settings")
    def test_analytics_requires_auth(self, mock_settings):
        mock_settings.return_value.auth_disabled = False
        res = self.client.get("/api/analytics")
        self.assertEqual(res.status_code, 401)

    @patch("app.routers.analytics._fetch_analytics_rows")
    def test_analytics_empty_user(self, mock_fetch):
        app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
            id=self.user_id, email="learner@example.com"
        )
        mock_fetch.return_value = ([], [])

        res = self.client.get("/api/analytics")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["summary"]["total_attempts"], 0)
        self.assertEqual(body["summary"]["overall_mastery"], 0.0)
        self.assertEqual(body["summary"]["improvement_delta"], 0.0)
        self.assertEqual(body["learning_trends"], [])
        self.assertEqual(body["topic_scores"], [])

    @patch("app.routers.analytics._fetch_analytics_rows")
    def test_analytics_real_data_trends_and_deltas(self, mock_fetch):
        app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
            id=self.user_id, email="learner@example.com"
        )

        course_id = uuid4()
        c_trees = uuid4()
        c_graphs = uuid4()
        now = datetime(2026, 11, 29, 10, 0, tzinfo=timezone.utc)

        concept_rows = [
            {
                "concept_id": c_trees,
                "course_id": course_id,
                "course_title": "Data Structures",
                "concept_title": "Binary Trees",
                "order_index": 1,
                "mastery_score": 84.0,
                "last_assessed_at": now,
            },
            {
                "concept_id": c_graphs,
                "course_id": course_id,
                "course_title": "Data Structures",
                "concept_title": "Graph Traversal",
                "order_index": 2,
                "mastery_score": 45.0,
                "last_assessed_at": now,
            },
        ]

        result_rows = [
            {
                "result_id": uuid4(),
                "assessment_id": uuid4(),
                "score": 55.0,
                "passed": False,
                "completed_at": datetime(2026, 11, 25, 10, 0, tzinfo=timezone.utc),
                "assessment_title": "Trees Quiz 1",
                "concept_id": c_trees,
                "concept_title": "Binary Trees",
                "course_title": "Data Structures",
            },
            {
                "result_id": uuid4(),
                "assessment_id": uuid4(),
                "score": 90.0,
                "passed": True,
                "completed_at": datetime(2026, 11, 28, 10, 0, tzinfo=timezone.utc),
                "assessment_title": "Trees Quiz 2",
                "concept_id": c_trees,
                "concept_title": "Binary Trees",
                "course_title": "Data Structures",
            },
            {
                "result_id": uuid4(),
                "assessment_id": uuid4(),
                "score": 45.0,
                "passed": False,
                "completed_at": now,
                "assessment_title": "Graphs Quiz 1",
                "concept_id": c_graphs,
                "concept_title": "Graph Traversal",
                "course_title": "Data Structures",
            },
        ]

        mock_fetch.return_value = (concept_rows, result_rows)

        res = self.client.get("/api/analytics")
        self.assertEqual(res.status_code, 200)
        body = res.json()

        summary = body["summary"]
        self.assertEqual(summary["total_attempts"], 3)
        self.assertEqual(summary["average_score"], 63.3)
        self.assertEqual(summary["pass_rate"], 33.3)
        self.assertEqual(summary["overall_mastery"], 64.5)
        self.assertEqual(summary["improvement_delta"], 35.0)
        self.assertEqual(summary["mastered_count"], 1)
        self.assertEqual(summary["weak_count"], 1)
        self.assertEqual(summary["total_concepts"], 2)

        self.assertEqual(len(body["learning_trends"]), 3)
        self.assertEqual(body["learning_trends"][0]["score"], 55.0)
        self.assertEqual(body["learning_trends"][1]["score"], 90.0)

        trees_topic = body["topic_scores"][0]
        self.assertEqual(trees_topic["concept_title"], "Binary Trees")
        self.assertEqual(trees_topic["first_score"], 55.0)
        self.assertEqual(trees_topic["latest_score"], 90.0)
        self.assertEqual(trees_topic["delta"], 35.0)
        self.assertEqual(trees_topic["attempt_count"], 2)
        self.assertEqual(trees_topic["status"], "mastered")

        graphs_topic = body["topic_scores"][1]
        self.assertIsNone(graphs_topic["delta"])
        self.assertEqual(graphs_topic["attempt_count"], 1)
        self.assertEqual(graphs_topic["status"], "weak")


if __name__ == "__main__":
    unittest.main()
