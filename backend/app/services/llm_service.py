"""
LLM 服务 — OpenAI 兼容 API 调用（异步）
"""
import httpx
from app.config import settings


async def chat_completion(system: str, user: str, model: str = "gpt-4o") -> str:
    """调用 OpenAI 兼容的 chat completion API"""
    api_key = settings.LLM_API_KEY
    if not api_key:
        return _mock_reply(system, user)

    url = f"{settings.LLM_BASE_URL}/chat/completions"
    model = settings.LLM_MODEL or model

    try:
        async with httpx.AsyncClient(trust_env=False) as client:
            resp = await client.post(
                url,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": system},
                        {"role": "user", "content": user},
                    ],
                    "temperature": 0.7,
                    "max_tokens": 1024,
                },
                timeout=60.0,
            )
            data = resp.json()
            return data["choices"][0]["message"]["content"]
    except Exception as e:
        return f"AI 服务调用失败: {str(e)}"


def _mock_reply(system: str, user: str) -> str:
    """无 API key 时的模拟回复"""
    return (
        "您好！我是课程 AI 助教。\n\n"
        "目前 AI 服务尚未配置 API Key，请在 `.env` 文件中设置 `LLM_API_KEY` 以启用真实的 AI 答疑功能。\n\n"
        f"您的问题是：{user[:200]}"
    )
