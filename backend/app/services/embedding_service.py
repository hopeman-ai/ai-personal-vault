"""
Embedding service — production-hardened.
Never crashes. Returns zero vector on failure.
"""

import logging
import openai
from app.config import get_settings

logger = logging.getLogger("vault.embedding")
settings = get_settings()
client = openai.OpenAI(api_key=settings.openai_api_key)


def _zero_vector() -> list[float]:
    return [0.0] * settings.embedding_dim


async def generate_embedding(text: str) -> list[float]:
    """Generate embedding vector. Returns zero vector on any failure."""
    if not text or not text.strip():
        logger.warning("Empty text for embedding — returning zero vector")
        return _zero_vector()

    try:
        # Truncate to stay within token limits (safe char-level cut)
        safe_text = text[:8000].strip()
        response = client.embeddings.create(
            model=settings.embedding_model,
            input=safe_text,
        )
        return response.data[0].embedding
    except openai.APIConnectionError as e:
        logger.error("Embedding API connection error: %s", e)
        return _zero_vector()
    except openai.RateLimitError as e:
        logger.error("Embedding API rate limit: %s", e)
        return _zero_vector()
    except openai.APIStatusError as e:
        logger.error("Embedding API status error: %s", e)
        return _zero_vector()
    except Exception as e:
        logger.error("Unexpected embedding error: %s", e, exc_info=True)
        return _zero_vector()
