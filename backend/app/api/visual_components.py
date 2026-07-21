"""
可视化组件路由 — /api/v1/visual-components
"""
from fastapi import APIRouter, Depends
from app.middleware.auth import get_current_user, require_role

router = APIRouter(prefix="/api/v1/visual-components", tags=["visual-components"])


@router.post("/")
def create_visual_component(user: dict = Depends(require_role("teacher", "admin"))):
    """创建可视化组件"""
    pass


@router.put("/{component_id}")
def update_visual_component(component_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """编辑可视化组件"""
    pass


@router.delete("/{component_id}")
def delete_visual_component(component_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """删除可视化组件"""
    pass


@router.post("/{component_id}/render")
def render_visual_component(component_id: str):
    """触发服务端渲染"""
    pass
