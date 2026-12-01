from collections.abc import AsyncIterator
import json
from typing import Any

from fastapi import HTTPException, status
import httpx

from app.core.config import get_settings

GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"

TUTOR_SYSTEM_INSTRUCTION = (
    "You are Learnova AI, a concise, accurate, and encouraging technical tutor. "
    "Explain concepts clearly, use structured examples, and wrap code snippets in "
    "fenced markdown code blocks with the language identifier (e.g. ```python)."
)


def _is_gemini_configured() -> bool:
    settings = get_settings()
    key = (settings.gemini_api_key or "").strip()
    return bool(key) and key != "your-gemini-api-key"


def _require_gemini_key() -> tuple[str, str]:
    settings = get_settings()
    if not _is_gemini_configured():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="GEMINI_API_KEY is not configured on the backend",
        )
    return settings.gemini_api_key.strip(), settings.gemini_model


def _to_gemini_contents(messages: list[dict[str, str]]) -> list[dict[str, Any]]:
    contents: list[dict[str, Any]] = []
    for msg in messages:
        role = "model" if msg.get("role") == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": msg.get("content", "")}]})
    return contents


def _extract_text(payload: dict[str, Any]) -> str:
    candidates = payload.get("candidates") or []
    if not candidates:
        return ""
    parts = (candidates[0].get("content") or {}).get("parts") or []
    return "".join(part.get("text", "") for part in parts if isinstance(part, dict))


def _parse_gemini_json(raw_text: str) -> Any:
    text = raw_text.strip()
    if text.startswith("```"):
        lines = text.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        text = "\n".join(lines).strip()
    return json.loads(text)


async def generate_chat_response(
    messages: list[dict[str, str]],
    topic: str | None = None,
    system_context: str | None = None,
) -> str:
    api_key, model = _require_gemini_key()
    system_text = TUTOR_SYSTEM_INSTRUCTION
    if topic:
        system_text = f"{system_text} Current focus topic: {topic}."
    if system_context:
        system_text = f"{system_text}\n\n{system_context}"

    url = f"{GEMINI_API_BASE}/{model}:generateContent"
    body = {
        "systemInstruction": {"parts": [{"text": system_text}]},
        "contents": _to_gemini_contents(messages),
    }

    async with httpx.AsyncClient(timeout=45.0) as client:
        resp = await client.post(url, headers={"x-goog-api-key": api_key}, json=body)

    if resp.status_code >= 400:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Gemini API error ({resp.status_code}): {resp.text}",
        )

    text = _extract_text(resp.json())
    if not text:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Gemini API returned an empty response",
        )
    return text


async def stream_chat_response(
    messages: list[dict[str, str]],
    topic: str | None = None,
    system_context: str | None = None,
) -> AsyncIterator[str]:
    api_key, model = _require_gemini_key()
    system_text = TUTOR_SYSTEM_INSTRUCTION
    if topic:
        system_text = f"{system_text} Current focus topic: {topic}."
    if system_context:
        system_text = f"{system_text}\n\n{system_context}"

    url = f"{GEMINI_API_BASE}/{model}:streamGenerateContent?alt=sse"
    body = {
        "systemInstruction": {"parts": [{"text": system_text}]},
        "contents": _to_gemini_contents(messages),
    }

    async with httpx.AsyncClient(timeout=60.0) as client:
        async with client.stream(
            "POST", url, headers={"x-goog-api-key": api_key}, json=body
        ) as resp:
            if resp.status_code >= 400:
                detail = (await resp.aread()).decode("utf-8", errors="replace")
                yield f"data: {json.dumps({'error': f'Gemini API error ({resp.status_code}): {detail}'})}\n\n"
                return

            async for line in resp.aiter_lines():
                if not line.startswith("data: "):
                    continue
                raw = line[6:].strip()
                if not raw or raw == "[DONE]":
                    continue
                try:
                    chunk = json.loads(raw)
                    text = _extract_text(chunk)
                    if text:
                        yield f"data: {json.dumps({'text': text})}\n\n"
                except json.JSONDecodeError:
                    continue

    yield "data: [DONE]\n\n"


async def generate_practice_questions(
    topic: str,
    difficulty: str = "intermediate",
    count: int = 3,
) -> list[dict[str, Any]]:
    api_key, model = _require_gemini_key()
    url = f"{GEMINI_API_BASE}/{model}:generateContent"

    prompt = (
        f"Generate {count} practice questions about '{topic}' at {difficulty} difficulty. "
        "Return ONLY a JSON array where each item has keys: "
        '"id" (string), "type" ("mcq" or "code"), "concept" (short concept tag), '
        '"question" (string), "options" (array of 4 strings if mcq, empty array if code), '
        '"answer" (string), and "explanation" (concise string).'
    )

    body = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {"responseMimeType": "application/json"},
    }

    async with httpx.AsyncClient(timeout=45.0) as client:
        resp = await client.post(url, headers={"x-goog-api-key": api_key}, json=body)

    if resp.status_code >= 400:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Gemini API error ({resp.status_code}): {resp.text}",
        )

    raw_text = _extract_text(resp.json()).strip()
    try:
        parsed = _parse_gemini_json(raw_text)
    except json.JSONDecodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Gemini returned invalid JSON for practice questions: {exc}",
        ) from exc

    if isinstance(parsed, dict) and isinstance(parsed.get("questions"), list):
        parsed = parsed["questions"]

    if not isinstance(parsed, list):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Expected a JSON array of practice questions from Gemini",
        )

    normalized: list[dict[str, Any]] = []
    for idx, item in enumerate(parsed):
        if not isinstance(item, dict):
            continue
        q_type = str(item.get("type") or "mcq").lower()
        if q_type not in ("mcq", "code"):
            q_type = "mcq"
        raw_options = item.get("options")
        options = [str(o) for o in raw_options] if isinstance(raw_options, list) else []
        normalized.append(
            {
                "id": str(item.get("id") or f"pq-{idx + 1}"),
                "type": q_type,
                "concept": str(item.get("concept") or topic),
                "question": str(item.get("question") or item.get("prompt") or ""),
                "options": options,
                "answer": str(item.get("answer") or item.get("correct_answer") or ""),
                "explanation": str(item.get("explanation") or ""),
            }
        )
    return normalized


def _rule_based_evaluate_assessment(
    questions: list[dict[str, Any]],
    answers: dict[str, Any],
) -> dict[str, Any]:
    normalized_results: list[dict[str, Any]] = []
    for idx, q in enumerate(questions):
        qid = str(q.get("id") or f"q{idx + 1}")
        q_type = str(q.get("type") or "mcq").lower()
        student_ans = str(answers.get(qid) or "").strip()

        if q_type == "mcq":
            expected = str(q.get("correct_answer") or q.get("answer") or "").strip()
            is_correct = bool(expected) and student_ans.lower() == expected.lower()
            q_score = 1.0 if is_correct else 0.0
            feedback = (
                str(q.get("explanation") or "Correct!")
                if is_correct
                else f"Expected '{expected}'. {q.get('explanation') or ''}".strip()
            )
        else:
            starter = str(q.get("starter_code") or "").strip()
            has_solution = bool(student_ans) and student_ans != starter and "pass" not in student_ans.splitlines()[-1:]
            is_correct = has_solution and len(student_ans) >= 20
            q_score = 1.0 if is_correct else 0.0
            feedback = (
                "Code submission recorded (rule-based check; configure GEMINI_API_KEY for AI grading)."
                if is_correct
                else "Incomplete code submission (configure GEMINI_API_KEY for AI grading)."
            )

        normalized_results.append(
            {
                "question_id": qid,
                "correct": is_correct,
                "score": q_score,
                "feedback": feedback,
            }
        )

    total_count = len(questions)
    correct_count = sum(1 for r in normalized_results if r["correct"])
    score = round((sum(r["score"] for r in normalized_results) / total_count) * 100.0, 2) if total_count > 0 else 0.0
    return {
        "score": score,
        "correct_count": correct_count,
        "total_count": total_count,
        "summary": "Evaluated with rule-based fallback (GEMINI_API_KEY not configured).",
        "question_results": normalized_results,
    }


async def evaluate_assessment_with_gemini(
    assessment_title: str,
    questions: list[dict[str, Any]],
    answers: dict[str, Any],
) -> dict[str, Any]:
    """
    Evaluate an assessment submission using Gemini (with rule-based fallback if key is not configured).
    Returns:
      {
        "score": float (0-100),
        "correct_count": int,
        "total_count": int,
        "summary": str,
        "question_results": [
          {"question_id": str, "correct": bool, "feedback": str, "score": float}
        ]
      }
    """
    if not _is_gemini_configured():
        return _rule_based_evaluate_assessment(questions, answers)

    api_key, model = _require_gemini_key()
    url = f"{GEMINI_API_BASE}/{model}:generateContent"

    evaluation_payload = []
    for idx, q in enumerate(questions):
        qid = str(q.get("id") or f"q{idx + 1}")
        evaluation_payload.append(
            {
                "question_id": qid,
                "type": q.get("type", "mcq"),
                "prompt": q.get("prompt") or q.get("question") or "",
                "options": q.get("options", []),
                "expected_answer": q.get("correct_answer") or q.get("answer") or "",
                "rubric": q.get("rubric") or "",
                "student_answer": answers.get(qid, ""),
            }
        )

    prompt = (
        f"You are grading the assessment '{assessment_title}'. "
        "Evaluate every question in the JSON list below. "
        "For 'mcq', compare student_answer against expected_answer (exact or option match). "
        "For 'code', evaluate correctness, logic, and edge cases against prompt/expected_answer/rubric. "
        "Return ONLY a JSON object with keys: "
        '"summary" (2-3 sentence constructive performance summary), '
        '"question_results" (array of objects with "question_id" string, "correct" boolean, '
        '"score" number from 0 to 1, "feedback" concise 1-2 sentence explanation).\n\n'
        f"Questions & Student Answers:\n{json.dumps(evaluation_payload)}"
    )

    body = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {"responseMimeType": "application/json"},
    }

    async with httpx.AsyncClient(timeout=60.0) as client:
        resp = await client.post(url, headers={"x-goog-api-key": api_key}, json=body)

    if resp.status_code >= 400:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Gemini evaluation error ({resp.status_code}): {resp.text}",
        )

    raw_text = _extract_text(resp.json()).strip()
    try:
        parsed = _parse_gemini_json(raw_text)
    except json.JSONDecodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Gemini returned invalid JSON for evaluation: {exc}",
        ) from exc

    if not isinstance(parsed, dict):
        parsed = {}

    raw_results = parsed.get("question_results") or []
    result_by_id: dict[str, dict[str, Any]] = {}
    if isinstance(raw_results, list):
        for r in raw_results:
            if isinstance(r, dict) and r.get("question_id") is not None:
                result_by_id[str(r["question_id"])] = r

    normalized_results: list[dict[str, Any]] = []
    for idx, q in enumerate(questions):
        qid = str(q.get("id") or f"q{idx + 1}")
        r = result_by_id.get(qid)
        if r is None and isinstance(raw_results, list) and idx < len(raw_results) and isinstance(raw_results[idx], dict):
            r = raw_results[idx]
        r = r or {}

        is_correct = bool(r.get("correct") is True)
        raw_score = r.get("score")
        if raw_score is None:
            q_score = 1.0 if is_correct else 0.0
        else:
            try:
                q_score = float(raw_score)
            except (TypeError, ValueError):
                q_score = 1.0 if is_correct else 0.0
            if q_score > 1.0:
                q_score = q_score / 100.0
            q_score = max(0.0, min(1.0, q_score))

        normalized_results.append(
            {
                "question_id": qid,
                "correct": is_correct,
                "score": round(q_score, 4),
                "feedback": str(r.get("feedback") or ("Correct." if is_correct else "Needs review.")),
            }
        )

    total_count = len(questions)
    correct_count = sum(1 for r in normalized_results if r["correct"])
    if total_count > 0:
        total_points = sum(r["score"] for r in normalized_results)
        score = round(max(0.0, min(100.0, (total_points / total_count) * 100.0)), 2)
    else:
        score = 0.0

    return {
        "score": score,
        "correct_count": correct_count,
        "total_count": total_count,
        "summary": str(parsed.get("summary") or "Assessment evaluated."),
        "question_results": normalized_results,
    }


def _rule_based_concept_recommendation(
    concept_title: str,
    course_title: str,
    mastery_score: float | None,
    status_label: str,
    prerequisites: list[str],
    recent_mistakes: list[str],
) -> str:
    prereq_hint = (
        f" Start by reviewing {prerequisites[0]} before tackling {concept_title}."
        if prerequisites
        else ""
    )
    if mastery_score is None or status_label == "not_assessed":
        return (
            f"Take your first assessment on {concept_title} in {course_title} to establish a baseline.{prereq_hint}"
        )
    if status_label == "weak":
        mistake_hint = (
            f" Focus especially on your recent miss: {recent_mistakes[0]}."
            if recent_mistakes
            else f" Revisit core examples and work through a guided quiz on {concept_title}."
        )
        return (
            f"Your mastery of {concept_title} ({round(mastery_score)}%) needs reinforcement.{prereq_hint}{mistake_hint}"
        )
    if status_label == "improving":
        return (
            f"You're building momentum in {concept_title} ({round(mastery_score)}%). "
            f"Practice another targeted exercise in {course_title} to push past the 80% mastery threshold."
        )
    return (
        f"You've mastered {concept_title} ({round(mastery_score)}%) in {course_title}. "
        "Keep it sharp with a quick spaced-repetition review or move on to the next dependent concept."
    )


async def generate_concept_recommendation(
    concept_title: str,
    course_title: str,
    mastery_score: float | None,
    status_label: str,
    prerequisites: list[str],
    recent_mistakes: list[str],
) -> str:
    if not _is_gemini_configured():
        return _rule_based_concept_recommendation(
            concept_title=concept_title,
            course_title=course_title,
            mastery_score=mastery_score,
            status_label=status_label,
            prerequisites=prerequisites,
            recent_mistakes=recent_mistakes,
        )

    api_key, model = _require_gemini_key()
    url = f"{GEMINI_API_BASE}/{model}:generateContent"

    score_text = f"{round(mastery_score)}%" if mastery_score is not None else "Not assessed yet"
    prereq_text = ", ".join(prerequisites) if prerequisites else "None"
    mistakes_text = "; ".join(recent_mistakes[:3]) if recent_mistakes else "No recorded mistakes yet"

    prompt = (
        f"You are Learnova AI, an expert technical learning coach. "
        f"Generate a short, specific next-step study recommendation (2-3 sentences max, plain text, no markdown headings) "
        f"for a learner whose weakest focus concept is '{concept_title}' in '{course_title}'.\n"
        f"- Current mastery: {score_text} ({status_label})\n"
        f"- Prerequisite concepts: {prereq_text}\n"
        f"- Recent mistakes: {mistakes_text}\n"
        "Give one concrete action (e.g., what prerequisite to review or what exact exercise/pattern to practice next)."
    )

    body = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
    }

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(url, headers={"x-goog-api-key": api_key}, json=body)
        if resp.status_code >= 400:
            return _rule_based_concept_recommendation(
                concept_title=concept_title,
                course_title=course_title,
                mastery_score=mastery_score,
                status_label=status_label,
                prerequisites=prerequisites,
                recent_mistakes=recent_mistakes,
            )
        text = _extract_text(resp.json()).strip()
        if not text:
            return _rule_based_concept_recommendation(
                concept_title=concept_title,
                course_title=course_title,
                mastery_score=mastery_score,
                status_label=status_label,
                prerequisites=prerequisites,
                recent_mistakes=recent_mistakes,
            )
        return text
    except httpx.HTTPError:
        return _rule_based_concept_recommendation(
            concept_title=concept_title,
            course_title=course_title,
            mastery_score=mastery_score,
            status_label=status_label,
            prerequisites=prerequisites,
            recent_mistakes=recent_mistakes,
        )
