"""
管理后台路由 — /api/v1/admin
"""
from pydantic import BaseModel
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, Course, Chapter
from app.middleware.auth import require_role

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])


class ChangeRoleBody(BaseModel):
    role: str


@router.get("/users")
def list_users(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    role: str = "",
    search: str = "",
    db: Session = Depends(get_db),
    _: dict = Depends(require_role("admin")),
):
    """用户列表（分页+角色筛选+搜索）"""
    q = db.query(User)
    if role in ("student", "teacher", "admin"):
        q = q.filter(User.role == role)
    if search:
        q = q.filter(User.name.contains(search) | User.email.contains(search))
    total = q.count()
    users = q.order_by(User.created_at.desc()).offset((page - 1) * size).limit(size).all()

    return {
        "code": 0,
        "data": [
            {"id": u.id, "email": u.email, "name": u.name, "role": u.role,
             "lang": u.lang, "avatar_url": u.avatar_url, "bio": u.bio,
             "created_at": u.created_at.isoformat() if u.created_at else None}
            for u in users
        ],
        "pagination": {"page": page, "size": size, "total": total},
    }


@router.get("/users/{user_id}")
def get_user_detail(
    user_id: str,
    db: Session = Depends(get_db),
    _: dict = Depends(require_role("admin")),
):
    """查看任意用户的完整信息"""
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        return {"code": 1004, "message": "用户不存在", "data": None}
    return {
        "code": 0, "data": {
            "id": u.id, "email": u.email, "name": u.name, "role": u.role,
            "lang": u.lang, "avatar_url": u.avatar_url, "bio": u.bio,
            "created_at": u.created_at.isoformat() if u.created_at else None,
        }
    }


@router.put("/users/{user_id}/role")
def change_user_role(
    user_id: str,
    body: ChangeRoleBody,
    db: Session = Depends(get_db),
    _: dict = Depends(require_role("admin")),
):
    """修改用户角色"""
    if body.role not in ("student", "teacher", "admin"):
        return {"code": 1001, "message": "无效的角色", "data": None}

    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        return {"code": 1004, "message": "用户不存在", "data": None}

    u.role = body.role
    db.commit()
    return {"code": 0, "message": "角色修改成功", "data": {"id": u.id, "role": u.role}}


@router.delete("/users/{user_id}")
def delete_user(
    user_id: str,
    db: Session = Depends(get_db),
    admin_user: dict = Depends(require_role("admin")),
):
    """删除用户（不能删除自己）"""
    if user_id == admin_user["sub"]:
        return {"code": 1005, "message": "不能删除自己", "data": None}

    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        return {"code": 1004, "message": "用户不存在", "data": None}

    db.delete(u)
    db.commit()
    return {"code": 0, "message": "用户已删除"}


@router.get("/stats")
def get_stats(
    db: Session = Depends(get_db),
    _: dict = Depends(require_role("admin")),
):
    """平台统计概览"""
    total_users = db.query(User).count()
    students = db.query(User).filter(User.role == "student").count()
    teachers = db.query(User).filter(User.role == "teacher").count()
    admins = db.query(User).filter(User.role == "admin").count()
    return {
        "code": 0,
        "data": {
            "total_users": total_users,
            "students": students,
            "teachers": teachers,
            "admins": admins,
            "total_courses": 0,   # 后续实现
        },
    }


@router.get("/courses")
def list_courses_admin(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    status: str = "",
    search: str = "",
    db: Session = Depends(get_db),
    _: dict = Depends(require_role("admin")),
):
    """管理端课程列表（含教师名、章节数）"""
    q = db.query(Course)
    if status in ("draft", "published", "archived"):
        q = q.filter(Course.status == status)
    if search:
        q = q.filter(Course.title.contains(search) | Course.description.contains(search))
    total = q.count()
    courses = q.order_by(Course.created_at.desc()).offset((page - 1) * size).limit(size).all()

    result = []
    for c in courses:
        teacher = db.query(User).filter(User.id == c.teacher_id).first()
        ch_count = db.query(Chapter).filter(Chapter.course_id == c.id).count()
        result.append({
            "id": c.id,
            "title": c.title,
            "description": c.description,
            "teacher_id": c.teacher_id,
            "teacher_name": teacher.name if teacher else "未知",
            "cover_url": c.cover_url,
            "status": c.status,
            "chapter_count": ch_count,
            "created_at": c.created_at.isoformat() if c.created_at else None,
            "updated_at": c.updated_at.isoformat() if c.updated_at else None,
        })

    return {
        "code": 0,
        "data": result,
        "pagination": {"page": page, "size": size, "total": total},
    }
