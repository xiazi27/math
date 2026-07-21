"""
选课路由 — /api/v1/enrollments
"""
from fastapi import APIRouter, Depends
from app.middleware.auth import get_current_user

router = APIRouter(prefix="/api/v1/enrollments", tags=["enrollments"])


@router.post("/")
def enroll(course_id: str, user: dict = Depends(get_current_user)):
    """学生选课"""
    pass


@router.get("/my")
def my_enrollments(user: dict = Depends(get_current_user)):
    """我的选课+进度"""
    pass


@router.put("/{enrollment_id}/progress")
def update_progress(enrollment_id: str, user: dict = Depends(get_current_user)):
    """更新学习进度"""
    pass
