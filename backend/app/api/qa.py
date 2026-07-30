"""
问答路由 — /api/v1/qa
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from pydantic import BaseModel
from app.database import get_db
from app.models import Question, Answer, Section, Chapter, Course, User, ClassTeacher
from app.middleware.auth import get_current_user, require_role
from app.services.llm_service import chat_completion

router = APIRouter(prefix="/api/v1/qa", tags=["qa"])


# ── Schema ──

class QuestionCreateBody(BaseModel):
    section_id: str
    title: str
    content: str
    quoted_text: str = ""
    class_id: str = ""


class AnswerCreateBody(BaseModel):
    content: str


class AIAskBody(BaseModel):
    section_id: str
    question: str
    quoted_text: str = ""
    class_id: str = ""


# ── 创建问题 ──

@router.post("/questions")
def create_question(
    body: QuestionCreateBody,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """学生提问（向教师）"""
    q = Question(
        asker_id=user["sub"],
        section_id=body.section_id,
        title=body.title,
        content=body.content,
        type="teacher",
        status="open",
        class_id=body.class_id or None,
    )
    db.add(q)
    db.commit()
    db.refresh(q)

    return {"code": 0, "message": "问题已提交", "data": {
        "id": q.id, "title": q.title, "content": q.content,
        "type": q.type, "status": q.status,
        "created_at": q.created_at.isoformat() if q.created_at else None,
    }}


# ── 问题列表 ──

@router.get("/questions")
def list_questions(
    section_id: str = "",
    course_id: str = "",
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """我的问题列表（可按章节/课程筛选）"""
    q = db.query(Question)
    role = user.get("role", "student")
    if role == "student":
        q = q.filter(Question.asker_id == user["sub"])
    elif role == "teacher":
        # 查该教师管理的班级，同时能看到未分类的问题
        ct_classes = db.query(ClassTeacher.class_id).filter(
            ClassTeacher.teacher_id == user["sub"]
        ).all()
        class_ids = [c[0] for c in ct_classes]
        if class_ids:
            q = q.filter(or_(
                Question.class_id.in_(class_ids),
                Question.class_id == None,
            ))
        # class_ids 为空时不过滤，教师能看到所有无班级的问题
    # admin: 不加过滤

    if section_id:
        q = q.filter(Question.section_id == section_id)
    elif course_id:
        # 通过 section → chapter → course 关联
        sections = db.query(Section.id).filter(
            Section.chapter_id.in_(
                db.query(Chapter.id).filter(Chapter.course_id == course_id)
            )
        ).all()
        section_ids = [s[0] for s in sections]
        if section_ids:
            q = q.filter(Question.section_id.in_(section_ids))

    total = q.count()
    questions = q.order_by(Question.created_at.desc()).offset((page - 1) * size).limit(size).all()

    result = []
    for qq in questions:
        asker = db.query(User).filter(User.id == qq.asker_id).first()
        section = db.query(Section).filter(Section.id == qq.section_id).first() if qq.section_id else None
        chapter = None
        course = None
        if section:
            chapter = db.query(Chapter).filter(Chapter.id == section.chapter_id).first()
            if chapter:
                course = db.query(Course).filter(Course.id == chapter.course_id).first()

        # count answers
        answer_count = db.query(Answer).filter(Answer.question_id == qq.id).count()

        result.append({
            "id": qq.id,
            "title": qq.title,
            "content": qq.content,
            "type": qq.type,
            "status": qq.status,
            "class_id": qq.class_id,
            "asker_name": asker.name if asker else "",
            "section_title": section.title if section else "",
            "chapter_title": chapter.title if chapter else "",
            "course_title": course.title if course else "",
            "course_id": course.id if course else "",
            "answer_count": answer_count,
            "created_at": qq.created_at.isoformat() if qq.created_at else None,
        })

    return {"code": 0, "data": result, "pagination": {"page": page, "size": size, "total": total}}


# ── 问题详情 ──

@router.get("/questions/{question_id}")
def get_question(
    question_id: str,
    db: Session = Depends(get_db),
    _: dict = Depends(get_current_user),
):
    """问题详情 + 所有回答"""
    qq = db.query(Question).filter(Question.id == question_id).first()
    if not qq:
        return {"code": 1004, "message": "问题不存在", "data": None}

    asker = db.query(User).filter(User.id == qq.asker_id).first()
    answers = db.query(Answer).filter(Answer.question_id == question_id).order_by(Answer.created_at).all()

    answer_list = []
    for a in answers:
        answerer = db.query(User).filter(User.id == a.answerer_id).first() if a.answerer_id else None
        answer_list.append({
            "id": a.id,
            "content": a.content,
            "is_ai_generated": a.is_ai_generated,
            "answerer_name": answerer.name if answerer else ("AI" if a.is_ai_generated else ""),
            "created_at": a.created_at.isoformat() if a.created_at else None,
        })

    return {"code": 0, "data": {
        "id": qq.id, "title": qq.title, "content": qq.content,
        "type": qq.type, "status": qq.status,
        "asker_name": asker.name if asker else "",
        "created_at": qq.created_at.isoformat() if qq.created_at else None,
        "answers": answer_list,
    }}


# ── 教师回答 ──

@router.post("/questions/{question_id}/answers")
def add_answer(
    question_id: str,
    body: AnswerCreateBody,
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("teacher", "admin")),
):
    """教师回答"""
    qq = db.query(Question).filter(Question.id == question_id).first()
    if not qq:
        return {"code": 1004, "message": "问题不存在", "data": None}

    a = Answer(
        question_id=question_id,
        answerer_id=user["sub"],
        content=body.content,
        is_ai_generated=False,
    )
    db.add(a)
    qq.status = "answered"
    db.commit()
    db.refresh(a)

    return {"code": 0, "message": "回答已提交", "data": {
        "id": a.id, "content": a.content,
        "created_at": a.created_at.isoformat() if a.created_at else None,
    }}


# ── 追问 ──

@router.post("/questions/{question_id}/follow-up")
def follow_up(
    question_id: str,
    body: AnswerCreateBody,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """追问（学生）"""
    qq = db.query(Question).filter(Question.id == question_id).first()
    if not qq:
        return {"code": 1004, "message": "问题不存在", "data": None}

    a = Answer(
        question_id=question_id,
        answerer_id=user["sub"],
        content=body.content,
        is_follow_up=True,
    )
    db.add(a)
    if qq.status == "resolved":
        qq.status = "answered"
    db.commit()
    db.refresh(a)

    return {"code": 0, "message": "追问已提交", "data": {"id": a.id}}


# ── AI 提问 ──

@router.post("/ai/ask")
async def ai_ask(
    body: AIAskBody,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """AI 答疑：检索课程上下文 + LLM 回答，保存问答记录"""
    # 获取章节上下文
    section = db.query(Section).filter(Section.id == body.section_id).first()
    chapter_title = ""
    course_title = ""
    section_content = ""

    if section:
        section_content = str(section.content) if section.content else ""
        chapter = db.query(Chapter).filter(Chapter.id == section.chapter_id).first()
        if chapter:
            chapter_title = chapter.title
            course = db.query(Course).filter(Course.id == chapter.course_id).first()
            if course:
                course_title = course.title

    # 构建 system prompt
    quoted_block = f"\n\n学生引用的原文：\n> {body.quoted_text}" if body.quoted_text else ""

    system_prompt = f"""你是"{course_title}"课程中"{chapter_title}"章节的 AI 助教。
请仅根据课程内容和相关数学/计算机科学知识回答学生的问题。
如果问题与课程内容完全无关，请礼貌地说明你只能回答与课程相关的问题。

当前章节内容概要：
{section_content[:3000]}"""

    user_prompt = f"学生的问题：{body.question}{quoted_block}"

    try:
        ai_reply = await chat_completion(system_prompt, user_prompt)
    except Exception as e:
        ai_reply = f"AI 服务暂时不可用：{str(e)}"

    # 保存问题
    q = Question(
        asker_id=user["sub"],
        section_id=body.section_id,
        title=body.question[:80],
        content=body.question + (f"\n\n> {body.quoted_text}" if body.quoted_text else ""),
        type="ai",
        status="answered",
        class_id=body.class_id if hasattr(body, 'class_id') and body.class_id else None,
    )
    db.add(q)
    db.flush()

    # 保存 AI 回答
    a = Answer(
        question_id=q.id,
        answerer_id=None,
        content=ai_reply,
        is_ai_generated=True,
    )
    db.add(a)
    db.commit()

    return {"code": 0, "data": {
        "question_id": q.id,
        "question": q.content,
        "answer": ai_reply,
        "created_at": q.created_at.isoformat() if q.created_at else None,
    }}
