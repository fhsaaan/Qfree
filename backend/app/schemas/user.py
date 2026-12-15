from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from app.models.user import UserRole


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)
    display_name: Optional[str] = None
    research_focus: Optional[str] = None
    role: Literal["student", "instructor"] = "student"


class UserResponse(BaseModel):
    id: int
    email: EmailStr
    role: UserRole
    display_name: Optional[str] = None
    research_focus: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class UserProfileUpdate(BaseModel):
    display_name: Optional[str] = Field(default=None, max_length=120)
    research_focus: Optional[str] = Field(default=None, max_length=120)


class Token(BaseModel):
    access_token: str
    token_type: str


class ProgressSyncPayload(BaseModel):
    streak_days: int = Field(default=1, ge=0)
    last_login_date: Optional[str] = None
    xp: int = Field(default=0, ge=0)
    level: int = Field(default=1, ge=1)
    module_progress: Dict[str, Any] = Field(default_factory=dict)
    completed_challenges: List[str] = Field(default_factory=list)
    quiz_scores: Dict[str, float] = Field(default_factory=dict)
    activity_log: Dict[str, Any] = Field(default_factory=dict)


class SavedCircuitCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    qubits: int = Field(..., ge=1, le=16)
    gates: List[Dict[str, Any]] = Field(default_factory=list)
    createdAt: Optional[int] = None
    accessedAt: Optional[int] = None


class SavedCircuitResponse(BaseModel):
    id: str
    name: str
    qubits: int
    gates: List[Dict[str, Any]]
    createdAt: int
    accessedAt: Optional[int] = None
