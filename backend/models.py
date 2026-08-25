from typing import List, Optional
from pydantic import BaseModel, Field


class OnboardingRequest(BaseModel):
    raw_goal: str
    template_key: str = "custom"          # sat | jee | neet | python | custom
    category: str = "skill"               # exam | skill
    target_outcome: Optional[str] = None
    deadline: Optional[str] = None        # ISO date string
    current_level: Optional[str] = None
    study_minutes_per_day: int = 120
    days_per_week: int = 6
    # exam-specific
    current_score: Optional[str] = None
    target_score: Optional[str] = None
    weak_areas: List[str] = Field(default_factory=list)
    previous_prep: Optional[str] = None
    # skill-specific
    experience: Optional[str] = None
    desired_outcome: Optional[str] = None
    learning_style: Optional[str] = None


class CompleteActivityRequest(BaseModel):
    done: bool = True


class AssessmentRequest(BaseModel):
    topic_id: str
    title: Optional[str] = None
    score: float
    max_score: float


class AdaptRequest(BaseModel):
    type: str                              # less_time | missed | behind | reflect
    minutes: Optional[int] = None
    note: Optional[str] = None


class CoachRequest(BaseModel):
    message: str


class SessionRequest(BaseModel):
    session_id: str
