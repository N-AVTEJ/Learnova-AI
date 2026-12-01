from datetime import datetime, timedelta, timezone
import unittest

from app.services.mastery import calculate_mastery_update


class TestMasteryEngine(unittest.TestCase):
    def test_first_assessment_uses_raw_percentage(self) -> None:
        score, conf = calculate_mastery_update(
            previous_score=None,
            previous_confidence=None,
            last_assessed_at=None,
            correct_count=4,
            total_count=5,
        )
        self.assertEqual(score, 80.0)
        self.assertGreater(conf, 0.5)
        self.assertLessEqual(conf, 1.0)

    def test_zero_total_questions_returns_zero(self) -> None:
        score, _conf = calculate_mastery_update(
            previous_score=None,
            previous_confidence=None,
            last_assessed_at=None,
            correct_count=0,
            total_count=0,
        )
        self.assertEqual(score, 0.0)

    def test_recency_weighting_favors_recent_attempt_over_stale_prior(self) -> None:
        now = datetime(2026, 11, 27, 12, 0, tzinfo=timezone.utc)
        recent = now - timedelta(hours=1)
        stale = now - timedelta(days=45)

        score_recent_prior, _ = calculate_mastery_update(
            previous_score=40.0,
            previous_confidence=0.6,
            last_assessed_at=recent,
            correct_count=5,
            total_count=5,
            now=now,
        )
        score_stale_prior, _ = calculate_mastery_update(
            previous_score=40.0,
            previous_confidence=0.6,
            last_assessed_at=stale,
            correct_count=5,
            total_count=5,
            now=now,
        )

        self.assertGreater(score_stale_prior, score_recent_prior)
        self.assertGreater(score_recent_prior, 65.0)


if __name__ == "__main__":
    unittest.main()
