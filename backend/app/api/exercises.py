"""
习题路由 — /api/v1/exercises
"""
from fastapi import APIRouter, Depends
from app.schemas import ExerciseCreate, ExerciseImportRequest, AIGenerateRequest
from app.middleware.auth import get_current_user, require_role

router = APIRouter(prefix="/api/v1/exercises", tags=["exercises"])


@router.get("/")
def list_exercises(page: int = 1, size: int = 20, course_id: str = "", tag: str = "", difficulty: str = "", source: str = ""):
    """习题列表（筛选+分页）"""
    pass


@router.post("/")
def create_exercise(body: ExerciseCreate, user: dict = Depends(require_role("teacher", "admin"))):
    """手动创建习题"""
    pass


@router.post("/import")
def import_exercises(body: ExerciseImportRequest, user: dict = Depends(require_role("teacher", "admin"))):
    """批量导入习题 (JSON/CSV)"""
    pass


@router.post("/generate")
def generate_exercises(body: AIGenerateRequest, user: dict = Depends(require_role("teacher", "admin"))):
    """AI 从课程段落生成习题"""
    pass


@router.get("/{exercise_id}")
def get_exercise(exercise_id: str):
    """习题详情"""
    pass


@router.put("/{exercise_id}")
def update_exercise(exercise_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """编辑习题"""
    pass


@router.delete("/{exercise_id}")
def delete_exercise(exercise_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """删除习题"""
    pass


@router.post("/{exercise_id}/attempt")
def submit_attempt(exercise_id: str, user: dict = Depends(get_current_user)):
    """提交答案"""
    pass


@router.get("/my-attempts")
def my_attempts(page: int = 1, size: int = 20, user: dict = Depends(get_current_user)):
    """我的答题记录"""
    pass
