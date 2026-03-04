from pydantic import BaseModel, Field
from datetime import datetime


# ── Request schemas ──

class ItemCreate(BaseModel):
    raw_content: str = Field(..., min_length=1)
    platform: str = Field(default="OTHER")
    source_group: str = Field(default="")
    content_type: str = Field(default="")


class SearchQuery(BaseModel):
    query: str = Field(..., min_length=1)
    limit: int = Field(20, ge=1, le=100)


# ── Claude structured output ──

class StructuredContent(BaseModel):
    title: str = Field(default="Untitled")
    summary: str = Field(default="No summary available.")
    category: str = Field(default="Other")
    tags: list[str] = Field(default_factory=list)
    difficulty: str = Field(default="Beginner")
    importance_score: int = Field(default=3, ge=1, le=5)


# ── Response schemas ──

class ItemResponse(BaseModel):
    id: int
    title: str
    raw_content: str
    summary: str
    category: str
    tags: list[str]
    difficulty: str
    importance_score: int
    platform: str
    source_group: str
    content_type: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ItemListResponse(BaseModel):
    items: list[ItemResponse]
    total: int
