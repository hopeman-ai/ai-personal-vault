-- AI Personal Vault v2 - Stable Schema
-- Requires PostgreSQL 15+ with pgvector extension
-- ALL columns have NOT NULL defaults — no nulls ever hit the DB.

CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

DROP TABLE IF EXISTS knowledge_items CASCADE;

CREATE TABLE knowledge_items (
    id               SERIAL PRIMARY KEY,
    title            VARCHAR(500)   NOT NULL DEFAULT 'Untitled',
    raw_content      TEXT           NOT NULL,
    summary          TEXT           NOT NULL DEFAULT 'No summary available.',
    category         VARCHAR(100)   NOT NULL DEFAULT 'Other',
    tags             TEXT[]         NOT NULL DEFAULT '{}',
    difficulty       VARCHAR(20)    NOT NULL DEFAULT 'Beginner',
    importance_score INTEGER        NOT NULL DEFAULT 3 CHECK (importance_score >= 1 AND importance_score <= 5),
    platform         VARCHAR(20)    NOT NULL DEFAULT 'OTHER' CHECK (platform IN ('NOTES', 'KAKAO', 'OTHER')),
    source_group     VARCHAR(200)   NOT NULL DEFAULT '',
    content_type     VARCHAR(50)    NOT NULL DEFAULT '',
    embedding        vector(1536),
    created_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- Filtering indexes
CREATE INDEX idx_knowledge_platform     ON knowledge_items (platform);
CREATE INDEX idx_knowledge_category     ON knowledge_items (category);
CREATE INDEX idx_knowledge_source_group ON knowledge_items (source_group) WHERE source_group != '';
CREATE INDEX idx_knowledge_importance   ON knowledge_items (importance_score DESC);
CREATE INDEX idx_knowledge_created      ON knowledge_items (created_at DESC);
CREATE INDEX idx_knowledge_tags         ON knowledge_items USING GIN (tags);

-- Text search indexes
CREATE INDEX idx_knowledge_title_trgm   ON knowledge_items USING GIN (title gin_trgm_ops);
CREATE INDEX idx_knowledge_content_trgm ON knowledge_items USING GIN (raw_content gin_trgm_ops);

-- Vector similarity (HNSW — no minimum row requirement)
CREATE INDEX idx_knowledge_embedding ON knowledge_items
    USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 64);

-- Auto-update timestamp trigger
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
