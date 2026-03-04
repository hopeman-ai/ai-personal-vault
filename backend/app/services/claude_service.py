import json
import anthropic
from app.config import get_settings
from app.schemas import StructuredContent

settings = get_settings()
client = anthropic.Anthropic(api_key=settings.anthropic_api_key)

STRUCTURING_PROMPT = """You are a personal knowledge management assistant.
Analyze the following content that was pasted from a user's {platform} and structure it.

Content:
---
{content}
---

Return ONLY a JSON object with these fields:
{{
  "title": "A concise, descriptive title (max 80 chars)",
  "summary": "A 2-3 sentence summary capturing the key points",
  "category": "One of: tech, business, health, finance, learning, life, travel, food, idea, reference, other",
  "tags": ["3-7 relevant lowercase tags"],
  "difficulty": "One of: beginner, intermediate, advanced, expert (based on content complexity)",
  "importance_score": 0.0 to 1.0 (how valuable/actionable this knowledge is)
}}

Rules:
- title: Be specific and descriptive, not generic
- summary: Focus on actionable takeaways
- tags: Use consistent, reusable tags (e.g., "python" not "python-programming")
- importance_score: 0.8+ for actionable/critical info, 0.5 for general knowledge, 0.3- for casual/trivial
- If the content is in Korean, write title and summary in Korean
- Return ONLY valid JSON, no markdown fences"""


async def structure_content(raw_content: str, platform: str) -> StructuredContent:
    message = client.messages.create(
        model=settings.claude_model,
        max_tokens=1024,
        messages=[
            {
                "role": "user",
                "content": STRUCTURING_PROMPT.format(
                    platform=platform, content=raw_content
                ),
            }
        ],
    )

    text = message.content[0].text.strip()
    # Handle potential markdown code fences
    if text.startswith("```"):
        text = text.split("\n", 1)[1].rsplit("```", 1)[0].strip()

    data = json.loads(text)
    return StructuredContent(**data)
