"""
Lean 定理验证路由 — /api/v1/lean
"""
from fastapi import APIRouter, Depends
from app.schemas import LeanVerifyRequest, LeanGameLevelCreate
from app.middleware.auth import get_current_user, require_role

router = APIRouter(prefix="/api/v1/lean", tags=["lean"])


@router.post("/verify")
def verify_proof(body: LeanVerifyRequest):
    """提交 Lean 代码验证"""
    pass


@router.post("/interactive")
def interactive_proof(body: LeanVerifyRequest):
    """交互式证明（逐步验证+goal 反馈）"""
    pass


# — 游戏化证明 —
@router.get("/game/worlds")
def list_worlds():
    """证明游戏世界列表"""
    pass


@router.get("/game/worlds/{world_id}")
def get_world(world_id: str):
    """世界详情"""
    pass


@router.get("/game/worlds/{world_id}/levels")
def list_levels(world_id: str):
    """世界关卡列表"""
    pass


@router.get("/game/levels/{level_id}")
def get_level(level_id: str):
    """关卡详情+模板代码"""
    pass


@router.post("/game/levels/{level_id}/submit")
def submit_level(level_id: str, user: dict = Depends(get_current_user)):
    """提交关卡证明"""
    pass


@router.get("/game/progress")
def game_progress(user: dict = Depends(get_current_user)):
    """我的游戏进度"""
    pass


@router.post("/game/worlds")
def create_world(user: dict = Depends(require_role("teacher", "admin"))):
    """创建世界"""
    pass


@router.post("/game/levels")
def create_level(body: LeanGameLevelCreate, user: dict = Depends(require_role("teacher", "admin"))):
    """创建关卡"""
    pass


@router.put("/game/levels/{level_id}")
def update_level(level_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """编辑关卡"""
    pass
