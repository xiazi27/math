"""
班级管理路由 — /api/v1/classes
"""
import csv
import io
import openpyxl
from fastapi import APIRouter, Depends, Query, UploadFile, File
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.database import get_db
from app.models import Class, ClassMember, User, Course
from app.schemas import ClassCreate
from app.middleware.auth import get_current_user, require_role
from app.services.auth_service import hash_password

router = APIRouter(prefix="/api/v1/classes", tags=["classes"])


def _class_out(cls) -> dict:
    return {
        "id": cls.id,
        "name": cls.name,
        "description": cls.description,
        "teacher_id": cls.teacher_id,
        "course_id": cls.course_id,
        "semester": cls.semester,
        "created_at": cls.created_at.isoformat() if cls.created_at else None,
        "updated_at": cls.updated_at.isoformat() if cls.updated_at else None,
    }


# ── 班级 CRUD ──

@router.get("/")
def list_classes(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """班级列表"""
    if user.get("role") == "admin":
        classes = db.query(Class).order_by(Class.created_at.desc()).all()
    else:
        classes = db.query(Class).filter(Class.teacher_id == user["sub"]).order_by(Class.created_at.desc()).all()

    result = []
    for cls in classes:
        teacher = db.query(User).filter(User.id == cls.teacher_id).first()
        course = db.query(Course).filter(Course.id == cls.course_id).first() if cls.course_id else None
        member_count = db.query(ClassMember).filter(ClassMember.class_id == cls.id).count()
        item = _class_out(cls)
        item["teacher_name"] = teacher.name if teacher else ""
        item["course_name"] = course.title if course else ""
        item["student_count"] = member_count
        result.append(item)

    return {"code": 0, "data": result}


@router.post("/")
def create_class(
    body: ClassCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("teacher", "admin")),
):
    """创建班级"""
    cls = Class(
        name=body.name,
        description=body.description,
        teacher_id=user["sub"],
        course_id=body.course_id or None,
        semester=body.semester,
    )
    db.add(cls)
    db.commit()
    db.refresh(cls)
    return {"code": 0, "message": "班级创建成功", "data": _class_out(cls)}


@router.get("/{class_id}")
def get_class(
    class_id: str,
    db: Session = Depends(get_db),
    _: dict = Depends(get_current_user),
):
    """班级详情 + 成员列表"""
    cls = db.query(Class).filter(Class.id == class_id).first()
    if not cls:
        return {"code": 1004, "message": "班级不存在", "data": None}

    teacher = db.query(User).filter(User.id == cls.teacher_id).first()
    course = db.query(Course).filter(Course.id == cls.course_id).first() if cls.course_id else None

    members = db.query(ClassMember).filter(ClassMember.class_id == class_id).all()
    member_list = []
    for m in members:
        u = db.query(User).filter(User.id == m.user_id).first()
        member_list.append({
            "id": m.id,
            "class_id": m.class_id,
            "user_id": m.user_id,
            "user_name": u.name if u else "",
            "user_email": u.email if u else "",
            "student_number": m.student_number,
            "status": m.status,
            "joined_at": m.joined_at.isoformat() if m.joined_at else None,
        })

    result = _class_out(cls)
    result["teacher_name"] = teacher.name if teacher else ""
    result["course_name"] = course.title if course else ""
    result["student_count"] = len(member_list)
    result["members"] = member_list
    return {"code": 0, "data": result}


@router.put("/{class_id}")
def update_class(
    class_id: str,
    body: ClassCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("teacher", "admin")),
):
    """编辑班级"""
    cls = db.query(Class).filter(Class.id == class_id).first()
    if not cls:
        return {"code": 1004, "message": "班级不存在", "data": None}

    cls.name = body.name
    cls.description = body.description
    cls.course_id = body.course_id or None
    cls.semester = body.semester
    db.commit()
    db.refresh(cls)
    return {"code": 0, "message": "班级更新成功", "data": _class_out(cls)}


@router.delete("/{class_id}")
def delete_class(
    class_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("admin")),
):
    """删除班级"""
    cls = db.query(Class).filter(Class.id == class_id).first()
    if not cls:
        return {"code": 1004, "message": "班级不存在", "data": None}
    db.delete(cls)
    db.commit()
    return {"code": 0, "message": "班级已删除"}


# ── 成员管理 ──

@router.delete("/{class_id}/members/{member_id}")
def remove_member(
    class_id: str,
    member_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("teacher", "admin")),
):
    """移除成员"""
    member = db.query(ClassMember).filter(ClassMember.id == member_id, ClassMember.class_id == class_id).first()
    if not member:
        return {"code": 1004, "message": "成员不存在", "data": None}
    db.delete(member)
    db.commit()
    return {"code": 0, "message": "成员已移除"}


# ── CSV/XLSX 批量导入 ──

class ImportResult(BaseModel):
    total: int = 0
    created_users: int = 0
    imported: int = 0
    skipped: int = 0
    invalid: int = 0
    errors: list[str] = []


def _parse_rows(content: bytes, filename: str) -> list[list[str]]:
    """根据文件扩展名解析 CSV 或 XLSX，返回 rows 列表"""
    ext = filename.rsplit('.', 1)[-1].lower() if '.' in filename else ''

    if ext == 'xlsx':
        wb = openpyxl.load_workbook(io.BytesIO(content), read_only=True)
        ws = wb.active
        rows = []
        for row in ws.iter_rows(values_only=True):
            rows.append([str(c).strip() if c is not None else '' for c in row])
        wb.close()
        return rows

    # 默认为 CSV
    text = content.decode("utf-8-sig")
    reader = csv.reader(io.StringIO(text))
    return list(reader)


@router.post("/{class_id}/import")
async def import_members(
    class_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("teacher", "admin")),
):
    """CSV/XLSX 批量导入学生成员

    格式要求: 学号, 姓名, 邮箱（三列）
    第一行如果是标题头自动跳过
    用户不存在时自动创建账号（密码 123456，角色 student）
    """
    cls = db.query(Class).filter(Class.id == class_id).first()
    if not cls:
        return {"code": 1004, "message": "班级不存在", "data": None}

    content = await file.read()
    rows = _parse_rows(content, file.filename or '')

    result = ImportResult()

    if not rows:
        return {"code": 0, "message": "文件为空", "data": result.dict()}

    # 跳过标题行
    first = rows[0]
    if len(first) >= 2 and all('@' not in str(c) for c in first[:6]):
        header = ''.join(str(c).lower() for c in first)
        if any(h in header for h in ['姓名', '邮箱', '学号', 'email', 'name']):
            rows = rows[1:]

    # 智能列检测：扫描前5行找邮箱列(含@)、学号列(≥5位纯数字)、姓名列(其余)
    sample_rows = [r for r in rows if len(r) >= 2][:5]
    email_col = 2  # 默认假设邮箱在第3列
    name_col = 1   # 默认姓名在第2列
    sno_col = 0    # 默认学号在第1列

    for row in sample_rows:
        for ci, cell in enumerate(row):
            s = str(cell).strip()
            if '@' in s and '.' in s:
                email_col = ci

    for row in sample_rows:
        for ci, cell in enumerate(row):
            s = str(cell).strip()
            if s.isdigit() and len(s) >= 5 and ci != email_col:
                sno_col = ci
                break

    # 姓名列 = 非邮箱、非学号、长度2-20的列
    used = {email_col, sno_col}
    for row in sample_rows:
        for ci, cell in enumerate(row):
            s = str(cell).strip()
            if ci not in used and 2 <= len(s) <= 20:
                name_col = ci
                break

    for row in rows:
        if len(row) <= max(email_col, name_col, sno_col):
            continue
        student_number = str(row[sno_col]).strip() if sno_col < len(row) else ''
        name = str(row[name_col]).strip() if name_col < len(row) else ''
        email = str(row[email_col]).strip() if email_col < len(row) else ''

        # 跳过无效行
        if not email or '@' not in email:
            result.invalid += 1
            continue

        result.total += 1

        # 查找或创建用户
        u = db.query(User).filter(User.email == email).first()
        if not u:
            try:
                u = User(
                    email=email,
                    name=name,
                    password_hash=hash_password("123456"),
                    role="student",
                )
                db.add(u)
                db.flush()
                result.created_users += 1
            except Exception as e:
                result.errors.append(f"创建用户 {email} 失败: {str(e)}")
                continue

        # 检查是否已是班级成员
        existing = db.query(ClassMember).filter(
            ClassMember.class_id == class_id,
            ClassMember.user_id == u.id,
        ).first()
        if existing:
            result.skipped += 1
            continue

        # 添加成员
        member = ClassMember(
            class_id=class_id,
            user_id=u.id,
            student_number=student_number,
            status="active",
        )
        db.add(member)
        result.imported += 1

    db.commit()
    msg = f"导入 {result.imported} 人, 新建 {result.created_users} 个账号"
    if result.invalid > 0:
        msg += f", 跳过 {result.invalid} 行无效数据"
    if result.skipped > 0:
        msg += f", {result.skipped} 人已存在"
    return {"code": 0, "message": msg, "data": {
        **result.dict(),
        "columns_detected": f"姓名列#{name_col}, 学号列#{sno_col}, 邮箱列#{email_col}",
    }}
