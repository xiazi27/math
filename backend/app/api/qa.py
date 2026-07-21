"""
问答路由 — /api/v1/qa
"""
from fastapi import APIRouter, Depends
from app.schemas import QuestionCreate, AnswerCreate, AIAskRequest
from app.middleware.auth import get_current_user, require_role

router = APIRouter(prefix="/api/v1/qa", tags=["qa"])


@router.post("/questions")
def create_question(body: QuestionCreate, user: dict = Depends(get_current_user)):
    """提问"""
    pass


@router.get("/questions")
def list_questions(page: int = 1, size: int = 20, status: str = "", user: dict = Depends(get_current_user)):
    """我的问题列表"""
    pass


@router.get("/questions/{question_id}")
def get_question(question_id: str):
    """问题详情+所有回答"""
    pass


@router.post("/questions/{question_id}/follow-up")
def follow_up(question_id: str, body: AnswerCreate, user: dict = Depends(get_current_user)):
    """追问"""
    pass


@router.post("/questions/{question_id}/answers")
def add_answer(question_id: str, body: AnswerCreate, user: dict = Depends(require_role("teacher", "admin"))):
    """教师回答"""
    pass


@router.put("/questions/{question_id}/status")
def update_question_status(question_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """置顶/已解决"""
    pass


@router.post("/ai/ask")
def ai_ask(body: AIAskRequest, user: dict = Depends(get_current_user)):
    """AI 答疑（RAG+LLM流水线）"""
    pass
