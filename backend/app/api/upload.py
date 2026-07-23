"""
文件上传路由
"""
import os
import uuid
from fastapi import APIRouter, UploadFile, File, Depends
from app.middleware.auth import require_role

router = APIRouter(prefix="/api/v1/upload", tags=["upload"])

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads")
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg"}


@router.post("/image")
async def upload_image(
    file: UploadFile = File(...),
    user: dict = Depends(require_role("teacher", "admin")),
):
    """上传图片，返回访问URL"""
    ext = os.path.splitext(file.filename or "image.png")[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        return {"code": 1001, "message": f"不支持的文件类型: {ext}", "data": None}

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)

    content = await file.read()
    with open(filepath, "wb") as f:
        f.write(content)

    url = f"/uploads/{filename}"
    return {"code": 0, "message": "上传成功", "data": {"url": url}}
