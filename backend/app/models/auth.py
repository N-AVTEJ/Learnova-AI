from pydantic import BaseModel, Field


class SignupRequest(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=120)
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)


class UserOut(BaseModel):
    id: str
    email: str
    full_name: str | None = None
    role: str = "learner"


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
