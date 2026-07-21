"""
LLM 服务 — OpenAI / Anthropic 调用封装
"""
from app.config import settings


def chat_completion(system: str, user: str, model: str = "gpt-4o") -> str:
    """
    通用 LLM 调用（占位）
    根据 settings.LLM_PROVIDER 选择 openai 或 anthropic
    """
    # TODO: 实际 API 调用
    return "这是 LLM 占位回复。"
