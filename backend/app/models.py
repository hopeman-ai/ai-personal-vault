from sqlalchemy import Column, Integer, String, Text, ARRAY, DateTime
from sqlalchemy.sql import func
from pgvector.sqlalchemy import Vector
from app.database import Base
from app.config import get_settings


class KnowledgeItem(Base):
    __tablename__ = "knowledge_items"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False, default="Untitled")
    raw_content = Column(Text, nullable=False)
    summary = Column(Text, nullable=False, default="No summary available.")
    category = Column(String(100), nullable=False, default="Other")
    tags = Column(ARRAY(String), nullable=False, default=[])
    difficulty = Column(String(20), nullable=False, default="Beginner")
    importance_score = Column(Integer, nullable=False, default=3)
    platform = Column(String(20), nullable=False, default="OTHER")
    source_group = Column(String(200), nullable=False, default="")
    content_type = Column(String(50), nullable=False, default="")
    embedding = Column(Vector(get_settings().embedding_dim))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
