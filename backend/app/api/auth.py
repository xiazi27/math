"""
认证路由 — /api/v1/auth
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import RegisterRequest, LoginRequest, TokenResponse, UserOut
from app.middleware.auth import get_current_user
from app.services import auth_service

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


@router.post("/register")
def register(body: RegisterRequest, db: Session = Depends(get_db)):
    """用户注册"""
    user = auth_service.register_user(db, body.name, body.email, body.password)
    if not user:
        raise HTTPException(status_code=400, detail="邮箱已注册")
    return {"code": 0, "message": "注册成功", "data": {"id": user.id}}


@router.post("/login")
def login(body: LoginRequest, db: Session = Depends(get_db)):
    """用户登录 → 返回 JWT"""
    result = auth_service.login_user(db, body.email, body.password)
    if not result:
        raise HTTPException(status_code=401, detail="邮箱或密码错误")
    return {"code": 0, "message": "ok", "data": result}


@router.post("/refresh")
def refresh_token(user: dict = Depends(get_current_user)):
    """刷新 token"""
    token = auth_service.create_access_token(user["sub"], user["role"])
    return {"code": 0, "data": {"access_token": token, "token_type": "bearer"}}


@router.get("/me")
def get_me(user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """当前用户信息"""
    u = auth_service.get_current_user(db, user["sub"])
    if not u:
        raise HTTPException(status_code=404, detail="用户不存在")
    return {
        "code": 0,
        "data": {
            "id": u.id,
            "email": u.email,
            "name": u.name,
            "role": u.role,
            "lang": u.lang,
            "avatar_url": u.avatar_url,
            "bio": u.bio,
        },
    }
