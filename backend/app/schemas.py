from pydantic import BaseModel, Field
from datetime import datetime


# ── Request schemas ──

class ItemCreate(BaseModel):
    raw_content: str = Field(..., min_length=1)
    platform: str = Field(..., pattern="^(NOTES|KAKAO|OTHER)$")
    source_group: str | None = None
    content_type: str | None = None


class SearchQuery(BaseModel):
    query: str = Field(..., min_length=1)
    limit: int = Field(20, ge=1, le=100)


# ── Claude structured output ──

class StructuredContent(BaseModel):
    title: str
    summary: str
    category: str
    tags: list[str]
    difficulty: str
    importance_score: float = Field(ge=0, le=1)


# ── Response schemas ──

class ItemResponse(BaseModel):
    id: int
    title: str
    raw_content: str
    summary: str | None
    category: str | None
    tags: list[str]
    difficulty: str | None
    importance_score: float | None
    platform: str
    source_group: str | None
    content_type: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ItemListResponse(BaseModel):
    items: list[ItemResponse]
    total: int
