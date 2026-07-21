"""
RAG 内部路由 — /api/v1/rag
"""
from fastapi import APIRouter

router = APIRouter(prefix="/api/v1/rag", tags=["rag"])


@router.post("/search")
def search(query: str, use_notes: bool = True, use_docs: bool = True):
    """检索（供 AI 答疑调用）"""
    pass


@router.post("/index")
def index_document(source_type: str, source_id: str):
    """索引文档"""
    pass
