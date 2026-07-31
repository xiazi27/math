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


# ── 知识图谱 ──

@router.get("/{course_id}/knowledge-graph")
def get_knowledge_graph(
    course_id: str,
    db: Session = Depends(get_db),
    _: dict = Depends(get_current_user),
):
    """课程全局知识图谱 — 聚合所有章节段落的知识点"""
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        return {"code": 1004, "message": "课程不存在", "data": None}

    chapters = db.query(Chapter).filter(Chapter.course_id == course_id).all()
    all_nodes = []
    all_edges = []
    seen_node_ids = set()

    # 构建索引：chapterIndex → chapter, sectionIndex → section
    ch_list = sorted(chapters, key=lambda c: c.sort_order)
    ch_sections = {}
    for ci, ch in enumerate(ch_list):
        secs = db.query(Section).filter(Section.chapter_id == ch.id).order_by(Section.sort_order).all()
        ch_sections[ci] = secs

    for ch in chapters:
        sections = db.query(Section).filter(Section.chapter_id == ch.id).all()
        for s in sections:
            snodes = s.knowledge_graph_nodes or []
            sedges = s.knowledge_graph_edges or []
            for n in snodes:
                if n.get("id") and n["id"] not in seen_node_ids:
                    seen_node_ids.add(n["id"])
                    # 解析 chapterIndex/sectionIndex → 实际 ID
                    ci = n.get("chapterIndex", 0)
                    si = n.get("sectionIndex", 0)
                    secs = ch_sections.get(ci, [])
                    if si < len(secs):
                        n["chapterId"] = secs[si].chapter_id
                        n["sectionId"] = secs[si].id
                    all_nodes.append(n)
            for e in sedges:
                all_edges.append(e)

    return {"code": 0, "data": {"nodes": all_nodes, "edges": all_edges}}


@router.put("/{course_id}/knowledge-graph")
def update_knowledge_graph(
    course_id: str,
    body: dict,
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("teacher", "admin")),
):
    """手动更新知识图谱 JSON 源码"""
    import json
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        return {"code": 1004, "message": "课程不存在", "data": None}

    raw_nodes = body.get("nodes", [])
    raw_edges = body.get("edges", [])

    # 清除旧数据
    chapters = db.query(Chapter).filter(Chapter.course_id == course_id).all()
    for ch in chapters:
        sections = db.query(Section).filter(Section.chapter_id == ch.id).all()
        for s in sections:
            s.knowledge_graph_nodes = None
            s.knowledge_graph_edges = None

    # 分配节点到 section
    for node in raw_nodes:
        ci = node.get("chapterIndex", 0)
        si = node.get("sectionIndex", 0)
        if ci < len(chapters):
            ch = chapters[ci]
        elif chapters:
            ch = chapters[0]
        else:
            continue
        secs = db.query(Section).filter(Section.chapter_id == ch.id).order_by(Section.sort_order).all()
        if si < len(secs):
            section = secs[si]
        elif secs:
            section = secs[0]
        else:
            continue
        existing = section.knowledge_graph_nodes or []
        existing.append(node)
        section.knowledge_graph_nodes = existing

    # 边存到第一个 section
    if chapters and raw_edges:
        first_s = db.query(Section).filter(Section.chapter_id == chapters[0].id).order_by(Section.sort_order).first()
        if first_s:
            first_s.knowledge_graph_edges = raw_edges

    db.commit()
    return {"code": 0, "message": f"知识图谱已更新：{len(raw_nodes)} 节点, {len(raw_edges)} 边"}


@router.post("/{course_id}/generate-knowledge-graph")
async def generate_knowledge_graph(
    course_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("teacher", "admin")),
):
    """AI 生成知识图谱 — 以三元组形式提取细粒度知识点及多维关系"""
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        return {"code": 1004, "message": "课程不存在", "data": None}

    chapters = db.query(Chapter).filter(Chapter.course_id == course_id).order_by(Chapter.sort_order).all()
    if not chapters:
        return {"code": 1001, "message": "课程无章节内容", "data": None}

    # 收集所有章节内容
    course_text_parts = []
    ch_index = []
    for i, ch in enumerate(chapters):
        sections = db.query(Section).filter(Section.chapter_id == ch.id).order_by(Section.sort_order).all()
        for j, s in enumerate(sections):
            content = s.content
            if isinstance(content, dict):
                content = content.get("text", "") or str(content)
            content = str(content)[:1500]
            course_text_parts.append(f"[{i}.{j}] {ch.title} / {s.title}\n{content}")
            ch_index.append({"chapterIndex": i, "sectionIndex": j, "chapterId": ch.id, "sectionId": s.id})

    full_text = "\n\n".join(course_text_parts)[:15000]

    prompt = f"""你是课程知识图谱专家。请仔细分析以下课程内容，以三元组 (subject → predicate → object) 的形式提取知识图谱。

三元组类型（predicate）：

1. **先修于** — A 是学习 B 之前必须掌握的（A → 先修于 → B，即 A 是 B 的前置，学习顺序 A 在 B 前）
2. **包含** — A 是父知识点，B 是它包含的子知识点（A → 包含 → B）
3. **用于** — A 这个方法/概念用于解决 B 这个应用问题（A → 用于 → B）
4. **相关** — A 和 B 是并列的相关概念（A → 相关 → B）

对每个知识点，额外用元属性三元组描述：
5. **类型** — 知识点名 → 类型 → concept/theorem/method/application
6. **难度** — 知识点名 → 难度 → beginner/intermediate/advanced
7. **描述** — 知识点名 → 描述 → 一句话说明（不超过30字）
8. **章节** — 知识点名 → 属于 → [章节编号如0.0, 1.2等]

知识点要拆分得足够细，每个独立的概念/定理/方法/操作都要单独提取，不要合并。
比如"JAX框架"要拆成 jit编译 / vmap / grad自动微分 / 随机数控制 等。

请严格返回 JSON，格式如下：
{{
  "triples": [
    {{"subject": "向量化编程", "predicate": "先修于", "object": "NumPy数组计算"}},
    {{"subject": "数组计算", "predicate": "包含", "object": "广播机制"}},
    {{"subject": "广播机制", "predicate": "用于", "object": "批处理加速"}},
    {{"subject": "矩阵乘法", "predicate": "相关", "object": "向量内积"}},
    {{"subject": "向量化编程", "predicate": "类型", "object": "concept"}},
    {{"subject": "向量化编程", "predicate": "难度", "object": "beginner"}},
    {{"subject": "向量化编程", "predicate": "描述", "object": "用数组运算替代显式循环的编程范式"}},
    {{"subject": "向量化编程", "predicate": "属于", "object": "0.1"}}
  ]
}}

课程内容：
{full_text}

请只返回 JSON，不要包含其他文字。"""

    # 调用 LLM
    try:
        import httpx
        from app.config import settings
        api_key = settings.LLM_API_KEY
        if not api_key:
            return {"code": 1001, "message": "AI 服务未配置 API Key", "data": None}

        url = f"{settings.LLM_BASE_URL}/chat/completions"
        model = settings.LLM_MODEL or "gpt-4o"
        async with httpx.AsyncClient(trust_env=False) as client:
            resp = await client.post(
                url,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": "你是课程知识图谱专家。请严格返回 JSON 格式的三元组。"},
                        {"role": "user", "content": prompt},
                    ],
                    "temperature": 0.3,
                    "max_tokens": 8192,
                },
                timeout=180.0,
            )
            data = resp.json()
            reply = data["choices"][0]["message"]["content"]
    except Exception as e:
        return {"code": 1001, "message": f"AI 调用失败: {str(e)}", "data": None}

    # 解析 JSON
    import json
    try:
        # 找到第一个 { 和最后一个 }
        start = reply.find('{')
        end = reply.rfind('}')
        if start >= 0 and end > start:
            reply = reply[start:end+1]
        graph = json.loads(reply)
        triples = graph.get("triples", [])
        if not triples:
            return {"code": 1001, "message": "AI 未提取到三元组", "data": None}
    except Exception as e:
        return {"code": 1001, "message": f"JSON 解析失败: {str(e)[:100]}", "data": None}

    # —— 三元组 → 节点 + 边 ——
    node_map = {}  # name → { id, name, type, difficulty, description, chapterIndex, sectionIndex }
    edges = []
    node_counter = [0]

    def get_or_create_node(name):
        name = name.strip()
        if name in node_map:
            return node_map[name]
        nid = f"kg{node_counter[0]}"
        node_counter[0] += 1
        node = {
            "id": nid,
            "name": name,
            "type": "concept",
            "difficulty": "intermediate",
            "description": "",
            "chapterIndex": 0,
            "sectionIndex": 0,
        }
        node_map[name] = node
        return node

    for t in triples:
        subj = t.get("subject", "").strip()
        pred = t.get("predicate", "").strip()
        obj  = t.get("object", "").strip()
        if not subj or not pred or not obj:
            continue

        if pred == "类型":
            get_or_create_node(subj)["type"] = obj
        elif pred == "难度":
            get_or_create_node(subj)["difficulty"] = obj
        elif pred == "描述":
            get_or_create_node(subj)["description"] = obj
        elif pred == "属于":
            # obj 是章节编号如 "0.1"
            try:
                parts = obj.split(".")
                ci, si = int(parts[0]), int(parts[1])
                get_or_create_node(subj)["chapterIndex"] = ci
                get_or_create_node(subj)["sectionIndex"] = si
            except:
                pass
        elif pred == "先修于":
            a = get_or_create_node(subj)
            b = get_or_create_node(obj)
            edges.append({
                "id": f"e{len(edges)}",
                "source": a["id"],
                "target": b["id"],
                "relation": "先修于",
            })
        elif pred == "包含":
            a = get_or_create_node(subj)
            b = get_or_create_node(obj)
            edges.append({
                "id": f"e{len(edges)}",
                "source": a["id"],
                "target": b["id"],
                "relation": "包含",
            })
        elif pred == "用于":
            a = get_or_create_node(subj)
            b = get_or_create_node(obj)
            edges.append({
                "id": f"e{len(edges)}",
                "source": a["id"],
                "target": b["id"],
                "relation": "用于",
            })
        elif pred == "相关":
            a = get_or_create_node(subj)
            b = get_or_create_node(obj)
            edges.append({
                "id": f"e{len(edges)}",
                "source": a["id"],
                "target": b["id"],
                "relation": "相关",
            })

    nodes = list(node_map.values())

    if not nodes:
        return {"code": 1001, "message": "未能从三元组中构建知识点", "data": None}

    # 清除旧图谱数据
    for ch in chapters:
        sections = db.query(Section).filter(Section.chapter_id == ch.id).all()
        for s in sections:
            s.knowledge_graph_nodes = None
            s.knowledge_graph_edges = None

    # 存储节点到对应 section
    for node in nodes:
        ci = node.get("chapterIndex", 0)
        si = node.get("sectionIndex", 0)
        if ci < len(chapters):
            ch = chapters[ci]
        elif chapters:
            ch = chapters[0]
        else:
            continue
        secs = db.query(Section).filter(Section.chapter_id == ch.id).order_by(Section.sort_order).all()
        if si < len(secs):
            section = secs[si]
        elif secs:
            section = secs[0]
        else:
            continue
        existing = section.knowledge_graph_nodes or []
        existing.append(node)
        section.knowledge_graph_nodes = existing

    # 边存到第一个 section
    if chapters and edges:
        first_s = db.query(Section).filter(Section.chapter_id == chapters[0].id).order_by(Section.sort_order).first()
        if first_s:
            first_s.knowledge_graph_edges = edges

    db.commit()

    return {
        "code": 0,
        "message": f"知识图谱生成成功：{len(nodes)} 个知识点，{len(edges)} 条关系，{len(triples)} 个三元组",
        "data": {"nodes": nodes, "edges": edges, "triple_count": len(triples)},
    }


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
