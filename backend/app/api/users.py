"""
用户路由 — /api/v1/users
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, UserBadge, Badge, CognitiveDiagnosis, ExerciseAttempt
from app.middleware.auth import get_current_user

router = APIRouter(prefix="/api/v1/users", tags=["users"])


@router.get("/teachers")
def list_teachers(
    db: Session = Depends(get_db),
    _: dict = Depends(get_current_user),
):
    """列出所有教师（供课程/班级编辑选择）"""
    teachers = db.query(User).filter(User.role.in_(["teacher", "admin"])).all()
    return {"code": 0, "data": [
        {"id": t.id, "name": t.name, "email": t.email, "role": t.role}
        for t in teachers
    ]}


@router.get("/{user_id}")
def get_user_profile(user_id: str, db: Session = Depends(get_db)):
    """用户公开信息"""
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


@router.get("/{user_id}/profile")
def get_full_profile(user_id: str, db: Session = Depends(get_db)):
    """用户完整主页（含认知诊断+成就+徽章）"""
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        return {"code": 1004, "message": "用户不存在", "data": None}

    # 徽章
    user_badges = db.query(UserBadge).filter(UserBadge.user_id == user_id).all()
    badge_ids = [ub.badge_id for ub in user_badges]
    badges = db.query(Badge).filter(Badge.id.in_(badge_ids)).all() if badge_ids else []
    all_badges = db.query(Badge).all()

    # 认知诊断
    diagnoses = db.query(CognitiveDiagnosis).filter(
        CognitiveDiagnosis.user_id == user_id
    ).all()

    # 统计
    exercise_count = db.query(ExerciseAttempt).filter(
        ExerciseAttempt.user_id == user_id
    ).count()

    return {
        "code": 0,
        "data": {
            "user": {
                "id": u.id, "email": u.email, "name": u.name, "role": u.role,
                "lang": u.lang, "avatar_url": u.avatar_url, "bio": u.bio,
                "created_at": u.created_at.isoformat() if u.created_at else None,
            },
            "badges": {
                "earned": [
                    {"id": b.id, "name": b.name, "description": b.description,
                     "icon_url": b.icon_url, "category": b.category,
                     "unlocked_at": ub.unlocked_at.isoformat() if ub.unlocked_at else None}
                    for b in badges for ub in user_badges if ub.badge_id == b.id
                ],
                "all": [
                    {"id": b.id, "name": b.name, "description": b.description,
                     "icon_url": b.icon_url, "category": b.category}
                    for b in all_badges
                ],
            },
            "cognitive_diagnosis": [
                {
                    "id": d.id, "course_id": d.course_id,
                    "knowledge_point": d.knowledge_point,
                    "mastery_level": d.mastery_level,
                    "confidence": d.confidence,
                    "last_assessed_at": d.last_assessed_at.isoformat() if d.last_assessed_at else None,
                }
                for d in diagnoses
            ],
            "stats": {
                "total_exercises": exercise_count,
            },
        },
    }


@router.put("/me")
def update_profile(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """更新个人信息（占位）"""
    return {"code": 0, "message": "ok"}
