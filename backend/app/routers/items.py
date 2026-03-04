from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_, desc
from app.database import get_db
from app.models import KnowledgeItem
from app.schemas import ItemCreate, ItemResponse, ItemListResponse, SearchQuery
from app.services.claude_service import structure_content
from app.services.embedding_service import generate_embedding

router = APIRouter(prefix="/api/items", tags=["items"])


@router.post("", response_model=ItemResponse, status_code=201)
async def create_item(body: ItemCreate, db: AsyncSession = Depends(get_db)):
    # 1. Structure with Claude
    structured = await structure_content(body.raw_content, body.platform)

    # 2. Generate embedding from title + summary + raw content
    embed_text = f"{structured.title}\n{structured.summary}\n{body.raw_content}"
    embedding = await generate_embedding(embed_text)

    # 3. Store
    item = KnowledgeItem(
        title=structured.title,
        raw_content=body.raw_content,
        summary=structured.summary,
        category=structured.category,
        tags=structured.tags,
        difficulty=structured.difficulty,
        importance_score=structured.importance_score,
        platform=body.platform,
        source_group=body.source_group,
        content_type=body.content_type,
        embedding=embedding,
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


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

    # Filters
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

    # Sort
    if sort == "importance":
        query = query.order_by(desc(KnowledgeItem.importance_score))
    else:
        query = query.order_by(desc(KnowledgeItem.created_at))

    # Pagination
    total = (await db.execute(count_query)).scalar() or 0
    query = query.offset((page - 1) * size).limit(size)
    result = await db.execute(query)
    items = result.scalars().all()

    return ItemListResponse(items=items, total=total)


@router.get("/filters")
async def get_filters(db: AsyncSession = Depends(get_db)):
    """Return distinct values for filter dropdowns."""
    categories = (
        await db.execute(
            select(KnowledgeItem.category)
            .where(KnowledgeItem.category.isnot(None))
            .distinct()
        )
    ).scalars().all()

    source_groups = (
        await db.execute(
            select(KnowledgeItem.source_group)
            .where(KnowledgeItem.source_group.isnot(None))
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
    """Vector similarity search using pgvector."""
    query_embedding = await generate_embedding(body.query)

    result = await db.execute(
        select(KnowledgeItem)
        .order_by(KnowledgeItem.embedding.cosine_distance(query_embedding))
        .limit(body.limit)
    )
    items = result.scalars().all()

    return ItemListResponse(items=items, total=len(items))
