"""
数学类交互式学习平台 — FastAPI 入口
"""
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.database import engine, Base, SessionLocal
from app.models import User
from app.services.auth_service import hash_password

# — 自动建表 —
Base.metadata.create_all(bind=engine)

# — 种子用户（首次启动） —
def seed_users():
    db = SessionLocal()
    try:
        if db.query(User).count() == 0:
            db.add_all([
                User(email="zhangsan@example.com", password_hash=hash_password("password"), name="张三", role="student"),
                User(email="li@example.com", password_hash=hash_password("password"), name="李教授", role="teacher"),
                User(email="wang@example.com", password_hash=hash_password("password"), name="王管理员", role="admin"),
            ])
            db.commit()
            print("--- Seeded 3 demo users ---")
    finally:
        db.close()

seed_users()

# — 创建应用 —
app = FastAPI(
    title="Interactive Math Learning Platform",
    description="数学类课程交互式学习平台 API",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:80"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# — 注册路由 —
from app.api import auth, users, courses, notes, qa, exercises, test_papers, code_labs, lean, badges, classes, admin, upload, ai_sessions

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(courses.router)
app.include_router(notes.router)
app.include_router(qa.router)
app.include_router(exercises.router)
app.include_router(test_papers.router)
app.include_router(code_labs.router)
app.include_router(lean.router)
app.include_router(badges.router)
app.include_router(classes.router)
app.include_router(admin.router)
app.include_router(upload.router)
app.include_router(ai_sessions.router)

# — 静态文件（上传的图片） —
uploads_dir = os.path.join(os.path.dirname(__file__), "..", "uploads")
os.makedirs(uploads_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")


@app.get("/")
def root():
    return {"message": "Interactive Math Learning Platform API", "version": "0.1.0"}


@app.get("/health")
def health():
    return {"status": "ok"}
