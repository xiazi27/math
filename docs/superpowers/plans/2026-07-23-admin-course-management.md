# Admin Course Management Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement backend courses CRUD API and populate the Admin page "Course Management" tab with a full course list table (search, filter, paginate, delete, edit, create).

**Architecture:** Backend FastAPI courses endpoints are stubs — fill them with SQLAlchemy queries against the existing Course/Chapter/Section models. Frontend adminService.ts gains admin course API calls; Admin.tsx courses tab replaces the placeholder with a real table reusing existing CourseEditor for create/edit. No new models or migrations needed.

**Tech Stack:** Python FastAPI + SQLAlchemy (SQLite), React TypeScript + shadcn/ui, react-i18next

## Global Constraints

- All backend endpoints must use `Depends(require_role(...))` for auth
- Frontend follows existing Admin.tsx patterns (Table, Badge, Dialog, pagination)
- i18n keys must be added to both zh.json and en.json
- Reuse existing CourseEditor component — no modifications to it
- Courses tab should match the existing user management tab's UX patterns

---

### Task 1: Implement Backend Courses CRUD Endpoints

**Files:**
- Modify: `backend/app/api/courses.py` (full rewrite of stub body)

**Interfaces:**
- Consumes: `Course`, `Chapter`, `Section` models from `app.models`; `get_db` from `app.database`; `require_role`, `get_current_user` from `app.middleware.auth`; `CourseCreate`, `CourseUpdate`, `ChapterCreate`, `SectionCreate` schemas from `app.schemas`
- Produces: Working `GET/POST/PUT/DELETE` on `/api/v1/courses/` and `/api/v1/courses/{id}` plus chapter/section sub-routes

- [ ] **Step 1: Rewrite `backend/app/api/courses.py` with full implementations**

Replace the entire file content:

```python
"""
课程路由 — /api/v1/courses
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Course, Chapter, Section
from app.schemas import CourseCreate, CourseUpdate, ChapterCreate, SectionCreate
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
        result.append(_course_out(c, chapter_count=ch_count))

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
    return {
        "code": 0,
        "data": {**_course_out(course, chapter_count=ch_count), "chapters": chapter_list},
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
        status="draft",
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
```

- [ ] **Step 2: Test backend courses API starts correctly**

Run: `cd /Users/taojunxu/Desktop/Interactive\ Learning\ Platform/backend && source venv/bin/activate && python -c "from app.api.courses import router; print('courses router loaded OK')"`
Expected: `courses router loaded OK`

- [ ] **Step 3: Commit**

```bash
git add backend/app/api/courses.py
git commit -m "feat: implement courses CRUD API endpoints

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 2: Add Admin Courses List Endpoint

**Files:**
- Modify: `backend/app/api/admin.py:126` (append new endpoint)

**Interfaces:**
- Consumes: `Course`, `Chapter`, `User` models; `require_role("admin")`
- Produces: `GET /api/v1/admin/courses` — returns courses with teacher_name and chapter_count

- [ ] **Step 1: Add the admin courses endpoint**

In `backend/app/api/admin.py`, add the `User` import (it's already imported) and append this endpoint after the existing `get_stats` function (after line 125):

```python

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
```

To do this, insert after line 125 (the `return` of `get_stats`):

```python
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
    from app.models import Course, Chapter
    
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
```

Wait — `User` and `Course`, `Chapter` are already imported at the top of admin.py. Let me use the existing imports. Since `User` is already imported but `Course` and `Chapter` are not, add them to the import line:

- [ ] **Step 1a: Update imports in admin.py**

Change line 8 from:
```python
from app.models import User
```
to:
```python
from app.models import User, Course, Chapter
```

- [ ] **Step 1b: Append the endpoint after get_stats**

Insert this code after line 126 (end of `get_stats` function) and before the final blank line:

```python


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
            "teacher_name": teacher.name if teacher else "Unknown",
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
```

- [ ] **Step 2: Verify the endpoint loads**

Run: `cd /Users/taojunxu/Desktop/Interactive\ Learning\ Platform/backend && source venv/bin/activate && python -c "from app.api.admin import router; print('admin router loaded OK')"`
Expected: `admin router loaded OK`

- [ ] **Step 3: Commit**

```bash
git add backend/app/api/admin.py
git commit -m "feat: add admin courses list endpoint

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 3: Extend Frontend adminService.ts

**Files:**
- Modify: `src/app/services/adminService.ts`

**Interfaces:**
- Consumes: `api` (axios instance from `./api`)
- Produces: `AdminCourse` interface, `fetchAdminCourses`, `deleteCourse`, `updateCourseStatus` functions

- [ ] **Step 1: Append new types and functions to adminService.ts**

After the `fetchStats` function (after line 56), append:

```typescript

// ── 课程管理 ──

export interface AdminCourse {
  id: string;
  title: string;
  description: string;
  teacher_id: string;
  teacher_name: string;
  cover_url: string | null;
  status: 'draft' | 'published' | 'archived';
  chapter_count: number;
  created_at: string | null;
  updated_at: string | null;
}

export interface CourseListResult {
  courses: AdminCourse[];
  pagination: { page: number; size: number; total: number };
}

export async function fetchAdminCourses(
  page = 1,
  size = 20,
  status = '',
  search = ''
): Promise<CourseListResult> {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (status) params.set('status', status);
  if (search) params.set('search', search);
  const res = await api.get(`/admin/courses?${params}`);
  return { courses: res.data.data, pagination: res.data.pagination };
}

export async function deleteCourse(courseId: string): Promise<void> {
  await api.delete(`/courses/${courseId}`);
}

export async function updateCourseStatus(courseId: string, status: string): Promise<void> {
  await api.put(`/courses/${courseId}`, { status });
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `cd /Users/taojunxu/Desktop/Interactive\ Learning\ Platform && npx tsc --noEmit src/app/services/adminService.ts 2>&1 || true`
Expected: No new errors from adminService.ts (may have pre-existing errors from other files)

- [ ] **Step 3: Commit**

```bash
git add src/app/services/adminService.ts
git commit -m "feat: add admin course API functions to adminService

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 4: Add i18n Translation Keys

**Files:**
- Modify: `src/i18n/zh.json`
- Modify: `src/i18n/en.json`

**Interfaces:**
- Consumes: Existing admin i18n block
- Produces: New admin course management i18n keys

- [ ] **Step 1: Add Chinese translations**

In `src/i18n/zh.json`, replace the line:
```json
    "courseManagementComingSoon": "课程管理功能即将上线",
```
with:
```json
    "courseTitle": "课程标题",
    "courseStatus": "状态",
    "courseTeacher": "教师",
    "courseChapters": "章节数",
    "filterByStatus": "按状态筛选",
    "allStatus": "全部状态",
    "statusDraft": "草稿",
    "statusPublished": "已发布",
    "statusArchived": "已归档",
    "editCourse": "编辑课程",
    "deleteCourse": "删除课程",
    "viewCourse": "查看课程",
    "confirmDeleteCourse": "确认删除课程",
    "confirmDeleteCourseDesc": "确定要删除课程「{{title}}」吗？此操作会同时删除所有章节和段落，不可撤销。",
    "courseDeleted": "课程已删除",
    "courseStatusChanged": "课程状态已更新",
    "noCourses": "暂无课程数据",
    "createCourse": "创建课程",
```

Also remove the old `"courseManagementDesc"` key value and replace with:
```json
    "courseManagementDesc": "管理平台所有课程，包括创建、编辑、删除和状态管理",
```

- [ ] **Step 2: Add English translations**

In `src/i18n/en.json`, replace the line:
```json
    "courseManagementComingSoon": "Course management coming soon",
```
with:
```json
    "courseTitle": "Course Title",
    "courseStatus": "Status",
    "courseTeacher": "Teacher",
    "courseChapters": "Chapters",
    "filterByStatus": "Filter by status",
    "allStatus": "All Status",
    "statusDraft": "Draft",
    "statusPublished": "Published",
    "statusArchived": "Archived",
    "editCourse": "Edit Course",
    "deleteCourse": "Delete Course",
    "viewCourse": "View Course",
    "confirmDeleteCourse": "Confirm Delete Course",
    "confirmDeleteCourseDesc": "Are you sure you want to delete \"{{title}}\"? This will also delete all chapters and sections. This cannot be undone.",
    "courseDeleted": "Course deleted",
    "courseStatusChanged": "Course status updated",
    "noCourses": "No courses found",
    "createCourse": "Create Course",
```

Also replace the old `"courseManagementDesc"` value with:
```json
    "courseManagementDesc": "Manage all platform courses — create, edit, delete, and status control",
```

- [ ] **Step 3: Commit**

```bash
git add src/i18n/zh.json src/i18n/en.json
git commit -m "feat: add admin course management i18n keys

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 5: Implement Courses Tab in Admin.tsx

**Files:**
- Modify: `src/app/pages/Admin.tsx` (replace the courses tab placeholder, lines 368-381)

**Interfaces:**
- Consumes: `fetchAdminCourses`, `deleteCourse`, `updateCourseStatus` from `../services/adminService`; shadcn/ui Table/Badge/Dialog/Select components
- Produces: Working courses management tab with search, filter, pagination, create/edit/delete actions

- [ ] **Step 1: Update imports in Admin.tsx**

Change the import from `adminService` (line 13-14) from:
```typescript
import {
  fetchUsers, fetchUserDetail, changeUserRole, deleteUser, fetchStats,
  type AdminUser,
} from '../services/adminService';
```
to:
```typescript
import {
  fetchUsers, fetchUserDetail, changeUserRole, deleteUser, fetchStats,
  fetchAdminCourses, deleteCourse, updateCourseStatus,
  type AdminUser, type AdminCourse,
} from '../services/adminService';
```

Also add these icon imports to the lucide-react import (line 7-9):
Add `Edit`, `BookOpenCheck`, and `Plus` to the existing lucide import list:
```typescript
import {
  Users, BookOpen, Database, RefreshCw, Trash2, Eye,
  Search, Shield, BarChart3, UserCog, Edit, BookOpenCheck, Plus,
} from 'lucide-react';
```

- [ ] **Step 2: Add course state and handlers inside the Admin component**

After the existing `deleteTarget` state (after line 58):
```typescript
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
```
Add:
```typescript

  // ── 课程管理状态 ──
  const [dbCourses, setDbCourses] = useState<AdminCourse[]>([]);
  const [courseLoading, setCourseLoading] = useState(true);
  const [coursePage, setCoursePage] = useState(1);
  const [courseTotal, setCourseTotal] = useState(0);
  const [courseSearch, setCourseSearch] = useState('');
  const [courseStatusFilter, setCourseStatusFilter] = useState('');
  const [deleteCourseTarget, setDeleteCourseTarget] = useState<AdminCourse | null>(null);
  const [deleteCourseOpen, setDeleteCourseOpen] = useState(false);
```

After the existing `loadStats` function (after line 78):
```typescript
  const loadStats = async () => {
    try {
      const s = await fetchStats();
      setStats(s);
    } catch { /* ignore */ }
  };
```
Add:
```typescript

  const loadCourses = async () => {
    setCourseLoading(true);
    try {
      const result = await fetchAdminCourses(coursePage, 20, courseStatusFilter, courseSearch);
      setDbCourses(result.courses);
      setCourseTotal(result.pagination.total);
    } catch {
      setDbCourses([]);
    }
    setCourseLoading(false);
  };
```

Update the existing `useEffect` (line 80):
```typescript
  useEffect(() => { loadUsers(); loadStats(); }, [page, roleFilter]);
```
Change to:
```typescript
  useEffect(() => { loadUsers(); loadStats(); }, [page, roleFilter]);
  useEffect(() => { loadCourses(); }, [coursePage, courseStatusFilter]);
```

After the existing `handleDelete` (for users, after line 117):
```typescript
  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteUser(deleteTarget.id);
      toast.success(t('admin.userDeleted'));
      setDeleteConfirmOpen(false);
      loadUsers();
      loadStats();
    } catch {
      toast.error(t('admin.deleteFailed'));
    }
  };
```
Add:
```typescript

  const handleCourseSearch = () => { setCoursePage(1); loadCourses(); };

  const handleDeleteCourse = async () => {
    if (!deleteCourseTarget) return;
    try {
      await deleteCourse(deleteCourseTarget.id);
      toast.success(t('admin.courseDeleted'));
      setDeleteCourseOpen(false);
      setDeleteCourseTarget(null);
      loadCourses();
      loadStats();
    } catch {
      toast.error(t('admin.deleteFailed'));
    }
  };

  const handleToggleCourseStatus = async (courseId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'published' ? 'draft' : 'published';
    try {
      await updateCourseStatus(courseId, newStatus);
      toast.success(t('admin.courseStatusChanged'));
      loadCourses();
    } catch {
      toast.error(t('admin.deleteFailed'));
    }
  };

  const statusBadgeVariant = (status: string): 'default' | 'secondary' | 'outline' => {
    if (status === 'published') return 'default';
    if (status === 'archived') return 'outline';
    return 'secondary';
  };

  const statusLabel = (status: string): string => {
    const map: Record<string, string> = {
      draft: t('admin.statusDraft'),
      published: t('admin.statusPublished'),
      archived: t('admin.statusArchived'),
    };
    return map[status] || status;
  };

- [ ] **Step 2a: Add `onNavigate` to AdminProps interface**

In `Admin.tsx`, update the interface (lines 35-40) from:
```typescript
interface AdminProps {
  users: User[];
  courses: Course[];
  indexStatus: IndexStatus[];
  onRefreshIndex: (type: 'notes' | 'lectures') => void;
}
```
to:
```typescript
interface AdminProps {
  users: User[];
  courses: Course[];
  indexStatus: IndexStatus[];
  onRefreshIndex: (type: 'notes' | 'lectures') => void;
  onNavigate: (route: string) => void;
}
```

Update the destructure (line 42) from:
```typescript
export function Admin({ users: _mockUsers, courses: _mockCourses, indexStatus, onRefreshIndex }: AdminProps) {
```
to:
```typescript
export function Admin({ users: _mockUsers, courses: _mockCourses, indexStatus, onRefreshIndex, onNavigate }: AdminProps) {
```

- [ ] **Step 2b: Add `onNavigate` prop in App.tsx**

In `src/app/App.tsx`, find the Admin rendering block (around line 321-357). Update:
```typescript
          <Admin
            users={users}
            courses={courses}
            indexStatus={indexStatus}
            onRefreshIndex={(type) => {
```
to:
```typescript
          <Admin
            users={users}
            courses={courses}
            indexStatus={indexStatus}
            onNavigate={navigate}
            onRefreshIndex={(type) => {
```

- [ ] **Step 3: Replace the courses tab placeholder**

Replace the entire courses `TabsContent` block (lines 367-381):
```typescript
        {/* ========== 课程管理（占位） ========== */}
        <TabsContent value="courses" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>{t('admin.courseManagement')}</CardTitle>
              <CardDescription>{t('admin.courseManagementDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-muted-foreground">
                <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-30" />
                <p>{t('admin.courseManagementComingSoon')}</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
```

With:
```tsx
        {/* ========== 课程管理 ========== */}
        <TabsContent value="courses" className="space-y-4 mt-4">
          {/* 搜索+筛选栏 */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                <div className="flex flex-col sm:flex-row gap-3 flex-1">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder={t('admin.searchUserPlaceholder')}
                      className="pl-9"
                      value={courseSearch}
                      onChange={(e) => setCourseSearch(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleCourseSearch()}
                    />
                  </div>
                  <Select value={courseStatusFilter} onValueChange={(v) => { setCourseStatusFilter(v === 'all' ? '' : v); setCoursePage(1); }}>
                    <SelectTrigger className="w-[140px]">
                      <SelectValue placeholder={t('admin.filterByStatus')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t('admin.allStatus')}</SelectItem>
                      <SelectItem value="draft">{t('admin.statusDraft')}</SelectItem>
                      <SelectItem value="published">{t('admin.statusPublished')}</SelectItem>
                      <SelectItem value="archived">{t('admin.statusArchived')}</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button onClick={handleCourseSearch}>{t('common.search')}</Button>
                </div>
                <Button onClick={() => onNavigate('/courses/new/edit')}>
                  <Plus className="mr-2 h-4 w-4" />
                  {t('admin.createCourse')}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* 课程表格 */}
          <Card>
            <CardHeader>
              <CardTitle>{t('admin.courseManagement')} ({courseTotal})</CardTitle>
              <CardDescription>{t('admin.courseManagementDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
              {courseLoading ? (
                <div className="text-center py-8 text-muted-foreground">{t('common.loading')}</div>
              ) : dbCourses.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p>{t('admin.noCourses')}</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t('admin.courseTitle')}</TableHead>
                        <TableHead className="hidden sm:table-cell">{t('admin.courseTeacher')}</TableHead>
                        <TableHead className="hidden md:table-cell">{t('admin.courseChapters')}</TableHead>
                        <TableHead>{t('admin.courseStatus')}</TableHead>
                        <TableHead className="hidden md:table-cell">{t('admin.registerTime')}</TableHead>
                        <TableHead>{t('admin.actions')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dbCourses.map((c) => (
                        <TableRow key={c.id}>
                          <TableCell className="font-medium max-w-[200px] truncate">{c.title}</TableCell>
                          <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                            {c.teacher_name}
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                            {c.chapter_count}
                          </TableCell>
                          <TableCell>
                            <Badge variant={statusBadgeVariant(c.status)}>
                              {statusLabel(c.status)}
                            </Badge>
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                            {formatDate(c.created_at)}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <Button variant="ghost" size="icon" onClick={() => onNavigate(`/courses/${c.id}`)} title={t('admin.viewCourse')}>
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => onNavigate(`/courses/${c.id}/edit`)} title={t('admin.editCourse')}>
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost" size="icon"
                                onClick={() => handleToggleCourseStatus(c.id, c.status)}
                                title={c.status === 'published' ? t('admin.statusDraft') : t('admin.statusPublished')}
                              >
                                <BookOpenCheck className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost" size="icon"
                                onClick={() => { setDeleteCourseTarget(c); setDeleteCourseOpen(true); }}
                                className="text-destructive hover:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              {/* 分页 */}
              {courseTotal > 20 && (
                <div className="flex items-center justify-between pt-4">
                  <Button variant="outline" disabled={coursePage <= 1} onClick={() => setCoursePage(coursePage - 1)}>
                    {t('common.prev')}
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    {coursePage} / {Math.ceil(courseTotal / 20)}
                  </span>
                  <Button variant="outline" disabled={coursePage >= Math.ceil(courseTotal / 20)} onClick={() => setCoursePage(coursePage + 1)}>
                    {t('common.next')}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 删除确认弹窗 */}
          <Dialog open={deleteCourseOpen} onOpenChange={setDeleteCourseOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t('admin.confirmDeleteCourse')}</DialogTitle>
                <DialogDescription>
                  {t('admin.confirmDeleteCourseDesc', { title: deleteCourseTarget?.title || '' })}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDeleteCourseOpen(false)}>
                  {t('common.cancel')}
                </Button>
                <Button variant="destructive" onClick={handleDeleteCourse}>
                  {t('common.delete')}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </TabsContent>
```

- [ ] **Step 4: Verify TypeScript compiles the full project**

Run: `cd /Users/taojunxu/Desktop/Interactive\ Learning\ Platform && npx tsc --noEmit 2>&1 | head -40`
Expected: No new type errors from Admin.tsx or adminService.ts

- [ ] **Step 5: Commit**

```bash
git add src/app/pages/Admin.tsx src/app/App.tsx
git commit -m "feat: implement admin course management tab

- Replace placeholder with full course list table
- Add search, status filter, pagination
- Add create/edit/view/delete/toggle-status actions
- Wire onNavigate prop through Admin and App

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 6: End-to-End Verification

**Files:**
- No file changes — verification only

- [ ] **Step 1: Start the backend and verify courses API**

Run: `cd /Users/taojunxu/Desktop/Interactive\ Learning\ Platform/backend && source venv/bin/activate && uvicorn app.main:app --host 0.0.0.0 --port 8000 &`
Wait 3 seconds for startup.

Test list endpoint:
```bash
curl -s http://localhost:8000/api/v1/courses/ | python3 -m json.tool | head -20
```
Expected: `{"code": 0, "data": [...], "pagination": {...}}`

Test admin courses endpoint (with auth — will get 401 without token):
```bash
curl -s http://localhost:8000/api/v1/admin/courses | python3 -m json.tool
```
Expected: `{"detail": "Not authenticated"}` (or similar 401 — this confirms the endpoint exists and auth is enforced)

- [ ] **Step 2: Verify frontend dev server compiles with changes**

Run: `cd /Users/taojunxu/Desktop/Interactive\ Learning\ Platform && npx vite build --mode development 2>&1 | tail -10`
Expected: Build succeeds without errors

- [ ] **Step 3: Stop backend**

```bash
kill %1 2>/dev/null || true
```

- [ ] **Step 4: Final commit if any cleanup**

```bash
git status
```

Expected: Working tree clean. If not, commit any remaining changes.
