import openai
from app.config import get_settings

settings = get_settings()
client = openai.OpenAI(api_key=settings.openai_api_key)


async def generate_embedding(text: str) -> list[float]:
    """Generate embedding vector for the given text."""
    response = client.embeddings.create(
        model=settings.embedding_model,
        input=text[:8000],  # truncate to stay within token limits
    )
    return response.data[0].embedding
