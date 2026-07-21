"""
班级管理路由 — /api/v1/classes
"""
from fastapi import APIRouter, Depends
from app.schemas import ClassCreate
from app.middleware.auth import get_current_user, require_role

router = APIRouter(prefix="/api/v1/classes", tags=["classes"])


@router.get("/")
def list_classes(user: dict = Depends(get_current_user)):
    """班级列表（教师看自己班，管理员看全部）"""
    pass


@router.post("/")
def create_class(body: ClassCreate, user: dict = Depends(require_role("teacher", "admin"))):
    """创建班级"""
    pass


@router.get("/{class_id}")
def get_class(class_id: str):
    """班级详情（名称+成员列表+搜索）"""
    pass


@router.put("/{class_id}")
def update_class(class_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """编辑班级"""
    pass


@router.delete("/{class_id}")
def delete_class(class_id: str, user: dict = Depends(require_role("admin"))):
    """删除班级"""
    pass


@router.post("/{class_id}/members")
def add_member(class_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """添加成员"""
    pass


@router.delete("/{class_id}/members/{user_id}")
def remove_member(class_id: str, user_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """移除成员"""
    pass


@router.post("/{class_id}/import")
def import_members(class_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """模板导入成员 (CSV/Excel)"""
    pass


@router.get("/{class_id}/export")
def export_members(class_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """模板导出成员列表"""
    pass
