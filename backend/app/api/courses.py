"""
课程路由 — /api/v1/courses
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Course, Chapter, Section, User, CourseTeacher
from app.schemas import CourseCreate, CourseUpdate, ChapterCreate, SectionCreate, CourseTeachersUpdate
from app.middleware.auth import get_current_user, require_role

router = APIRouter(prefix="/api/v1/courses", tags=["courses"])


def _course_out(course, chapter_count: int = 0) -> dict:
    return {
        "id": course.id,
        "title": course.title,
        "description": course.description,
        "teacher_id": course.teacher_id,
        "cover_url": course.cover_url,
        "status": course.status,
        "enable_lean_prover": course.enable_lean_prover,
        "lean_prover_placement": course.lean_prover_placement,
        "chapter_count": chapter_count,
        "created_at": course.created_at.isoformat() if course.created_at else None,
        "updated_at": course.updated_at.isoformat() if course.updated_at else None,
    }


# ── 课程 CRUD ──

@router.get("/")
def list_courses(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    search: str = "",
    status: str = "",
    db: Session = Depends(get_db),
    _: dict = Depends(get_current_user),
):
    """课程列表（分页+搜索+状态筛选）"""
    q = db.query(Course)
    if status in ("draft", "published", "archived"):
        q = q.filter(Course.status == status)
    if search:
        q = q.filter(Course.title.contains(search) | Course.description.contains(search))
    total = q.count()
    courses = q.order_by(Course.created_at.desc()).offset((page - 1) * size).limit(size).all()

    result = []
    for c in courses:
        ch_count = db.query(Chapter).filter(Chapter.course_id == c.id).count()
        teacher = db.query(User).filter(User.id == c.teacher_id).first()
        item = _course_out(c, chapter_count=ch_count)
        item["teacher_name"] = teacher.name if teacher else ""
        result.append(item)

    return {
        "code": 0,
        "data": result,
        "pagination": {"page": page, "size": size, "total": total},
    }


@router.get("/{course_id}")
def get_course(
    course_id: str,
    db: Session = Depends(get_db),
    _: dict = Depends(get_current_user),
):
    """课程详情+章节大纲"""
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        return {"code": 1004, "message": "课程不存在", "data": None}

    chapters = (
        db.query(Chapter)
        .filter(Chapter.course_id == course_id)
        .order_by(Chapter.sort_order)
        .all()
    )
    chapter_list = []
    for ch in chapters:
        sections = (
            db.query(Section)
            .filter(Section.chapter_id == ch.id)
            .order_by(Section.sort_order)
            .all()
        )
        chapter_list.append({
            "id": ch.id,
            "course_id": ch.course_id,
            "title": ch.title,
            "sort_order": ch.sort_order,
            "created_at": ch.created_at.isoformat() if ch.created_at else None,
            "sections": [
                {
                    "id": s.id,
                    "chapter_id": s.chapter_id,
                    "title": s.title,
                    "content": s.content,
                    "content_type": s.content_type,
                    "sort_order": s.sort_order,
                }
                for s in sections
            ],
        })

    ch_count = db.query(Chapter).filter(Chapter.course_id == course_id).count()
    teacher = db.query(User).filter(User.id == course.teacher_id).first()
    result = {**_course_out(course, chapter_count=ch_count), "chapters": chapter_list}
    result["teacher_name"] = teacher.name if teacher else ""
    return {
        "code": 0,
        "data": result,
    }


@router.post("/")
def create_course(
    body: CourseCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("teacher", "admin")),
):
    """创建课程"""
    course = Course(
        title=body.title,
        description=body.description,
        cover_url=body.cover_url,
        teacher_id=user["sub"],
        status=body.status or "draft",
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    return {"code": 0, "message": "课程创建成功", "data": _course_out(course)}


@router.put("/{course_id}")
def update_course(
    course_id: str,
    body: CourseUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("teacher", "admin")),
):
    """更新课程"""
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        return {"code": 1004, "message": "课程不存在", "data": None}

    if body.title is not None:
        course.title = body.title
    if body.description is not None:
        course.description = body.description
    if body.cover_url is not None:
        course.cover_url = body.cover_url
    if body.status is not None:
        course.status = body.status
    if body.enable_lean_prover is not None:
        course.enable_lean_prover = body.enable_lean_prover
    if body.lean_prover_placement is not None:
        course.lean_prover_placement = body.lean_prover_placement

    db.commit()
    db.refresh(course)
    ch_count = db.query(Chapter).filter(Chapter.course_id == course.id).count()
    return {"code": 0, "message": "课程更新成功", "data": _course_out(course, chapter_count=ch_count)}


@router.delete("/{course_id}")
def delete_course(
    course_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("admin")),
):
    """删除课程（级联删除章节/段落 — 由 DB foreign key ON DELETE CASCADE 处理）"""
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        return {"code": 1004, "message": "课程不存在", "data": None}

    db.delete(course)
    db.commit()
    return {"code": 0, "message": "课程已删除"}


# ── 章节 CRUD ──

@router.get("/{course_id}/chapters")
def list_chapters(
    course_id: str,
    db: Session = Depends(get_db),
    _: dict = Depends(get_current_user),
):
    """章节列表"""
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        return {"code": 1004, "message": "课程不存在", "data": None}

    chapters = (
        db.query(Chapter)
        .filter(Chapter.course_id == course_id)
        .order_by(Chapter.sort_order)
        .all()
    )
    return {
        "code": 0,
        "data": [
            {
                "id": ch.id,
                "course_id": ch.course_id,
                "title": ch.title,
                "sort_order": ch.sort_order,
                "created_at": ch.created_at.isoformat() if ch.created_at else None,
            }
            for ch in chapters
        ],
    }


@router.post("/{course_id}/chapters")
def add_chapter(
    course_id: str,
    body: ChapterCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("teacher", "admin")),
):
    """添加章节"""
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        return {"code": 1004, "message": "课程不存在", "data": None}

    chapter = Chapter(
        course_id=course_id,
        title=body.title,
        sort_order=body.sort_order,
    )
    db.add(chapter)
    db.commit()
    db.refresh(chapter)
    return {
        "code": 0,
        "message": "章节添加成功",
        "data": {
            "id": chapter.id,
            "course_id": chapter.course_id,
            "title": chapter.title,
            "sort_order": chapter.sort_order,
        },
    }


@router.put("/chapters/{chapter_id}")
def update_chapter(
    chapter_id: str,
    body: ChapterCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("teacher", "admin")),
):
    """编辑章节"""
    chapter = db.query(Chapter).filter(Chapter.id == chapter_id).first()
    if not chapter:
        return {"code": 1004, "message": "章节不存在", "data": None}

    chapter.title = body.title
    chapter.sort_order = body.sort_order
    db.commit()
    db.refresh(chapter)
    return {"code": 0, "message": "章节更新成功", "data": {"id": chapter.id, "title": chapter.title}}


@router.delete("/chapters/{chapter_id}")
def delete_chapter(
    chapter_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("teacher", "admin")),
):
    """删除章节"""
    chapter = db.query(Chapter).filter(Chapter.id == chapter_id).first()
    if not chapter:
        return {"code": 1004, "message": "章节不存在", "data": None}

    db.delete(chapter)
    db.commit()
    return {"code": 0, "message": "章节已删除"}


# ── 段落 CRUD ──

@router.get("/chapters/{chapter_id}/sections")
def list_sections(
    chapter_id: str,
    db: Session = Depends(get_db),
    _: dict = Depends(get_current_user),
):
    """段落列表"""
    sections = (
        db.query(Section)
        .filter(Section.chapter_id == chapter_id)
        .order_by(Section.sort_order)
        .all()
    )
    return {
        "code": 0,
        "data": [
            {
                "id": s.id,
                "chapter_id": s.chapter_id,
                "title": s.title,
                "content": s.content,
                "content_type": s.content_type,
                "sort_order": s.sort_order,
            }
            for s in sections
        ],
    }


@router.post("/chapters/{chapter_id}/sections")
def add_section(
    chapter_id: str,
    body: SectionCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("teacher", "admin")),
):
    """添加段落"""
    chapter = db.query(Chapter).filter(Chapter.id == chapter_id).first()
    if not chapter:
        return {"code": 1004, "message": "章节不存在", "data": None}

    section = Section(
        chapter_id=chapter_id,
        title=body.title,
        content=body.content,
        content_type=body.content_type,
        sort_order=body.sort_order,
    )
    db.add(section)
    db.commit()
    db.refresh(section)
    return {
        "code": 0,
        "message": "段落添加成功",
        "data": {
            "id": section.id,
            "chapter_id": section.chapter_id,
            "title": section.title,
        },
    }


@router.put("/sections/{section_id}")
def update_section(
    section_id: str,
    body: SectionCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("teacher", "admin")),
):
    """编辑段落"""
    section = db.query(Section).filter(Section.id == section_id).first()
    if not section:
        return {"code": 1004, "message": "段落不存在", "data": None}

    section.title = body.title
    section.content = body.content
    section.content_type = body.content_type
    section.sort_order = body.sort_order
    db.commit()
    db.refresh(section)
    return {"code": 0, "message": "段落更新成功", "data": {"id": section.id, "title": section.title}}


@router.delete("/sections/{section_id}")
def delete_section(
    section_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("teacher", "admin")),
):
    """删除段落"""
    section = db.query(Section).filter(Section.id == section_id).first()
    if not section:
        return {"code": 1004, "message": "段落不存在", "data": None}

    db.delete(section)
    db.commit()
    return {"code": 0, "message": "段落已删除"}


# ── 知识图谱（占位） ──

@router.get("/{course_id}/knowledge-graph")
def get_knowledge_graph(
    course_id: str,
    db: Session = Depends(get_db),
    _: dict = Depends(get_current_user),
):
    """课程全局知识图谱"""
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        return {"code": 1004, "message": "课程不存在", "data": None}
    return {"code": 0, "data": {"nodes": [], "edges": []}}


@router.post("/{course_id}/generate-knowledge-graph")
def generate_knowledge_graph(
    course_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("teacher", "admin")),
):
    """AI 生成知识图谱"""
    return {"code": 0, "message": "知识图谱生成已提交", "data": None}


# ── 课程授权教师 ──

@router.get("/{course_id}/teachers")
def get_course_teachers(
    course_id: str,
    db: Session = Depends(get_db),
    _: dict = Depends(get_current_user),
):
    """获取课程授权的教师列表"""
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        return {"code": 1004, "message": "课程不存在", "data": None}

    cts = db.query(CourseTeacher).filter(CourseTeacher.course_id == course_id).all()
    teacher_ids = [ct.teacher_id for ct in cts]
    teachers = db.query(User).filter(User.id.in_(teacher_ids)).all() if teacher_ids else []

    return {"code": 0, "data": [
        {"id": t.id, "name": t.name, "email": t.email}
        for t in teachers
    ]}


@router.put("/{course_id}/teachers")
def update_course_teachers(
    course_id: str,
    body: CourseTeachersUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("admin")),
):
    """管理员设置课程授权教师（全量替换）"""
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        return {"code": 1004, "message": "课程不存在", "data": None}

    # 删除旧的
    db.query(CourseTeacher).filter(CourseTeacher.course_id == course_id).delete()
    # 写入新的
    for tid in body.teacher_ids:
        ct = CourseTeacher(course_id=course_id, teacher_id=tid)
        db.add(ct)
    db.commit()

    return {"code": 0, "message": "课程教师已更新"}
