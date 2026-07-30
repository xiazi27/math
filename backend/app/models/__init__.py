"""
SQLAlchemy ORM 模型 — SQLite 兼容版
"""
import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, Integer, Float, Boolean, DateTime, ForeignKey, UniqueConstraint, JSON
from app.database import Base


def _uid():
    return str(uuid.uuid4())


def _now():
    return datetime.now(timezone.utc)


# ================================================================
# 用户
# ================================================================

class User(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True, default=_uid)
    email = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    name = Column(String, nullable=False)
    avatar_url = Column(String, nullable=True)
    bio = Column(Text, nullable=True)
    role = Column(String, nullable=False, default="student")
    lang = Column(String, nullable=False, default="zh")
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


# ================================================================
# 班级
# ================================================================

class Class(Base):
    __tablename__ = "classes"
    id = Column(String, primary_key=True, default=_uid)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    teacher_id = Column(String, ForeignKey("users.id"), nullable=True)
    course_id = Column(String, ForeignKey("courses.id"), nullable=True)
    semester = Column(String, nullable=True)
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


class ClassMember(Base):
    __tablename__ = "class_members"
    id = Column(String, primary_key=True, default=_uid)
    class_id = Column(String, ForeignKey("classes.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    student_number = Column(String, nullable=True)
    status = Column(String, default="active")
    joined_at = Column(DateTime, default=_now)
    __table_args__ = (UniqueConstraint("class_id", "user_id"),)


# ================================================================
# 课程 / 章节 / 段落
# ================================================================

class Course(Base):
    __tablename__ = "courses"
    id = Column(String, primary_key=True, default=_uid)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    teacher_id = Column(String, ForeignKey("users.id"), nullable=False)
    cover_url = Column(String, nullable=True)
    status = Column(String, default="draft")
    enable_lean_prover = Column(Boolean, default=False)
    lean_prover_placement = Column(String, default="none")
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


class Chapter(Base):
    __tablename__ = "chapters"
    id = Column(String, primary_key=True, default=_uid)
    course_id = Column(String, ForeignKey("courses.id", ondelete="CASCADE"), nullable=False)
    title = Column(String, nullable=False)
    sort_order = Column(Integer, default=0)
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


class Section(Base):
    __tablename__ = "sections"
    id = Column(String, primary_key=True, default=_uid)
    chapter_id = Column(String, ForeignKey("chapters.id", ondelete="CASCADE"), nullable=False)
    title = Column(String, nullable=False)
    content = Column(JSON, nullable=True)
    content_type = Column(String, default="text")
    sort_order = Column(Integer, default=0)
    knowledge_graph_nodes = Column(JSON, nullable=True)
    knowledge_graph_edges = Column(JSON, nullable=True)
    lean_exercise_config = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


class VisualComponent(Base):
    __tablename__ = "visual_components"
    id = Column(String, primary_key=True, default=_uid)
    owner_type = Column(String, nullable=False)
    owner_id = Column(String, nullable=False)
    title = Column(String, nullable=True)
    component_type = Column(String, nullable=False)
    source_code = Column(Text, nullable=True)
    rendered_output_url = Column(String, nullable=True)
    sort_order = Column(Integer, default=0)
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


# ================================================================
# 选课 & 进度
# ================================================================

class Enrollment(Base):
    __tablename__ = "enrollments"
    id = Column(String, primary_key=True, default=_uid)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    course_id = Column(String, ForeignKey("courses.id"), nullable=False)
    progress = Column(Float, default=0.0)
    last_section_id = Column(String, ForeignKey("sections.id"), nullable=True)
    completed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)
    __table_args__ = (UniqueConstraint("user_id", "course_id"),)


# ================================================================
# 笔记
# ================================================================

class Note(Base):
    __tablename__ = "notes"
    id = Column(String, primary_key=True, default=_uid)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    section_id = Column(String, ForeignKey("sections.id"), nullable=False)
    content = Column(Text, nullable=False)
    tags = Column(JSON, default=list)
    is_excerpted = Column(Boolean, default=False)
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


# ================================================================
# 问答
# ================================================================

class Question(Base):
    __tablename__ = "questions"
    id = Column(String, primary_key=True, default=_uid)
    asker_id = Column(String, ForeignKey("users.id"), nullable=False)
    section_id = Column(String, ForeignKey("sections.id"), nullable=True)
    class_id = Column(String, ForeignKey("classes.id"), nullable=True)
    title = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    type = Column(String, default="teacher")
    status = Column(String, default="open")
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


class Answer(Base):
    __tablename__ = "answers"
    id = Column(String, primary_key=True, default=_uid)
    question_id = Column(String, ForeignKey("questions.id", ondelete="CASCADE"), nullable=False)
    answerer_id = Column(String, ForeignKey("users.id"), nullable=True)
    content = Column(Text, nullable=False)
    is_ai_generated = Column(Boolean, default=False)
    sources = Column(JSON, nullable=True)
    feedback = Column(String, default="none")
    is_follow_up = Column(Boolean, default=False)
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


# ================================================================
# 课程教师 & 班级教师
# ================================================================

class CourseTeacher(Base):
    __tablename__ = "course_teachers"
    id = Column(String, primary_key=True, default=_uid)
    course_id = Column(String, ForeignKey("courses.id", ondelete="CASCADE"), nullable=False)
    teacher_id = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=_now)
    __table_args__ = (UniqueConstraint("course_id", "teacher_id"),)


class ClassTeacher(Base):
    __tablename__ = "class_teachers"
    id = Column(String, primary_key=True, default=_uid)
    class_id = Column(String, ForeignKey("classes.id", ondelete="CASCADE"), nullable=False)
    teacher_id = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=_now)
    __table_args__ = (UniqueConstraint("class_id", "teacher_id"),)


# ================================================================
# 习题
# ================================================================

class Exercise(Base):
    __tablename__ = "exercises"
    id = Column(String, primary_key=True, default=_uid)
    creator_id = Column(String, ForeignKey("users.id"), nullable=False)
    course_id = Column(String, ForeignKey("courses.id"), nullable=True)
    section_id = Column(String, ForeignKey("sections.id"), nullable=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    question_content = Column(JSON, nullable=True)
    exercise_type = Column(String, nullable=False)
    difficulty = Column(String, default="medium")
    tags = Column(JSON, default=list)
    source = Column(String, default="manual")
    correct_answer = Column(JSON, nullable=True)
    hints = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


class ExerciseAttempt(Base):
    __tablename__ = "exercise_attempts"
    id = Column(String, primary_key=True, default=_uid)
    exercise_id = Column(String, ForeignKey("exercises.id"), nullable=False)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    test_paper_id = Column(String, ForeignKey("test_papers.id"), nullable=True)
    student_answer = Column(JSON, nullable=True)
    is_correct = Column(Boolean, default=False)
    score = Column(Float, nullable=True)
    time_spent_seconds = Column(Integer, default=0)
    attempt_number = Column(Integer, default=1)
    created_at = Column(DateTime, default=_now)


# ================================================================
# 试卷
# ================================================================

class TestPaper(Base):
    __tablename__ = "test_papers"
    id = Column(String, primary_key=True, default=_uid)
    creator_id = Column(String, ForeignKey("users.id"), nullable=False)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    course_id = Column(String, ForeignKey("courses.id"), nullable=True)
    status = Column(String, default="draft")
    total_score = Column(Float, default=0.0)
    time_limit_minutes = Column(Integer, default=90)
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


class TestPaperItem(Base):
    __tablename__ = "test_paper_items"
    id = Column(String, primary_key=True, default=_uid)
    test_paper_id = Column(String, ForeignKey("test_papers.id", ondelete="CASCADE"), nullable=False)
    exercise_id = Column(String, ForeignKey("exercises.id"), nullable=False)
    score = Column(Float, nullable=False)
    sort_order = Column(Integer, default=0)
    __table_args__ = (UniqueConstraint("test_paper_id", "exercise_id"),)


class TestPaperSubmission(Base):
    __tablename__ = "test_paper_submissions"
    id = Column(String, primary_key=True, default=_uid)
    test_paper_id = Column(String, ForeignKey("test_papers.id"), nullable=False)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    status = Column(String, default="in_progress")
    total_score = Column(Float, nullable=True)
    grading_type = Column(String, default="ai")
    grader_id = Column(String, ForeignKey("users.id"), nullable=True)
    submitted_at = Column(DateTime, nullable=True)
    graded_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


# ================================================================
# 成就 / 徽章 / 认知诊断
# ================================================================

class Badge(Base):
    __tablename__ = "badges"
    id = Column(String, primary_key=True, default=_uid)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    icon_url = Column(String, nullable=True)
    category = Column(String, nullable=False)
    unlock_criteria = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


class UserBadge(Base):
    __tablename__ = "user_badges"
    id = Column(String, primary_key=True, default=_uid)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    badge_id = Column(String, ForeignKey("badges.id"), nullable=False)
    unlocked_at = Column(DateTime, default=_now)
    __table_args__ = (UniqueConstraint("user_id", "badge_id"),)


class CognitiveDiagnosis(Base):
    __tablename__ = "cognitive_diagnosis"
    id = Column(String, primary_key=True, default=_uid)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    course_id = Column(String, ForeignKey("courses.id"), nullable=False)
    knowledge_point = Column(String, nullable=False)
    mastery_level = Column(Float, default=0.0)
    confidence = Column(Float, default=0.0)
    last_assessed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


# ================================================================
# 代码实训
# ================================================================

class CodeLab(Base):
    __tablename__ = "code_labs"
    id = Column(String, primary_key=True, default=_uid)
    course_id = Column(String, ForeignKey("courses.id"), nullable=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    git_repo_url = Column(String, nullable=True)
    created_by = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


class CodeLabSubmission(Base):
    __tablename__ = "code_lab_submissions"
    id = Column(String, primary_key=True, default=_uid)
    lab_id = Column(String, ForeignKey("code_labs.id"), nullable=False)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    status = Column(String, default="pending")
    workflow_runs = Column(JSON, nullable=True)
    run_log = Column(JSON, nullable=True)
    submitted_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


# ================================================================
# Lean 游戏
# ================================================================

class LeanGameWorld(Base):
    __tablename__ = "lean_game_worlds"
    id = Column(String, primary_key=True, default=_uid)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    sort_order = Column(Integer, default=0)
    created_by = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


class LeanGameLevel(Base):
    __tablename__ = "lean_game_levels"
    id = Column(String, primary_key=True, default=_uid)
    world_id = Column(String, ForeignKey("lean_game_worlds.id", ondelete="CASCADE"), nullable=False)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    template_code = Column(Text, nullable=True)
    expected_theorem = Column(Text, nullable=True)
    hints = Column(JSON, nullable=True)
    sort_order = Column(Integer, default=0)
    difficulty = Column(Integer, default=1)
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


class LeanGameProgress(Base):
    __tablename__ = "lean_game_progress"
    id = Column(String, primary_key=True, default=_uid)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    level_id = Column(String, ForeignKey("lean_game_levels.id"), nullable=False)
    status = Column(String, default="locked")
    best_solution = Column(Text, nullable=True)
    attempts = Column(Integer, default=0)
    completed_at = Column(DateTime, nullable=True)
    __table_args__ = (UniqueConstraint("user_id", "level_id"),)


# ================================================================
# RAG 索引
# ================================================================

class RAGIndexStatus(Base):
    __tablename__ = "rag_index_status"
    id = Column(String, primary_key=True, default=_uid)
    source_type = Column(String, nullable=False)
    source_id = Column(String, nullable=False)
    indexing_status = Column(String, default="pending")
    last_indexed_at = Column(DateTime, nullable=True)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


# ================================================================
# AI 多轮会话
# ================================================================

class AISession(Base):
    __tablename__ = "ai_sessions"
    id = Column(String, primary_key=True, default=_uid)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    course_id = Column(String, ForeignKey("courses.id"), nullable=True)
    title = Column(String, nullable=False, default="新会话")
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


class AIMessage(Base):
    __tablename__ = "ai_messages"
    id = Column(String, primary_key=True, default=_uid)
    session_id = Column(String, ForeignKey("ai_sessions.id", ondelete="CASCADE"), nullable=False)
    role = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    quoted_text = Column(String, nullable=True)
    upvotes = Column(Integer, default=0)
    downvotes = Column(Integer, default=0)
    created_at = Column(DateTime, default=_now)
