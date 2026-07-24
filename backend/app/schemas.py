from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


CustomerStatus = Literal["lead", "qualified", "proposal", "customer", "inactive"]


class CustomerBase(BaseModel):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    phone: str | None = None
    company: str | None = None
    role: str | None = None
    status: CustomerStatus = "lead"
    value: str | None = None
    owner: str | None = None
    next_follow_up: datetime | None = None


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    first_name: str | None = Field(default=None, min_length=1, max_length=100)
    last_name: str | None = Field(default=None, min_length=1, max_length=100)
    email: EmailStr | None = None
    phone: str | None = None
    company: str | None = None
    role: str | None = None
    status: CustomerStatus | None = None
    value: str | None = None
    owner: str | None = None
    next_follow_up: datetime | None = None


class CustomerRead(CustomerBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime


class CustomerList(BaseModel):
    items: list[CustomerRead]
    total: int
    page: int
    page_size: int


class NoteCreate(BaseModel):
    customer_id: int
    content: str = Field(min_length=1, max_length=10000)
    author: str = Field(default="Sales Executive", min_length=1, max_length=120)


class NoteRead(NoteCreate):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime


class ActivityRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    customer_id: int
    kind: str
    title: str
    detail: str | None
    created_at: datetime


class AIRequest(BaseModel):
    instruction: str | None = Field(default=None, max_length=2000)
    meeting_transcript: str | None = Field(default=None, max_length=30000)


class AIResponse(BaseModel):
    feature: str
    result: str
    provider: str
