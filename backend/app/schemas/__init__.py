"""
Pydantic 请求/响应 Schema — 按模块分组
"""
from pydantic import BaseModel
from typing import Optional, Any


# ================================================================
# 通用
# ================================================================

class ApiResponse(BaseModel):
    code: int = 0
    message: str = "ok"
    data: Any = None


class Pagination(BaseModel):
    page: int = 1
    size: int = 20
    total: int = 0


# ================================================================
# 认证
# ================================================================

class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    id: str
    email: str
    name: str
    role: str
    lang: str
    avatar_url: Optional[str] = None
    bio: Optional[str] = None


# ================================================================
# 课程
# ================================================================

class CourseCreate(BaseModel):
    title: str
    description: Optional[str] = None
    cover_url: Optional[str] = None
    status: Optional[str] = None


class CourseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    cover_url: Optional[str] = None
    status: Optional[str] = None
    enable_lean_prover: Optional[bool] = None
    lean_prover_placement: Optional[str] = None


class ChapterCreate(BaseModel):
    title: str
    sort_order: int = 0


class SectionCreate(BaseModel):
    title: str
    content: Optional[dict] = None
    content_type: str = "text"
    sort_order: int = 0


# ================================================================
# 笔记
# ================================================================

class NoteCreate(BaseModel):
    section_id: str
    content: str
    tags: list[str] = []
    is_excerpted: bool = False


class NoteUpdate(BaseModel):
    content: Optional[str] = None
    tags: Optional[list[str]] = None


# ================================================================
# 问答
# ================================================================

class QuestionCreate(BaseModel):
    section_id: Optional[str] = None
    title: str
    content: str
    type: str = "teacher"


class AnswerCreate(BaseModel):
    content: str
    is_follow_up: bool = False


class AIAskRequest(BaseModel):
    question: str
    section_id: Optional[str] = None
    use_notes: bool = True
    use_docs: bool = True


# ================================================================
# 习题
# ================================================================

class ExerciseCreate(BaseModel):
    course_id: Optional[str] = None
    section_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    question_content: Optional[dict] = None
    exercise_type: str
    difficulty: str = "medium"
    tags: list[str] = []
    correct_answer: Optional[Any] = None
    hints: list[str] = []


class ExerciseImportRequest(BaseModel):
    format: str = "json"  # json | csv
    data: list[dict]


class AIGenerateRequest(BaseModel):
    section_id: str
    count: int = 5
    types: list[str] = ["single_choice"]
    difficulty: str = "medium"


# ================================================================
# 试卷
# ================================================================

class TestPaperCreate(BaseModel):
    title: str
    description: Optional[str] = None
    course_id: Optional[str] = None
    time_limit_minutes: int = 90


class TestPaperItemCreate(BaseModel):
    exercise_id: str
    score: float
    sort_order: int = 0


class GradeRequest(BaseModel):
    score: float
    feedback: str = ""


# ================================================================
# 班级
# ================================================================

class ClassCreate(BaseModel):
    name: str
    description: Optional[str] = None
    course_id: Optional[str] = None
    semester: str = ""
    teacher_ids: list[str] = []


class ClassMemberImport(BaseModel):
    name: str
    email: str
    student_number: Optional[str] = None


# ================================================================
# Lean
# ================================================================

class LeanVerifyRequest(BaseModel):
    code: str
    theorem_name: Optional[str] = None
    imports: list[str] = []


class CourseTeachersUpdate(BaseModel):
    teacher_ids: list[str] = []


class LeanGameLevelCreate(BaseModel):
    world_id: str
    title: str
    description: Optional[str] = None
    template_code: Optional[str] = None
    expected_theorem: Optional[str] = None
    hints: list[str] = []
    difficulty: int = 1
