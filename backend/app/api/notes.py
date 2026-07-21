"""
笔记路由 — /api/v1/notes
"""
from fastapi import APIRouter, Depends
from app.schemas import NoteCreate, NoteUpdate
from app.middleware.auth import get_current_user

router = APIRouter(prefix="/api/v1/notes", tags=["notes"])


@router.get("/")
def list_notes(page: int = 1, size: int = 20, search: str = "", tag: str = "", user: dict = Depends(get_current_user)):
    """我的笔记（搜索+标签+分页）"""
    pass


@router.post("/")
def create_note(body: NoteCreate, user: dict = Depends(get_current_user)):
    """创建笔记（含摘录）"""
    pass


@router.put("/{note_id}")
def update_note(note_id: str, body: NoteUpdate, user: dict = Depends(get_current_user)):
    """编辑笔记"""
    pass


@router.delete("/{note_id}")
def delete_note(note_id: str, user: dict = Depends(get_current_user)):
    """删除笔记"""
    pass


@router.get("/{note_id}")
def get_note(note_id: str, user: dict = Depends(get_current_user)):
    """笔记详情+来源段落"""
    pass
