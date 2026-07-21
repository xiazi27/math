"""
徽章路由 — /api/v1/badges
"""
from fastapi import APIRouter, Depends
from app.middleware.auth import get_current_user, require_role

router = APIRouter(prefix="/api/v1/badges", tags=["badges"])


@router.get("/")
def list_badges():
    """全部徽章定义"""
    pass


@router.post("/")
def create_badge(user: dict = Depends(require_role("admin"))):
    """创建徽章"""
    pass


@router.get("/my")
def my_badges(user: dict = Depends(get_current_user)):
    """我的徽章"""
    pass
