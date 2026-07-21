"""
Lean 调用客户端 — 与 lean-verifier 容器通信
"""
import httpx
from app.config import settings


def verify_lean_code(code: str, imports: list[str] | None = None) -> dict:
    """
    提交代码到 Lean 容器验证
    返回: {"verified": bool, "errors": [...], "goals": [...], "execution_time_ms": int}
    """
    if settings.LEAN_MOCK:
        return {
            "verified": True,
            "errors": [],
            "goals": [],
            "execution_time_ms": 0,
        }
    # TODO: httpx.post(f"{settings.LEAN_API_URL}/verify", ...)
    return {}
