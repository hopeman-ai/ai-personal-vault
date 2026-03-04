from sqlalchemy import Column, Integer, String, Text, Float, ARRAY, DateTime
from sqlalchemy.sql import func
from pgvector.sqlalchemy import Vector
from app.database import Base
from app.config import get_settings


class KnowledgeItem(Base):
    __tablename__ = "knowledge_items"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    raw_content = Column(Text, nullable=False)
    summary = Column(Text)
    category = Column(String(100))
    tags = Column(ARRAY(String), default=[])
    difficulty = Column(String(20))
    importance_score = Column(Float, default=0.5)
    platform = Column(String(20), nullable=False)
    source_group = Column(String(200))
    content_type = Column(String(50))
    embedding = Column(Vector(get_settings().embedding_dim))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
