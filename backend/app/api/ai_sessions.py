"""
AI 多轮会话路由 — /api/v1/ai
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.database import get_db
from app.models import AISession, AIMessage, Section, Chapter, Course
from app.middleware.auth import get_current_user
from app.services.llm_service import chat_completion

router = APIRouter(prefix="/api/v1/ai", tags=["ai"])


# ── Schema ──

class CreateSessionBody(BaseModel):
    course_id: str = ""
    section_id: str = ""
    title: str = "新会话"


class UpdateSessionBody(BaseModel):
    title: str


class SendMessageBody(BaseModel):
    content: str
    quoted_text: str = ""
    section_id: str = ""


# ── 会话 CRUD ──

@router.post("/sessions")
def create_session(
    body: CreateSessionBody,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """创建新会话"""
    s = AISession(
        user_id=user["sub"],
        course_id=body.course_id or None,
        title=body.title or "新会话",
    )
    db.add(s)
    db.commit()
    db.refresh(s)
    return {"code": 0, "data": _session_out(s)}


@router.get("/sessions")
def list_sessions(
    course_id: str = "",
    search: str = "",
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """我的会话列表"""
    q = db.query(AISession).filter(AISession.user_id == user["sub"])
    if course_id:
        q = q.filter(AISession.course_id == course_id)
    if search:
        # 搜索会话标题 或 会话中的消息内容
        from sqlalchemy import or_
        matching_message_sids = db.query(AIMessage.session_id).filter(
            AIMessage.content.contains(search)
        ).distinct().all()
        msg_sid_set = {m[0] for m in matching_message_sids}
        q = q.filter(or_(
            AISession.title.contains(search),
            AISession.id.in_(msg_sid_set) if msg_sid_set else AISession.id == None,
        ))
    sessions = q.order_by(AISession.updated_at.desc()).all()
    return {"code": 0, "data": [_session_out(s) for s in sessions]}


@router.get("/sessions/{session_id}")
def get_session(
    session_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """会话详情 + 消息列表"""
    s = db.query(AISession).filter(
        AISession.id == session_id,
        AISession.user_id == user["sub"],
    ).first()
    if not s:
        return {"code": 1004, "message": "会话不存在", "data": None}

    messages = (
        db.query(AIMessage)
        .filter(AIMessage.session_id == session_id)
        .order_by(AIMessage.created_at)
        .all()
    )
    result = _session_out(s)
    result["messages"] = [
        {
            "id": m.id,
            "role": m.role,
            "content": m.content,
            "quoted_text": m.quoted_text,
            "upvotes": m.upvotes or 0,
            "downvotes": m.downvotes or 0,
            "created_at": m.created_at.isoformat() if m.created_at else None,
        }
        for m in messages
    ]
    return {"code": 0, "data": result}


@router.put("/sessions/{session_id}")
def update_session(
    session_id: str,
    body: UpdateSessionBody,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """重命名会话"""
    s = db.query(AISession).filter(
        AISession.id == session_id,
        AISession.user_id == user["sub"],
    ).first()
    if not s:
        return {"code": 1004, "message": "会话不存在", "data": None}
    s.title = body.title
    db.commit()
    return {"code": 0, "data": _session_out(s)}


@router.delete("/sessions/{session_id}")
def delete_session(
    session_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """删除会话（级联删除消息）"""
    s = db.query(AISession).filter(
        AISession.id == session_id,
        AISession.user_id == user["sub"],
    ).first()
    if not s:
        return {"code": 1004, "message": "会话不存在", "data": None}
    db.delete(s)
    db.commit()
    return {"code": 0, "message": "会话已删除"}


# ── 消息发送 ──

@router.post("/sessions/{session_id}/messages")
async def send_message(
    session_id: str,
    body: SendMessageBody,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """发送消息并获取 AI 回复"""
    s = db.query(AISession).filter(
        AISession.id == session_id,
        AISession.user_id == user["sub"],
    ).first()
    if not s:
        return {"code": 1004, "message": "会话不存在", "data": None}

    # 1. 保存用户消息
    user_msg = AIMessage(
        session_id=session_id,
        role="user",
        content=body.content,
        quoted_text=body.quoted_text or None,
    )
    db.add(user_msg)
    db.flush()

    # 如果这是第一条消息，自动用问题内容命名会话
    msg_count = db.query(AIMessage).filter(
        AIMessage.session_id == session_id
    ).count()
    if msg_count == 1:
        auto_title = body.content.strip()[:40]
        if len(body.content.strip()) > 40:
            auto_title += "..."
        s.title = auto_title

    # 2. 获取章节上下文
    section_content = ""
    chapter_title = ""
    course_title = ""
    section_id = body.section_id

    if section_id:
        section = db.query(Section).filter(Section.id == section_id).first()
        if section:
            section_content = str(section.content) if section.content else ""
            chapter = db.query(Chapter).filter(Chapter.id == section.chapter_id).first()
            if chapter:
                chapter_title = chapter.title
                course = db.query(Course).filter(Course.id == chapter.course_id).first()
                if course:
                    course_title = course.title

    # 3. 构建 messages 数组（历史 + 新消息）
    history = (
        db.query(AIMessage)
        .filter(AIMessage.session_id == session_id)
        .order_by(AIMessage.created_at)
        .all()
    )

    llm_messages = []

    # System prompt
    system_content = f"""你是"{course_title}"课程中"{chapter_title}"章节的 AI 助教。
请仅根据课程内容和相关数学/计算机科学知识回答学生的问题。
如果问题与课程内容完全无关，请礼貌地说明你只能回答与课程相关的问题。

当前章节内容概要：
{section_content[:3000] if section_content else "无特定章节上下文"}"""
    llm_messages.append({"role": "system", "content": system_content})

    # 历史消息（最多 20 轮）
    for m in history[-40:]:  # 40条 = 20轮对话
        llm_messages.append({"role": m.role, "content": m.content})

    # 4. 调用 LLM
    try:
        model = "gpt-4o"
        import httpx
        from app.config import settings
        api_key = settings.LLM_API_KEY
        if api_key:
            url = f"{settings.LLM_BASE_URL}/chat/completions"
            model = settings.LLM_MODEL or model
            async with httpx.AsyncClient(trust_env=False) as client:
                resp = await client.post(
                    url,
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": model,
                        "messages": llm_messages,
                        "temperature": 0.7,
                        "max_tokens": 1024,
                    },
                    timeout=60.0,
                )
                data = resp.json()
                ai_reply = data["choices"][0]["message"]["content"]
        else:
            ai_reply = "您好！AI 服务尚未配置 API Key。请在管理员后台配置 LLM API Key 以启用 AI 答疑功能。"
    except Exception as e:
        ai_reply = f"AI 服务暂时不可用：{str(e)}"

    # 5. 保存 AI 回复
    ai_msg = AIMessage(
        session_id=session_id,
        role="assistant",
        content=ai_reply,
    )
    db.add(ai_msg)

    # 6. 更新会话时间
    s.title = s.title  # trigger onupdate
    db.commit()
    db.refresh(ai_msg)

    return {"code": 0, "data": {
        "user_message": {
            "id": user_msg.id,
            "role": "user",
            "content": user_msg.content,
            "quoted_text": user_msg.quoted_text,
            "upvotes": 0,
            "downvotes": 0,
            "created_at": user_msg.created_at.isoformat() if user_msg.created_at else None,
        },
        "assistant_message": {
            "id": ai_msg.id,
            "role": "assistant",
            "content": ai_msg.content,
            "upvotes": 0,
            "downvotes": 0,
            "created_at": ai_msg.created_at.isoformat() if ai_msg.created_at else None,
        },
    }}


# ── 消息投票 ──

class VoteBody(BaseModel):
    vote: str = "up"  # "up" or "down"

@router.post("/messages/{message_id}/vote")
def vote_message(
    message_id: str,
    body: VoteBody,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """对 AI 消息点赞/点踩"""
    msg = db.query(AIMessage).filter(AIMessage.id == message_id).first()
    if not msg:
        return {"code": 1004, "message": "消息不存在", "data": None}
    if msg.role != "assistant":
        return {"code": 1001, "message": "只能对 AI 回答投票", "data": None}

    if body.vote == "up":
        msg.upvotes = (msg.upvotes or 0) + 1
    else:
        msg.downvotes = (msg.downvotes or 0) + 1
    db.commit()
    return {"code": 0, "data": {"upvotes": msg.upvotes, "downvotes": msg.downvotes}}


def _session_out(s: AISession) -> dict:
    return {
        "id": s.id,
        "user_id": s.user_id,
        "course_id": s.course_id,
        "title": s.title,
        "created_at": s.created_at.isoformat() if s.created_at else None,
        "updated_at": s.updated_at.isoformat() if s.updated_at else None,
    }
