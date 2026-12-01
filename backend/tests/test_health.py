import unittest
from unittest.mock import patch
from fastapi import Response

from app.routers.health import health_check


class TestHealthEndpoint(unittest.TestCase):
    @patch("app.routers.health.check_database_connection", return_value=(True, None))
    def test_health_returns_200_when_db_connected(self, _mock_db) -> None:
        response = Response()
        result = health_check(response)
        self.assertEqual(result.status, "ok")
        self.assertEqual(result.database, "connected")
        self.assertEqual(response.status_code, 200)

    @patch(
        "app.routers.health.check_database_connection",
        return_value=(False, "DATABASE_URL is not configured"),
    )
    def test_health_returns_503_when_db_disconnected(self, _mock_db) -> None:
        response = Response()
        result = health_check(response)
        self.assertEqual(response.status_code, 503)
        self.assertEqual(result.status, "degraded")
        self.assertEqual(result.database, "disconnected")


if __name__ == "__main__":
    unittest.main()
