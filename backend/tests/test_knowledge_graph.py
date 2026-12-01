from datetime import datetime, timezone
import unittest
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

from fastapi.testclient import TestClient

from app.main import app
from app.services.auth import AuthenticatedUser, get_current_user
from app.services.db import get_db
from app.services.mastery import classify_mastery_status


class TestKnowledgeGraphApi(unittest.TestCase):
    def setUp(self) -> None:
        self.user_id = str(uuid4())
        app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
            id=self.user_id, email="student@learnova.ai"
        )
        app.dependency_overrides[get_db] = lambda: MagicMock()
        self.client = TestClient(app)

    def tearDown(self) -> None:
        app.dependency_overrides.clear()

    def test_classify_mastery_status_boundaries(self) -> None:
        now = datetime.now(timezone.utc)
        self.assertEqual(classify_mastery_status(None, now), "not_assessed")
        self.assertEqual(classify_mastery_status(85.0, None), "not_assessed")
        self.assertEqual(classify_mastery_status(0.0, now), "weak")
        self.assertEqual(classify_mastery_status(49.9, now), "weak")
        self.assertEqual(classify_mastery_status(50.0, now), "improving")
        self.assertEqual(classify_mastery_status(79.9, now), "improving")
        self.assertEqual(classify_mastery_status(80.0, now), "mastered")
        self.assertEqual(classify_mastery_status(100.0, now), "mastered")

    @patch("app.services.auth.get_settings")
    def test_knowledge_graph_requires_auth(self, mock_settings: MagicMock) -> None:
        mock_settings.return_value.auth_disabled = False
        app.dependency_overrides.clear()
        resp = self.client.get("/api/knowledge-graph")
        self.assertEqual(resp.status_code, 401)

    @patch("app.routers.knowledge_graph._fetch_graph_rows")
    def test_knowledge_graph_returns_nodes_edges_and_mistakes(
        self, mock_fetch: MagicMock
    ) -> None:
        now = datetime.now(timezone.utc)
        course_id = uuid4()
        c1, c2, c3, c4 = uuid4(), uuid4(), uuid4(), uuid4()
        e1, e2 = uuid4(), uuid4()
        a1, r1 = uuid4(), uuid4()

        concept_rows = [
            {
                "id": c1,
                "course_id": course_id,
                "course_title": "DSA",
                "slug": "arrays",
                "title": "Arrays",
                "summary": "Contiguous memory",
                "order_index": 1,
                "mastery_score": 90.0,
                "confidence": 0.85,
                "last_assessed_at": now,
            },
            {
                "id": c2,
                "course_id": course_id,
                "course_title": "DSA",
                "slug": "recursion",
                "title": "Recursion",
                "summary": "Call stack",
                "order_index": 2,
                "mastery_score": 65.0,
                "confidence": 0.6,
                "last_assessed_at": now,
            },
            {
                "id": c3,
                "course_id": course_id,
                "course_title": "DSA",
                "slug": "trees",
                "title": "Binary Trees",
                "summary": "Tree traversal",
                "order_index": 3,
                "mastery_score": 30.0,
                "confidence": 0.45,
                "last_assessed_at": now,
            },
            {
                "id": c4,
                "course_id": course_id,
                "course_title": "DSA",
                "slug": "graphs",
                "title": "Graphs",
                "summary": "BFS and DFS",
                "order_index": 4,
                "mastery_score": None,
                "confidence": None,
                "last_assessed_at": None,
            },
        ]
        edge_rows = [
            {
                "id": e1,
                "course_id": course_id,
                "prerequisite_concept_id": c1,
                "dependent_concept_id": c2,
                "weight": 1.0,
            },
            {
                "id": e2,
                "course_id": course_id,
                "prerequisite_concept_id": c2,
                "dependent_concept_id": c3,
                "weight": 1.0,
            },
        ]
        assessment_rows = [
            {
                "id": a1,
                "concept_id": c3,
                "title": "Trees Quiz",
                "assessment_type": "quiz",
                "passing_score": 70.0,
                "questions": [],
            }
        ]
        result_rows = [
            {
                "result_id": r1,
                "assessment_id": a1,
                "score": 30.0,
                "passed": False,
                "completed_at": now,
                "concept_id": c3,
                "assessment_title": "Trees Quiz",
                "questions": [
                    {"id": "q1", "prompt": "What is inorder traversal?"},
                    {"id": "q2", "prompt": "What is tree height?"},
                ],
                "answers": {
                    "submitted": {"q1": "Preorder", "q2": "Edges count"},
                    "question_results": [
                        {"question_id": "q1", "correct": False, "feedback": "Left-Root-Right."},
                        {"question_id": "q2", "correct": True, "feedback": "Correct."},
                    ],
                },
            }
        ]

        mock_fetch.return_value = (
            concept_rows,
            edge_rows,
            assessment_rows,
            result_rows,
        )

        resp = self.client.get("/api/knowledge-graph")
        self.assertEqual(resp.status_code, 200)
        body = resp.json()

        self.assertEqual(body["total_count"], 4)
        self.assertEqual(body["assessed_count"], 3)
        self.assertEqual(body["overall_mastery"], 61.7)
        self.assertEqual(
            body["status_counts"],
            {"mastered": 1, "improving": 1, "weak": 1, "not_assessed": 1},
        )
        self.assertEqual(len(body["edges"]), 2)

        trees_node = next(n for n in body["nodes"] if n["id"] == str(c3))
        self.assertEqual(trees_node["status"], "weak")
        self.assertEqual(len(trees_node["recommended_exercises"]), 1)
        self.assertEqual(len(trees_node["past_attempts"]), 1)
        self.assertEqual(len(trees_node["past_attempts"][0]["mistakes"]), 1)
        self.assertEqual(
            trees_node["past_attempts"][0]["mistakes"][0]["question_id"], "q1"
        )

    @patch("app.routers.knowledge_graph._fetch_graph_rows")
    def test_knowledge_graph_empty(self, mock_fetch: MagicMock) -> None:
        mock_fetch.return_value = ([], [], [], [])

        resp = self.client.get("/api/knowledge-graph")
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertEqual(body["overall_mastery"], 0.0)
        self.assertEqual(body["nodes"], [])
        self.assertEqual(body["edges"], [])

    @patch(
        "app.routers.knowledge_graph.generate_concept_recommendation",
        new_callable=AsyncMock,
    )
    @patch("app.routers.knowledge_graph._fetch_graph_rows")
    def test_recommendation_targets_weakest_concept(
        self, mock_fetch: MagicMock, mock_rec: AsyncMock
    ) -> None:
        now = datetime.now(timezone.utc)
        course_id = uuid4()
        c1, c2 = uuid4(), uuid4()
        mock_rec.return_value = "Revise Recursion base cases before practicing Binary Trees."

        concept_rows = [
            {
                "id": c1,
                "course_id": course_id,
                "course_title": "DSA",
                "slug": "recursion",
                "title": "Recursion",
                "summary": "Base cases",
                "order_index": 1,
                "mastery_score": 82.0,
                "confidence": 0.8,
                "last_assessed_at": now,
            },
            {
                "id": c2,
                "course_id": course_id,
                "course_title": "DSA",
                "slug": "binary-trees",
                "title": "Binary Trees",
                "summary": "Traversals",
                "order_index": 2,
                "mastery_score": 35.0,
                "confidence": 0.4,
                "last_assessed_at": now,
            },
        ]
        edge_rows = [
            {
                "id": uuid4(),
                "course_id": course_id,
                "prerequisite_concept_id": c1,
                "dependent_concept_id": c2,
                "weight": 1.0,
            }
        ]
        mock_fetch.return_value = (concept_rows, edge_rows, [], [])

        resp = self.client.get("/api/recommendation")
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertEqual(body["concept_id"], str(c2))
        self.assertEqual(body["concept_title"], "Binary Trees")
        self.assertEqual(body["status"], "weak")
        self.assertEqual(body["prerequisites"], ["Recursion"])
        self.assertIn("Recursion", body["recommendation"])
        mock_rec.assert_awaited_once()

    @patch("app.services.gemini._is_gemini_configured", return_value=False)
    @patch("app.routers.knowledge_graph._fetch_graph_rows")
    def test_recommendation_falls_back_when_gemini_unconfigured(
        self, mock_fetch: MagicMock, _mock_cfg: MagicMock
    ) -> None:
        now = datetime.now(timezone.utc)
        course_id = uuid4()
        c1, c2 = uuid4(), uuid4()

        concept_rows = [
            {
                "id": c1,
                "course_id": course_id,
                "course_title": "DSA",
                "slug": "recursion",
                "title": "Recursion",
                "summary": "Base cases",
                "order_index": 1,
                "mastery_score": 85.0,
                "confidence": 0.85,
                "last_assessed_at": now,
            },
            {
                "id": c2,
                "course_id": course_id,
                "course_title": "DSA",
                "slug": "binary-trees",
                "title": "Binary Trees",
                "summary": "Traversals",
                "order_index": 2,
                "mastery_score": 30.0,
                "confidence": 0.4,
                "last_assessed_at": now,
            },
        ]
        edge_rows = [
            {
                "id": uuid4(),
                "course_id": course_id,
                "prerequisite_concept_id": c1,
                "dependent_concept_id": c2,
                "weight": 1.0,
            }
        ]
        mock_fetch.return_value = (concept_rows, edge_rows, [], [])

        resp = self.client.get("/api/recommendation")
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertEqual(body["concept_id"], str(c2))
        self.assertEqual(body["status"], "weak")
        self.assertIn("Binary Trees", body["recommendation"])
        self.assertIn("Recursion", body["recommendation"])
