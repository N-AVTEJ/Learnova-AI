from typing import Literal
from pydantic import BaseModel, Field


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=12000)


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(..., min_length=1)
    topic: str | None = Field(default=None, max_length=200)
    stream: bool = False


class ChatResponse(BaseModel):
    reply: str


class PracticeQuestionsRequest(BaseModel):
    topic: str = Field(..., min_length=1, max_length=200)
    difficulty: Literal["beginner", "intermediate", "advanced"] = "intermediate"
    count: int = Field(default=3, ge=1, le=8)


class PracticeQuestion(BaseModel):
    id: str
    type: Literal["mcq", "code"] = "mcq"
    concept: str
    question: str
    options: list[str] = Field(default_factory=list)
    answer: str
    explanation: str


class PracticeQuestionsResponse(BaseModel):
    topic: str
    questions: list[PracticeQuestion]
