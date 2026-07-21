"""
代码实训路由 — /api/v1/code-labs
"""
from fastapi import APIRouter, Depends
from app.middleware.auth import get_current_user, require_role

router = APIRouter(prefix="/api/v1/code-labs", tags=["code-labs"])


@router.get("/")
def list_labs():
    """实训任务列表"""
    pass


@router.get("/{lab_id}")
def get_lab(lab_id: str):
    """任务详情"""
    pass


@router.post("/")
def create_lab(user: dict = Depends(require_role("teacher", "admin"))):
    """创建实训"""
    pass


@router.post("/{lab_id}/submit")
def submit_lab(lab_id: str, user: dict = Depends(get_current_user)):
    """提交"""
    pass


@router.get("/{lab_id}/submissions")
def list_submissions(lab_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """全部提交+工作流记录"""
    pass


@router.get("/{lab_id}/submissions/{sub_id}")
def get_submission(lab_id: str, sub_id: str):
    """单个提交详情+工作流历史"""
    pass
