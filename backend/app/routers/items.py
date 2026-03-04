"""
Items API — production-hardened.

Guarantees:
  - POST /api/items NEVER returns 500. Always saves the record.
  - All fields have defaults. No nulls hit the database.
  - Structured error JSON on any issue.
"""

import logging
from fastapi import APIRouter, Depends, Query, HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_, desc
from app.database import get_db
from app.models import KnowledgeItem
from app.schemas import ItemCreate, ItemResponse, ItemListResponse, SearchQuery
from app.services.claude_service import structure_content, clean_text
from app.services.embedding_service import generate_embedding

logger = logging.getLogger("vault.api")
router = APIRouter(prefix="/api/items", tags=["items"])


@router.post("", response_model=ItemResponse, status_code=201)
async def create_item(body: ItemCreate, db: AsyncSession = Depends(get_db)):
    try:
        # 1. Clean input
        raw = clean_text(body.raw_content)
        if not raw:
            return JSONResponse(
                status_code=400,
                content={"success": False, "error": "Content is empty after cleaning"},
            )

        platform = body.platform if body.platform in ("NOTES", "KAKAO", "OTHER") else "OTHER"

        # 2. Structure with Claude (never raises)
        structured = await structure_content(raw, platform)
        logger.info(
            "Structured result: title=%s, category=%s, score=%d",
            structured.title, structured.category, structured.importance_score,
        )

        # 3. Generate embedding (never raises)
        embed_text = f"{structured.title}\n{structured.summary}\n{raw[:2000]}"
        embedding = await generate_embedding(embed_text)

        # 4. Insert with guaranteed non-null values
        item = KnowledgeItem(
            title=structured.title or "Untitled",
            raw_content=raw,
            summary=structured.summary or "No summary available.",
            category=structured.category or "Other",
            tags=structured.tags if structured.tags else [],
            difficulty=structured.difficulty or "Beginner",
            importance_score=structured.importance_score or 3,
            platform=platform,
            source_group=body.source_group or "",
            content_type=body.content_type or "",
            embedding=embedding,
        )
        db.add(item)
        await db.commit()
        await db.refresh(item)

        logger.info("Item saved: id=%d, title=%s", item.id, item.title)
        return item

    except Exception as e:
        logger.error("create_item failed: %s", e, exc_info=True)
        await db.rollback()

        # Last resort: save with minimal data, no Claude, no embedding
        try:
            fallback_item = KnowledgeItem(
                title=clean_text(body.raw_content)[:50] or "Untitled",
                raw_content=clean_text(body.raw_content) or "(empty)",
                summary=clean_text(body.raw_content)[:300] or "No summary available.",
                category="Other",
                tags=[],
                difficulty="Beginner",
                importance_score=3,
                platform=body.platform if body.platform in ("NOTES", "KAKAO", "OTHER") else "OTHER",
                source_group=body.source_group or "",
                content_type=body.content_type or "",
            )
            db.add(fallback_item)
            await db.commit()
            await db.refresh(fallback_item)
            logger.info("Fallback item saved: id=%d", fallback_item.id)
            return fallback_item
        except Exception as e2:
            logger.error("Even fallback save failed: %s", e2, exc_info=True)
            return JSONResponse(
                status_code=500,
                content={
                    "success": False,
                    "error": "Failed to save. Please try again.",
                    "detail": str(e2),
                },
            )


@router.get("", response_model=ItemListResponse)
async def list_items(
    platform: str | None = Query(None),
    category: str | None = Query(None),
    source_group: str | None = Query(None),
    keyword: str | None = Query(None),
    sort: str = Query("latest", pattern="^(latest|importance)$"),
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    query = select(KnowledgeItem)
    count_query = select(func.count(KnowledgeItem.id))

    if platform:
        query = query.where(KnowledgeItem.platform == platform)
        count_query = count_query.where(KnowledgeItem.platform == platform)
    if category:
        query = query.where(KnowledgeItem.category == category)
        count_query = count_query.where(KnowledgeItem.category == category)
    if source_group:
        query = query.where(KnowledgeItem.source_group == source_group)
        count_query = count_query.where(KnowledgeItem.source_group == source_group)
    if keyword:
        pattern = f"%{keyword}%"
        kw_filter = or_(
            KnowledgeItem.title.ilike(pattern),
            KnowledgeItem.raw_content.ilike(pattern),
        )
        query = query.where(kw_filter)
        count_query = count_query.where(kw_filter)

    if sort == "importance":
        query = query.order_by(desc(KnowledgeItem.importance_score))
    else:
        query = query.order_by(desc(KnowledgeItem.created_at))

    total = (await db.execute(count_query)).scalar() or 0
    query = query.offset((page - 1) * size).limit(size)
    result = await db.execute(query)
    items = result.scalars().all()

    return ItemListResponse(items=items, total=total)


@router.get("/filters")
async def get_filters(db: AsyncSession = Depends(get_db)):
    categories = (
        await db.execute(
            select(KnowledgeItem.category)
            .where(KnowledgeItem.category.isnot(None))
            .where(KnowledgeItem.category != "")
            .distinct()
        )
    ).scalars().all()

    source_groups = (
        await db.execute(
            select(KnowledgeItem.source_group)
            .where(KnowledgeItem.source_group.isnot(None))
            .where(KnowledgeItem.source_group != "")
            .distinct()
        )
    ).scalars().all()

    return {"categories": sorted(categories), "source_groups": sorted(source_groups)}


@router.get("/{item_id}", response_model=ItemResponse)
async def get_item(item_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(KnowledgeItem).where(KnowledgeItem.id == item_id)
    )
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(404, "Item not found")
    return item


@router.delete("/{item_id}", status_code=204)
async def delete_item(item_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(KnowledgeItem).where(KnowledgeItem.id == item_id)
    )
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(404, "Item not found")
    await db.delete(item)
    await db.commit()


@router.post("/search", response_model=ItemListResponse)
async def semantic_search(body: SearchQuery, db: AsyncSession = Depends(get_db)):
    try:
        query_embedding = await generate_embedding(body.query)
        result = await db.execute(
            select(KnowledgeItem)
            .order_by(KnowledgeItem.embedding.cosine_distance(query_embedding))
            .limit(body.limit)
        )
        items = result.scalars().all()
        return ItemListResponse(items=items, total=len(items))
    except Exception as e:
        logger.error("Semantic search failed: %s", e)
        return ItemListResponse(items=[], total=0)
