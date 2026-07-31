# 教师问答系统实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现"向老师提问"核心闭环：学生提问 → 教师回答，含课程-教师绑定和班级多教师管理。

**Architecture:** 后端新增 course_teachers/class_teachers 两张多对多关联表，移除 classes.teacher_id；前端 CourseEditor 增加授权教师区块，ClassEditor 改成多教师选择，QA 列表/详情页从 mock 改为真实 API。

**Tech Stack:** FastAPI + SQLAlchemy + SQLite, React 18 + TypeScript, axios

## Global Constraints

- 教师只能看自己班级的学生问题；管理员看全部
- 班级教师必须在课程授权教师范围内
- 旧 localForage mock 存储代码保留不删，仅在路由层切换数据源
- 提问必须携带 class_id

---

### Task 1: 数据库模型 — 新增 course_teachers 和 class_teachers

**Files:**
- Modify: `backend/app/models/__init__.py`

- [ ] **Step 1: 新增模型类**

在 `backend/app/models/__init__.py` 的问答部分之后添加两个新模型类：

```python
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
```

- [ ] **Step 2: Question 模型新增 class_id**

在 `Question` 模型中 `section_id` 下方添加：

```python
class_id = Column(String, ForeignKey("classes.id"), nullable=True)
```

- [ ] **Step 3: 创建数据库迁移**

因为使用 SQLite 且开发阶段，执行重建数据库：

```bash
cd backend && rm -f ilearn.db && python -c "
from app.database import engine, Base
from app.models import *
Base.metadata.create_all(bind=engine)
print('Database recreated successfully')
"
```

### Task 2: 后端 — courses API 新增教师管理端点

**Files:**
- Modify: `backend/app/api/courses.py`
- Modify: `backend/app/schemas/__init__.py`

**Interfaces:**
- Consumes: `CourseTeacher` model (Task 1)
- Produces: `GET /api/v1/courses/{course_id}/teachers`, `PUT /api/v1/courses/{course_id}/teachers`

- [ ] **Step 1: 新增 Schema**

在 `backend/app/schemas/__init__.py` 末尾添加：

```python
class CourseTeachersUpdate(BaseModel):
    teacher_ids: list[str] = []
```

- [ ] **Step 2: 更新 models 导入**

在 `backend/app/api/courses.py` 顶部修改导入：

```python
from app.models import Course, Chapter, Section, User, CourseTeacher
```

- [ ] **Step 3: 添加 GET 和 PUT 端点**

在 `backend/app/api/courses.py` 文件末尾 `generate_knowledge_graph` 之后添加：

```python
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
```

- [ ] **Step 4: 验证**

启动后端并测试：

```bash
cd backend && uvicorn app.main:app --reload --port 8000 &
# 测试 GET
curl -s http://localhost:8000/api/v1/courses/{course_id}/teachers | python -m json.tool
```

### Task 3: 后端 — classes API 改造为多教师

**Files:**
- Modify: `backend/app/api/classes.py`
- Modify: `backend/app/schemas/__init__.py`

**Interfaces:**
- Consumes: `ClassTeacher` model (Task 1), `CourseTeacher` model (Task 1)
- Produces: 修改 `GET /classes/`, `POST /classes/`, `GET /classes/{id}`, `PUT /classes/{id}`, 新增 `PUT /classes/{id}/teachers`

- [ ] **Step 1: 更新 schemas**

修改 `backend/app/schemas/__init__.py` 中的 `ClassCreate`：

```python
class ClassCreate(BaseModel):
    name: str
    description: Optional[str] = None
    course_id: Optional[str] = None
    semester: str = ""
    teacher_ids: list[str] = []
```

- [ ] **Step 2: 更新 models 导入和 _class_out**

修改 `backend/app/api/classes.py` 顶部导入和输出函数：

```python
from app.models import Class, ClassMember, User, Course, CourseTeacher, ClassTeacher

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
```

- [ ] **Step 3: 重写 list_classes**

替换原有 `list_classes` 函数：

```python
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
```

- [ ] **Step 4: 重写 create_class**

```python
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
```

- [ ] **Step 5: 重写 get_class**

```python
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
```

- [ ] **Step 6: 新增 PUT /teachers 端点**

在 `remove_member` 之前添加：

```python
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
```

需要额外导入：在 `backend/app/api/classes.py` 顶部添加 `from app.schemas import CourseTeachersUpdate`。

### Task 4: 后端 — QA API 权限改造

**Files:**
- Modify: `backend/app/api/qa.py`

**Interfaces:**
- Consumes: `ClassTeacher` model (Task 1)
- Produces: 修改后的 `POST /qa/questions`, `GET /qa/questions`

- [ ] **Step 1: 更新导入和 QuestionCreateBody**

修改 `backend/app/api/qa.py` 顶部：

```python
from app.models import Question, Answer, Section, Chapter, Course, User, ClassTeacher
```

在 Pydantic schema 部分添加：

```python
class QuestionCreateBody(BaseModel):
    section_id: str
    title: str
    content: str
    quoted_text: str = ""
    class_id: str = ""
```

- [ ] **Step 2: 修改 create_question**

在 `create_question` 函数的 `Question(...)` 构造中添加 `class_id`：

```python
q = Question(
    asker_id=user["sub"],
    section_id=body.section_id,
    title=body.title,
    content=body.content,
    type="teacher",
    status="open",
    class_id=body.class_id or None,
)
```

- [ ] **Step 3: 修改 list_questions 权限过滤**

替换 `list_questions` 中 `user.get("role") != "admin"` 的条件：

```python
role = user.get("role", "student")
if role == "student":
    q = q.filter(Question.asker_id == user["sub"])
elif role == "teacher":
    # 查该教师管理的班级
    ct_classes = db.query(ClassTeacher.class_id).filter(
        ClassTeacher.teacher_id == user["sub"]
    ).all()
    class_ids = [c[0] for c in ct_classes]
    if class_ids:
        q = q.filter(Question.class_id.in_(class_ids))
    else:
        q = q.filter(Question.id == None)  # 无班级则返回空
# admin: 不加过滤
```

并在返回结果中添加 `class_id`：

```python
result.append({
    ...
    "class_id": qq.class_id,
    ...
})
```

- [ ] **Step 4: 修改 ai_ask 的 Question 创建**

在 `ai_ask` 的 `Question(...)` 构造中也添加 `class_id`（AI 提问也可选关联班级）：

```python
q = Question(
    asker_id=user["sub"],
    section_id=body.section_id,
    title=body.question[:80],
    content=body.question + (f"\n\n> {body.quoted_text}" if body.quoted_text else ""),
    type="ai",
    status="answered",
    class_id=body.class_id if hasattr(body, 'class_id') and body.class_id else None,
)
```

同时更新 `AIAskBody`：

```python
class AIAskBody(BaseModel):
    section_id: str
    question: str
    quoted_text: str = ""
    class_id: str = ""
```

### Task 5: 后端 — 新增用户列表端点（供前端选教师）

**Files:**
- Modify: `backend/app/api/users.py`

- [ ] **Step 1: 添加教师列表端点**

在 `backend/app/api/users.py` 中添加：

```python
@router.get("/teachers")
def list_teachers(
    db: Session = Depends(get_db),
    _: dict = Depends(get_current_user),
):
    """列出所有教师（供课程/班级编辑选择）"""
    teachers = db.query(User).filter(User.role.in_(["teacher", "admin"])).all()
    return {"code": 0, "data": [
        {"id": t.id, "name": t.name, "email": t.email, "role": t.role}
        for t in teachers
    ]}
```

需要导入 `User`：

```python
from app.models import User
```

### Task 6: 后端 — 新增学生查班级端点

**Files:**
- Modify: `backend/app/api/classes.py`

- [ ] **Step 1: 添加 /mine 端点**

在 `backend/app/api/classes.py` 中添加：

```python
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
```

### Task 7: 前端 — CourseEditor 新增授权教师区块

**Files:**
- Modify: `src/app/pages/CourseEditor.tsx`

- [ ] **Step 1: 添加状态和加载逻辑**

在 `CourseEditor` 组件内添加：

```typescript
// 授权教师
const [allTeachers, setAllTeachers] = useState<{id: string; name: string; email: string}[]>([]);
const [selectedTeacherIds, setSelectedTeacherIds] = useState<string[]>([]);

useEffect(() => {
  // 加载所有教师
  api.get('/users/teachers').then(res => {
    setAllTeachers(res.data?.data || []);
  }).catch(() => {});
  // 编辑模式加载已授权教师
  if (courseId) {
    api.get(`/courses/${courseId}/teachers`).then(res => {
      const tids = (res.data?.data || []).map((t: any) => t.id);
      setSelectedTeacherIds(tids);
    }).catch(() => {});
  }
}, [courseId]);
```

- [ ] **Step 2: 修改 handleSave 保存教师**

在 `handleSave` 函数末尾，保存成功后添加：

```typescript
// 保存授权教师（仅管理员 + 编辑模式）
if (courseId) {
  api.put(`/courses/${courseId}/teachers`, { teacher_ids: selectedTeacherIds }).catch(() => {});
}
```

- [ ] **Step 3: 在设置 Tab 中添加 UI**

在 CourseEditor 的 settings Tab 内，在"允许学生笔记"的 Switch 后面添加：

```tsx
<Separator />
<div className="space-y-3">
  <div className="space-y-0.5">
    <Label>授权教师</Label>
    <div className="text-sm text-muted-foreground">
      选择可以教授此课程的教师（班级只能分配授权教师）
    </div>
  </div>
  <div className="flex flex-wrap gap-2">
    {allTeachers.map(t => {
      const selected = selectedTeacherIds.includes(t.id);
      return (
        <Badge
          key={t.id}
          variant={selected ? 'default' : 'outline'}
          className="cursor-pointer"
          onClick={() => {
            setSelectedTeacherIds(prev =>
              selected ? prev.filter(id => id !== t.id) : [...prev, t.id]
            );
          }}
        >
          {t.name}
          {selected && <Check className="ml-1 h-3 w-3" />}
        </Badge>
      );
    })}
  </div>
  {allTeachers.length === 0 && (
    <p className="text-xs text-muted-foreground">暂无教师</p>
  )}
</div>
```

需要在 import 中添加 `Check`（已有）。

### Task 8: 前端 — ClassEditor 改造为多教师

**Files:**
- Modify: `src/app/pages/ClassEditor.tsx`

- [ ] **Step 1: 添加状态**

在 `ClassEditor` 组件内添加：

```typescript
// 教师选择
const [allTeachers, setAllTeachers] = useState<{id: string; name: string; email: string}[]>([]);
const [authorizedTeachers, setAuthorizedTeachers] = useState<{id: string; name: string; email: string}[]>([]);
const [selectedTeacherIds, setSelectedTeacherIds] = useState<string[]>([]);

// 加载所有教师
useEffect(() => {
  api.get('/users/teachers').then(res => {
    setAllTeachers(res.data?.data || []);
  }).catch(() => {});
}, []);

// 课程变化时加载授权教师
useEffect(() => {
  if (!courseId) { setAuthorizedTeachers([]); return; }
  api.get(`/courses/${courseId}/teachers`).then(res => {
    setAuthorizedTeachers(res.data?.data || []);
  }).catch(() => {});
}, [courseId]);

// 编辑模式加载已有班级教师
useEffect(() => {
  if (!classId) return;
  api.get(`/classes/${classId}`).then(res => {
    const c = res.data?.data;
    if (c) {
      setName(c.name || '');
      setDescription(c.description || '');
      setCourseId(c.course_id || '');
      setSemester(c.semester || '');
      setSelectedTeacherIds(c.teacher_ids || []);
    }
  }).catch(() => {});
}, [classId]);
```

- [ ] **Step 2: 修改 handleSubmit 传 teacher_ids**

在 payload 中添加 `teacher_ids`：

```typescript
const payload = { 
  name, description, course_id: courseId || null, semester,
  teacher_ids: selectedTeacherIds 
};
```

- [ ] **Step 3: 在 UI 中添加教师选择区块**

在学期选择后、保存按钮前添加：

```tsx
<div className="space-y-2">
  <Label>班级教师</Label>
  {courseId && authorizedTeachers.length > 0 ? (
    <div className="flex flex-wrap gap-2">
      {authorizedTeachers.map(t => {
        const selected = selectedTeacherIds.includes(t.id);
        return (
          <Badge
            key={t.id}
            variant={selected ? 'default' : 'outline'}
            className="cursor-pointer"
            onClick={() => {
              setSelectedTeacherIds(prev =>
                selected ? prev.filter(id => id !== t.id) : [...prev, t.id]
              );
            }}
          >
            {t.name}
            {selected && <Check className="ml-1 h-3 w-3" />}
          </Badge>
        );
      })}
    </div>
  ) : courseId ? (
    <p className="text-xs text-muted-foreground">该课程暂无授权教师，请先联系管理员在课程中授权教师</p>
  ) : (
    <p className="text-xs text-muted-foreground">请先选择关联课程</p>
  )}
</div>
```

需要在 import 中添加 `Badge` 和 `Check`（`Check` 已存在，只需添加 `Badge`：`import { Badge } from '../components/ui/badge';`）。

### Task 9: 前端 — CourseDetailView 传入 classId

**Files:**
- Modify: `src/app/components/CourseDetailView.tsx`
- Modify: `src/app/pages/CourseDetail.tsx`
- Modify: `src/app/components/QuestionDrawer.tsx`

- [ ] **Step 1: CourseDetailView 加载 classId**

在 `CourseDetailView` 组件中添加状态和加载逻辑：

```typescript
const [classId, setClassId] = useState<string | undefined>(undefined);

useEffect(() => {
  api.get('/classes/mine', { params: { course_id: courseId } }).then(res => {
    if (res.data?.data?.id) {
      setClassId(res.data.data.id);
    }
  }).catch(() => {});
}, [courseId]);
```

将 `classId` 传给 `CourseDetail`。

- [ ] **Step 2: CourseDetail 传递 classId**

在 `CourseDetail` 的 props 中添加：

```typescript
classId?: string;
```

传给 `QuestionDrawer`：

```tsx
<QuestionDrawer
  open={drawerOpen}
  onClose={() => setDrawerOpen(false)}
  sectionId={sectionId || (viewingChapter?.id || '')}
  courseId={course.id}
  classId={classId}
  defaultQuotedText={drawerQuotedText}
  defaultTab={drawerTab}
/>
```

- [ ] **Step 3: QuestionDrawer 接收并传递 classId**

在 `QuestionDrawer` 的 props 中添加：

```typescript
classId?: string;
```

修改 `handleAskTeacher` 和 `handleAskAI` 的 payload：

```typescript
// handleAskTeacher
const payload: any = {
  section_id: sectionId,
  title: question.trim().slice(0, 80),
  content: question.trim(),
  class_id: classId || '',
};
if (quotedText) {
  payload.content = question.trim() + '\n\n> ' + quotedText;
}

// handleAskAI 的 api.post 调用
const res = await api.post('/qa/ai/ask', {
  section_id: sectionId,
  question: question.trim(),
  quoted_text: quotedText,
  class_id: classId || '',
}, {
  timeout: 120000,
});
```

### Task 10: 前端 — QA 列表页接入真实 API

**Files:**
- Modify: `src/app/App.tsx`

- [ ] **Step 1: 重写 /qa 路由**

在 `App.tsx` 的 `/qa` case 中，用 API 调用替换 mock：

```typescript
case '/qa': {
  if (!currentUser) return null;
  
  const [qaQuestions, setQaQuestions] = useState<any[]>([]);
  const [qaLoading, setQaLoading] = useState(true);
  
  useEffect(() => {
    setQaLoading(true);
    api.get('/qa/questions', { params: { size: '100' } }).then(res => {
      const items = (res.data?.data || []).map((q: any) => ({
        id: q.id,
        userId: q.asker_name || '',
        courseId: q.course_id || '',
        chapterId: '',
        title: q.title,
        content: q.content,
        type: q.type,
        status: q.status,
        isPinned: false,
        answerCount: q.answer_count || 0,
        createdAt: q.created_at || new Date().toISOString(),
        updatedAt: q.created_at || new Date().toISOString(),
      }));
      setQaQuestions(items);
    }).catch(() => {
      setQaQuestions([]);
    }).finally(() => setQaLoading(false));
  }, []);
  
  if (qaLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">{t('common.loading')}</div>
      </div>
    );
  }
  
  return (
    <QA
      questions={qaQuestions}
      courses={apiCourses}
      userRole={currentUser.role}
      onViewQuestion={(questionId) => navigate(`/qa/${questionId}`)}
    />
  );
}
```

由于 `/qa` 路由在 `renderPage` 的 switch case 中，但使用了 hooks——需要改为组件方式。在 `renderPage` 外层提取：

在 `App` 组件中新增一个 route 组件模式。将 `/qa` 的逻辑抽取到 `App.tsx` 顶部或使用 inline 方式——由于 App.tsx 使用 switch 渲染模式，最简方案是将 QA 页面改为独立加载组件。

实际做法：在 `renderPage` 中 `/qa` 部分使用 `useEffect` 加载。但由于 hooks 在 switch case 中不能用，需要一个 wrapper。

**改为**：在 route switch 之前创建一个 `QARouteWrapper` 组件：

```typescript
function QARouteWrapper({ 
  userRole, courses, onViewQuestion 
}: { 
  userRole: string; courses: CourseType[]; onViewQuestion: (id: string) => void 
}) {
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get('/qa/questions', { params: { size: '100' } }).then(res => {
      setQuestions((res.data?.data || []).map((q: any) => ({
        id: q.id,
        userId: q.asker_name || '',
        courseId: q.course_id || '',
        chapterId: '',
        title: q.title,
        content: q.content,
        type: q.type,
        status: q.status,
        isPinned: false,
        createdAt: q.created_at || new Date().toISOString(),
        updatedAt: q.created_at || new Date().toISOString(),
      })));
    }).catch(() => setQuestions([])).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-pulse">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <QA questions={questions} courses={courses} userRole={userRole} onViewQuestion={onViewQuestion} />
  );
}
```

然后在 switch case 中：

```typescript
case '/qa': {
  if (!currentUser) return null;
  return (
    <QARouteWrapper
      userRole={currentUser.role}
      courses={apiCourses}
      onViewQuestion={(questionId) => navigate(`/qa/${questionId}`)}
    />
  );
}
```

由于 `t` 函数在 QARouteWrapper 中需要使用——通过 `useTranslation` 获取。用 `import { useTranslation } from 'react-i18next'`。

### Task 11: 前端 — 问题详情页接入真实 API

**Files:**
- Modify: `src/app/App.tsx`
- Modify: `src/app/pages/QuestionDetail.tsx`

- [ ] **Step 1: 创建 QuestionDetailRouteWrapper**

在 `App.tsx` 中新增：

```typescript
function QuestionDetailRouteWrapper({
  questionId, courses, userRole, userId, onBack
}: {
  questionId: string; courses: CourseType[]; userRole: UserRole; userId: string; onBack: () => void;
}) {
  const { t } = useTranslation();
  const [question, setQuestion] = useState<any>(null);
  const [answers, setAnswers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadDetail = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/qa/questions/${questionId}`);
      const d = res.data?.data;
      if (d) {
        setQuestion({
          id: d.id,
          userId: d.asker_name || '',
          courseId: d.course_id || '',
          title: d.title,
          content: d.content,
          type: d.type,
          status: d.status,
          isPinned: false,
          createdAt: d.created_at || new Date().toISOString(),
          updatedAt: d.created_at || new Date().toISOString(),
        });
        setAnswers((d.answers || []).map((a: any) => ({
          id: a.id,
          questionId: questionId,
          userId: a.answerer_name || '',
          content: a.content,
          isTeacher: !a.is_ai_generated,
          isAI: a.is_ai_generated,
          upvotes: 0,
          downvotes: 0,
          createdAt: a.created_at || new Date().toISOString(),
        })));
      }
    } catch {
      toast.error('问题不存在');
      onBack();
    }
    setLoading(false);
  };

  useEffect(() => { loadDetail(); }, [questionId]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-pulse">{t('common.loading')}</div>
      </div>
    );
  }

  if (!question) return null;

  const course = courses.find(c => c.id === question.courseId) || { id: '', title: '未知课程' } as any;

  return (
    <QuestionDetail
      question={question}
      answers={answers}
      course={course}
      userRole={userRole}
      userId={userId}
      onBack={onBack}
      onAddAnswer={async (content) => {
        try {
          await api.post(`/qa/questions/${questionId}/answers`, { content });
          toast.success(t('qa.answerSubmitted'));
          loadDetail(); // 刷新
        } catch {
          toast.error('回答提交失败');
        }
      }}
      onTogglePin={() => toast.info('功能开发中')}
      onResolveQuestion={() => toast.info('功能开发中')}
      onVote={() => {}}
    />
  );
}
```

- [ ] **Step 2: 在 switch case 中替换**

替换原来的 `/qa/` 路由为：

```typescript
if (currentRoute.startsWith('/qa/')) {
  if (!currentUser) return null;
  const questionId = currentRoute.split('/')[2];
  return (
    <QuestionDetailRouteWrapper
      questionId={questionId}
      courses={apiCourses}
      userRole={currentUser.role}
      userId={currentUser.id}
      onBack={() => navigate('/qa')}
    />
  );
}
```

需要添加 `QuestionDetailRouteWrapper` 的导入（它在 App.tsx 内定义，所以无需导入）。需要在 `UserRole` 类型上添加正确的 import——从 `../lib/types` 导入 `UserRole`。

### Task 12: 验证全链路

- [ ] **Step 1: 启动后端**

```bash
cd backend && python -m app.main
```

- [ ] **Step 2: 启动前端**

```bash
npm run dev
```

- [ ] **Step 3: 端到端测试**

1. 管理员登录 → 编辑课程 → 在"设置"Tab 中勾选授权教师 → 保存
2. 管理员/教师创建班级 → 选择课程 → 选择教师（Badge 多选）→ 保存 → 导入学生
3. 学生登录 → 进入课程 → 选中文字 → 问老师 → 提交问题
4. 教师登录 → QA 页面 → 看到学生的问题 → 点击进入详情 → 输入回答 → 提交
5. 学生刷新 QA 页面 → 看到问题状态变为"已回答" → 点击查看详情 → 看到教师的回答
