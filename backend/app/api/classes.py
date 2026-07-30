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
from app.models import Class, ClassMember, User, Course, CourseTeacher, ClassTeacher
from app.schemas import ClassCreate, CourseTeachersUpdate
from app.middleware.auth import get_current_user, require_role
from app.services.auth_service import hash_password

router = APIRouter(prefix="/api/v1/classes", tags=["classes"])


def _class_out(cls, db: Session = None) -> dict:
    result = {
        "id": cls.id,
        "name": cls.name,
        "description": cls.description,
        "course_id": cls.course_id,
        "semester": cls.semester,
        "created_at": cls.created_at.isoformat() if cls.created_at else None,
        "updated_at": cls.updated_at.isoformat() if cls.updated_at else None,
    }
    if db is not None:
        # 教师列表
        cts = db.query(ClassTeacher).filter(ClassTeacher.class_id == cls.id).all()
        tids = [ct.teacher_id for ct in cts]
        result["teacher_ids"] = tids
        if tids:
            teachers = db.query(User).filter(User.id.in_(tids)).all()
            result["teachers"] = [{"id": t.id, "name": t.name} for t in teachers]
        else:
            result["teachers"] = []
    return result


# ── 学生查班级 ──

@router.get("/mine")
def get_my_class(
    course_id: str = "",
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user),
):
    """学生查询自己在某课程下的班级"""
    q = db.query(ClassMember).filter(ClassMember.user_id == user["sub"])
    if course_id:
        # 找到该课程下的班级
        class_ids = db.query(Class.id).filter(Class.course_id == course_id).all()
        class_id_set = {c[0] for c in class_ids}
        q = q.filter(ClassMember.class_id.in_(class_id_set))

    member = q.first()
    if not member:
        return {"code": 0, "data": None}

    cls = db.query(Class).filter(Class.id == member.class_id).first()
    return {"code": 0, "data": _class_out(cls, db=db) if cls else None}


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
        # 教师：查 class_teachers 中属于自己的班级
        ct_class_ids = db.query(ClassTeacher.class_id).filter(
            ClassTeacher.teacher_id == user["sub"]
        ).all()
        class_ids = [c[0] for c in ct_class_ids]
        if class_ids:
            classes = db.query(Class).filter(Class.id.in_(class_ids)).order_by(Class.created_at.desc()).all()
        else:
            classes = []

    result = []
    for cls in classes:
        course = db.query(Course).filter(Course.id == cls.course_id).first() if cls.course_id else None
        member_count = db.query(ClassMember).filter(ClassMember.class_id == cls.id).count()
        item = _class_out(cls, db=db)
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
        course_id=body.course_id or None,
        semester=body.semester,
    )
    db.add(cls)
    db.flush()

    # 写入班级教师
    for tid in body.teacher_ids:
        db.add(ClassTeacher(class_id=cls.id, teacher_id=tid))

    db.commit()
    db.refresh(cls)
    return {"code": 0, "message": "班级创建成功", "data": _class_out(cls, db=db)}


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

    result = _class_out(cls, db=db)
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
    return {"code": 0, "message": "班级更新成功", "data": _class_out(cls, db=db)}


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


# ── 教师管理 ──

@router.put("/{class_id}/teachers")
def update_class_teachers(
    class_id: str,
    body: CourseTeachersUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(require_role("teacher", "admin")),
):
    """更新班级教师（全量替换）"""
    cls = db.query(Class).filter(Class.id == class_id).first()
    if not cls:
        return {"code": 1004, "message": "班级不存在", "data": None}

    # 校验教师是否在课程授权范围
    if cls.course_id and body.teacher_ids:
        valid_tids = db.query(CourseTeacher.teacher_id).filter(
            CourseTeacher.course_id == cls.course_id
        ).all()
        valid_set = {v[0] for v in valid_tids}
        for tid in body.teacher_ids:
            if tid not in valid_set:
                return {"code": 1001, "message": f"教师 {tid} 不在课程授权范围内", "data": None}

    db.query(ClassTeacher).filter(ClassTeacher.class_id == class_id).delete()
    for tid in body.teacher_ids:
        db.add(ClassTeacher(class_id=class_id, teacher_id=tid))
    db.commit()

    return {"code": 0, "message": "班级教师已更新"}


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

    # 智能列检测：找 email（含 @）、学号（≥5 位纯数字）、姓名（非 email/学号）
    email_col = -1
    sno_col = -1
    name_col = -1

    for row in rows[:20]:
        for ci, cell in enumerate(row):
            s = str(cell).strip() if cell is not None else ''
            if email_col == -1 and '@' in s:
                email_col = ci
            if sno_col == -1 and s.isdigit() and len(s) >= 5:
                sno_col = ci

    if sno_col == -1:
        sno_col = 0  # 默认学号在第1列

    # 姓名列 = 非 email、非 sno、且优先选含中文汉字的列
    # 先找含中文的列（最可能是姓名）
    for ci in range(max(len(r) for r in rows[:5]) if rows else 0):
        has_chinese = False
        for row in rows[:10]:
            if ci < len(row):
                s = str(row[ci]).strip() if row[ci] is not None else ''
                if any('一' <= c <= '鿿' for c in s):
                    has_chinese = True
                    break
        if has_chinese and ci != email_col and ci != sno_col:
            name_col = ci
            break

    # 如果没找到中文列，退而求其次找非数字且 2-20 字符的列
    if name_col == -1:
        for row in rows[:5]:
            for ci, cell in enumerate(row):
                if ci == email_col or ci == sno_col:
                    continue
                s = str(cell).strip() if cell is not None else ''
                if not s or s == 'None' or s.isdigit() or any(c.isdigit() for c in s):
                    continue
                if len(s) >= 2 and len(s) <= 20:
                    name_col = ci
                    break
            if name_col >= 0:
                break

    if name_col == -1:
        name_col = 1  # 默认姓名在第2列

    has_email_column = email_col >= 0

    # 调试
    debug_samples = []
    for i, row in enumerate(rows[:3]):
        cells = [str(row[ci]).strip()[:25] if ci < len(row) and row[ci] is not None else '' for ci in range(min(4, len(row)))]
        debug_samples.append(f"row{i}: {cells}")

    for row in rows:
        if len(row) <= max(name_col, sno_col):
            continue
        student_number = str(row[sno_col]).strip() if sno_col < len(row) and row[sno_col] is not None else ''
        name = str(row[name_col]).strip() if name_col < len(row) and row[name_col] is not None else ''
        email = str(row[email_col]).strip() if has_email_column and email_col < len(row) and row[email_col] is not None else ''

        # 清理 XLSX 数字（2024001.0 → 2024001）
        if student_number.endswith('.0') and student_number[:-2].isdigit():
            student_number = student_number[:-2]
        if name in ('None', '', ' '):
            name = ''
        if email in ('None', '', ' '):
            email = ''

        # 跳过无姓名或无学号的行
        if not name or not student_number:
            continue

        # 无邮箱列时，用学号+@czu.cn 生成邮箱
        if not has_email_column and student_number:
            email = f'{student_number}@czu.cn'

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
        "columns_detected": f"姓名列#{name_col}, 学号列#{sno_col}, 邮箱列#{'自动生成(无邮箱列)' if not has_email_column else f'#{email_col}'}",
        "debug_samples": debug_samples,
    }}
