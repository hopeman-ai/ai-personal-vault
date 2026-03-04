"""
Claude structuring service — production-hardened.

Guarantees:
  - Never crashes the server
  - Always returns a valid StructuredContent
  - Safely handles long text, broken JSON, emoji, encoding issues
"""

import json
import re
import logging
import anthropic
from app.config import get_settings
from app.schemas import StructuredContent

logger = logging.getLogger("vault.claude")
settings = get_settings()
client = anthropic.Anthropic(api_key=settings.anthropic_api_key)

MAX_CONTENT_LENGTH = 12000

STRUCTURING_PROMPT = """You are a strict JSON generator.
Return ONLY valid JSON.
Do NOT include explanation.
Do NOT use markdown.
Do NOT wrap in code block.

Analyze the following content pasted from a user's {platform} and return this exact JSON schema:

{{
  "title": "concise descriptive title, max 80 chars",
  "summary": "2-3 sentence summary of key points",
  "category": "one of: Research, Policy, Industry, Investment, Tool, Prompting, Tech, Business, Health, Finance, Learning, Life, Other",
  "tags": ["3-7 relevant lowercase tags"],
  "difficulty": "one of: Beginner, Intermediate, Advanced",
  "importance_score": 1 to 5
}}

Rules:
- If content is Korean, write title and summary in Korean.
- tags must be lowercase English.
- importance_score: 5=critical, 4=very useful, 3=general, 2=low, 1=trivial.
- Return ONLY the JSON object. Nothing else.

Content:
---
{content}
---"""


# ── Text Safety ──

def clean_text(text: str) -> str:
    """Remove problematic characters, normalize whitespace, ensure valid UTF-8."""
    if not text:
        return ""
    # Encode to UTF-8 and back, replacing broken chars
    text = text.encode("utf-8", errors="replace").decode("utf-8", errors="replace")
    # Replace null bytes
    text = text.replace("\x00", "")
    # Normalize excessive whitespace (keep newlines)
    text = re.sub(r"[^\S\n]+", " ", text)
    # Collapse 3+ consecutive newlines to 2
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def truncate_text(text: str, max_length: int = MAX_CONTENT_LENGTH) -> str:
    """Truncate text safely without breaking multi-byte characters."""
    if len(text) <= max_length:
        return text
    # Truncate at character level (safe for multi-byte)
    truncated = text[:max_length]
    # Try to cut at the last sentence or paragraph boundary
    for sep in ["\n\n", "\n", ". ", "。", "! ", "? "]:
        last = truncated.rfind(sep)
        if last > max_length * 0.7:
            truncated = truncated[: last + len(sep)]
            break
    return truncated.strip()


# ── JSON Extraction ──

def extract_json(text: str) -> dict | None:
    """
    Extract the first valid JSON object from Claude's response.
    Handles: raw JSON, markdown fences, leading/trailing text.
    """
    if not text:
        return None

    # Strategy 1: Direct parse
    try:
        return json.loads(text.strip())
    except json.JSONDecodeError:
        pass

    # Strategy 2: Strip markdown code fences
    fenced = re.search(r"```(?:json)?\s*\n?(.*?)```", text, re.DOTALL)
    if fenced:
        try:
            return json.loads(fenced.group(1).strip())
        except json.JSONDecodeError:
            pass

    # Strategy 3: Find first { ... } block using brace matching
    start = text.find("{")
    if start != -1:
        depth = 0
        for i in range(start, len(text)):
            if text[i] == "{":
                depth += 1
            elif text[i] == "}":
                depth -= 1
                if depth == 0:
                    try:
                        return json.loads(text[start : i + 1])
                    except json.JSONDecodeError:
                        break

    # Strategy 4: Regex greedy match for JSON-like object
    match = re.search(r"\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}", text, re.DOTALL)
    if match:
        try:
            return json.loads(match.group())
        except json.JSONDecodeError:
            pass

    return None


# ── Fallback ──

def build_fallback(raw_content: str) -> StructuredContent:
    """Generate a safe fallback structure when Claude fails."""
    clean = clean_text(raw_content)
    title = clean[:50].split("\n")[0].strip() or "Untitled"
    summary = clean[:300].strip() or "No summary available."

    return StructuredContent(
        title=title,
        summary=summary,
        category="Other",
        tags=[],
        difficulty="Beginner",
        importance_score=3,
    )


def validate_structured(data: dict) -> StructuredContent:
    """Validate and coerce Claude output into a safe StructuredContent."""
    # Ensure all required fields with defaults
    title = str(data.get("title") or "Untitled")[:500]
    summary = str(data.get("summary") or "No summary available.")
    category = str(data.get("category") or "Other")

    raw_tags = data.get("tags") or []
    if isinstance(raw_tags, str):
        raw_tags = [t.strip() for t in raw_tags.split(",")]
    tags = [str(t).lower().strip() for t in raw_tags if t][:10]

    difficulty = str(data.get("difficulty") or "Beginner")
    valid_difficulties = {"Beginner", "Intermediate", "Advanced"}
    if difficulty not in valid_difficulties:
        # Try case-insensitive match
        for vd in valid_difficulties:
            if difficulty.lower() == vd.lower():
                difficulty = vd
                break
        else:
            difficulty = "Beginner"

    raw_score = data.get("importance_score", 3)
    try:
        importance_score = int(float(raw_score))
    except (ValueError, TypeError):
        importance_score = 3

    # Clamp to 1-5 range; handle 0.0-1.0 scale from old prompt
    if 0 < importance_score <= 1 and isinstance(raw_score, float) and raw_score < 1.0:
        importance_score = max(1, round(raw_score * 5))
    importance_score = max(1, min(5, importance_score))

    return StructuredContent(
        title=title,
        summary=summary,
        category=category,
        tags=tags,
        difficulty=difficulty,
        importance_score=importance_score,
    )


# ── Main Entry Point ──

async def structure_content(raw_content: str, platform: str) -> StructuredContent:
    """
    Structure content with Claude. NEVER raises — always returns a result.
    """
    cleaned = clean_text(raw_content)
    truncated = truncate_text(cleaned)

    if not truncated:
        logger.warning("Empty content after cleaning — returning fallback")
        return build_fallback(raw_content)

    try:
        message = client.messages.create(
            model=settings.claude_model,
            max_tokens=1024,
            messages=[
                {
                    "role": "user",
                    "content": STRUCTURING_PROMPT.format(
                        platform=platform, content=truncated
                    ),
                }
            ],
        )

        response_text = message.content[0].text.strip()
        logger.info("Claude raw response (first 500 chars): %s", response_text[:500])

        data = extract_json(response_text)
        if data is None:
            logger.error("JSON extraction failed. Full response:\n%s", response_text)
            return build_fallback(cleaned)

        result = validate_structured(data)
        logger.info("Structured OK: title=%s, category=%s", result.title, result.category)
        return result

    except anthropic.APIConnectionError as e:
        logger.error("Claude API connection error: %s", e)
        return build_fallback(cleaned)
    except anthropic.RateLimitError as e:
        logger.error("Claude API rate limit: %s", e)
        return build_fallback(cleaned)
    except anthropic.APIStatusError as e:
        logger.error("Claude API status error %d: %s", e.status_code, e.message)
        return build_fallback(cleaned)
    except Exception as e:
        logger.error("Unexpected Claude error: %s", e, exc_info=True)
        return build_fallback(cleaned)
