from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.models.chat import (
    ChatRequest,
    ChatResponse,
    PracticeQuestion,
    PracticeQuestionsRequest,
    PracticeQuestionsResponse,
)
from app.services.auth import AuthenticatedUser, get_current_user
from app.services.db import get_db
from app.services.gemini import (
    _require_gemini_key,
    generate_chat_response,
    generate_practice_questions,
    stream_chat_response,
)
from app.services.tutor_context import build_tutor_context

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("", response_model=ChatResponse)
async def chat_with_tutor(
    payload: ChatRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    messages = [{"role": m.role, "content": m.content} for m in payload.messages]
    latest_user_message = next(
        (message["content"] for message in reversed(messages) if message["role"] == "user"),
        "",
    )
    system_context = build_tutor_context(
        db=db,
        user_id=user.id,
        latest_user_message=latest_user_message,
        topic=payload.topic,
    )
    if payload.stream:
        _require_gemini_key()
        return StreamingResponse(
            stream_chat_response(
                messages,
                topic=payload.topic,
                system_context=system_context,
            ),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
            },
        )

    reply = await generate_chat_response(
        messages,
        topic=payload.topic,
        system_context=system_context,
    )
    return ChatResponse(reply=reply)


@router.post("/practice-questions", response_model=PracticeQuestionsResponse)
async def create_practice_questions(
    payload: PracticeQuestionsRequest,
    _user: AuthenticatedUser = Depends(get_current_user),
):
    raw_questions = await generate_practice_questions(
        topic=payload.topic,
        difficulty=payload.difficulty,
        count=payload.count,
    )
    questions = [PracticeQuestion(**q) for q in raw_questions]
    return PracticeQuestionsResponse(topic=payload.topic, questions=questions)
