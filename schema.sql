-- AI Personal Vault - Database Schema
-- Requires PostgreSQL 15+ with pgvector extension

CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;  -- for text search

CREATE TABLE knowledge_items (
    id              SERIAL PRIMARY KEY,
    title           VARCHAR(500) NOT NULL,
    raw_content     TEXT NOT NULL,
    summary         TEXT,
    category        VARCHAR(100),
    tags            TEXT[] DEFAULT '{}',
    difficulty      VARCHAR(20) CHECK (difficulty IN ('beginner', 'intermediate', 'advanced', 'expert')),
    importance_score FLOAT DEFAULT 0.5 CHECK (importance_score >= 0 AND importance_score <= 1),
    platform        VARCHAR(20) NOT NULL CHECK (platform IN ('NOTES', 'KAKAO', 'OTHER')),
    source_group    VARCHAR(200),
    content_type    VARCHAR(50),
    embedding       vector(1536),
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for filtering and sorting
CREATE INDEX idx_knowledge_platform     ON knowledge_items (platform);
CREATE INDEX idx_knowledge_category     ON knowledge_items (category);
CREATE INDEX idx_knowledge_source_group ON knowledge_items (source_group);
CREATE INDEX idx_knowledge_importance   ON knowledge_items (importance_score DESC);
CREATE INDEX idx_knowledge_created      ON knowledge_items (created_at DESC);
CREATE INDEX idx_knowledge_tags         ON knowledge_items USING GIN (tags);

-- Trigram index for keyword search
CREATE INDEX idx_knowledge_title_trgm   ON knowledge_items USING GIN (title gin_trgm_ops);
CREATE INDEX idx_knowledge_content_trgm ON knowledge_items USING GIN (raw_content gin_trgm_ops);

-- HNSW index for fast vector similarity search (no minimum row requirement)
CREATE INDEX idx_knowledge_embedding ON knowledge_items
    USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 64);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_knowledge_items_updated
    BEFORE UPDATE ON knowledge_items
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();
