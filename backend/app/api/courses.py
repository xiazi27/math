"""
课程路由 — /api/v1/courses
"""
from fastapi import APIRouter, Depends
from app.schemas import CourseCreate, CourseUpdate, ChapterCreate, SectionCreate
from app.middleware.auth import get_current_user, require_role

router = APIRouter(prefix="/api/v1/courses", tags=["courses"])


@router.get("/")
def list_courses(page: int = 1, size: int = 20, search: str = ""):
    """课程列表（分页+搜索）"""
    pass


@router.get("/{course_id}")
def get_course(course_id: str):
    """课程详情+章节大纲"""
    pass


@router.post("/")
def create_course(body: CourseCreate, user: dict = Depends(require_role("teacher", "admin"))):
    """创建课程"""
    pass


@router.put("/{course_id}")
def update_course(course_id: str, body: CourseUpdate, user: dict = Depends(require_role("teacher", "admin"))):
    """更新课程"""
    pass


@router.delete("/{course_id}")
def delete_course(course_id: str, user: dict = Depends(require_role("admin"))):
    """删除课程"""
    pass


@router.get("/{course_id}/chapters")
def list_chapters(course_id: str):
    """章节列表"""
    pass


@router.post("/{course_id}/chapters")
def add_chapter(course_id: str, body: ChapterCreate, user: dict = Depends(require_role("teacher", "admin"))):
    """添加章节"""
    pass


@router.put("/chapters/{chapter_id}")
def update_chapter(chapter_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """编辑章节"""
    pass


@router.delete("/chapters/{chapter_id}")
def delete_chapter(chapter_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """删除章节"""
    pass


@router.get("/chapters/{chapter_id}/sections")
def list_sections(chapter_id: str):
    """段落列表（阅读视图）"""
    pass


@router.post("/chapters/{chapter_id}/sections")
def add_section(chapter_id: str, body: SectionCreate, user: dict = Depends(require_role("teacher", "admin"))):
    """添加段落"""
    pass


@router.put("/sections/{section_id}")
def update_section(section_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """编辑段落"""
    pass


@router.delete("/sections/{section_id}")
def delete_section(section_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """删除段落"""
    pass


@router.get("/{course_id}/knowledge-graph")
def get_knowledge_graph(course_id: str):
    """课程全局知识图谱"""
    pass


@router.post("/{course_id}/generate-knowledge-graph")
def generate_knowledge_graph(course_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """AI 生成知识图谱"""
    pass
