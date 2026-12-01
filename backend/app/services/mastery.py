from datetime import datetime, timezone
import math


def calculate_mastery_update(
    previous_score: float | None,
    previous_confidence: float | None,
    last_assessed_at: datetime | None,
    correct_count: int,
    total_count: int,
    now: datetime | None = None,
) -> tuple[float, float]:
    """
    Simple rule-based mastery scoring engine weighted by recency.

    - Computes current attempt percentage: (correct_count / total_count) * 100
    - Blends with previous_score using exponential recency decay (14-day half-life),
      giving recent attempts at least 50% weight.
    - Updates confidence in [0.0, 1.0].
    """
    if total_count <= 0:
        attempt_score = 0.0
    else:
        clamped_correct = max(0, min(correct_count, total_count))
        attempt_score = (clamped_correct / total_count) * 100.0

    current_time = now or datetime.now(timezone.utc)
    if current_time.tzinfo is None:
        current_time = current_time.replace(tzinfo=timezone.utc)

    if previous_score is None or last_assessed_at is None:
        new_score = round(attempt_score, 2)
        new_confidence = round(min(1.0, 0.35 + 0.1 * min(max(total_count, 1), 5)), 2)
        return new_score, new_confidence

    assessed_at = last_assessed_at
    if assessed_at.tzinfo is None:
        assessed_at = assessed_at.replace(tzinfo=timezone.utc)

    days_elapsed = max(0.0, (current_time - assessed_at).total_seconds() / 86400.0)
    prior_weight = 0.5 * math.exp(-days_elapsed / 14.0)

    blended_score = prior_weight * float(previous_score) + (1.0 - prior_weight) * attempt_score
    new_score = round(max(0.0, min(100.0, blended_score)), 2)

    prior_conf = float(previous_confidence or 0.0)
    decayed_conf = prior_conf * math.exp(-days_elapsed / 30.0)
    new_confidence = round(min(1.0, max(0.1, decayed_conf + 0.2)), 2)

    return new_score, new_confidence


def classify_mastery_status(
    score: float | None,
    last_assessed_at: datetime | None = None,
) -> str:
    """
    Map a concept's mastery score to one of 4 graph states:
    - not_assessed: no mastery score recorded or never assessed
    - mastered: score >= 80
    - improving: 50 <= score < 80
    - weak: score < 50
    """
    if score is None or last_assessed_at is None:
        return "not_assessed"
    value = float(score)
    if value >= 80.0:
        return "mastered"
    if value >= 50.0:
        return "improving"
    return "weak"
