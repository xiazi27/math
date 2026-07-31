# 教师问答系统设计文档

**日期**: 2026-07-30  
**状态**: 已确认

## 概述

实现"向老师提问"核心闭环：学生提问 → 教师回答。同时引入课程-教师绑定和班级多教师管理。

## 一、数据模型变更

### 1.1 新表 `course_teachers` — 课程授权教师

```
course_teachers
├── id (String, PK, UUID)
├── course_id (String, FK → courses.id)
├── teacher_id (String, FK → users.id)
├── created_at (DateTime)
└── UNIQUE(course_id, teacher_id)
```

管理员在课程编辑页绑定该课程授权哪些教师。

### 1.2 新表 `class_teachers` — 班级教师（多对多）

```
class_teachers
├── id (String, PK, UUID)
├── class_id (String, FK → classes.id, ON DELETE CASCADE)
├── teacher_id (String, FK → users.id)
├── created_at (DateTime)
└── UNIQUE(class_id, teacher_id)
```

添加教师时校验：`teacher_id` 必须在对应课程的 `course_teachers` 中。

### 1.3 `classes` 表删除 `teacher_id` 字段

用 `class_teachers` 替代。数据迁移：将旧的 `classes.teacher_id` 迁移到 `class_teachers`。

### 1.4 `questions` 表新增 `class_id`

```
questions 新增：
├── class_id (String, FK → classes.id, nullable=True)
```

## 二、权限模型

| 角色 | 可见问题范围 |
|------|-------------|
| 学生 | `asker_id == self` |
| 教师 | `class_teachers.teacher_id == self` → 对应的 class_ids → `Question.class_id in (class_ids)` |
| 管理员 | 全部，无过滤 |

## 三、API 设计

### 3.1 课程教师管理

**`GET /api/v1/courses/{course_id}/teachers`**
- 权限：管理员、课程授权教师
- 返回：`[{ id, name, email }]`

**`PUT /api/v1/courses/{course_id}/teachers`**
- 权限：管理员
- Body：`{ teacher_ids: string[] }`
- 行为：全量替换（删掉旧的，写入新的）

### 3.2 班级教师管理

**`GET /api/v1/classes/{class_id}`** — 扩展返回

返回新增 `teacher_ids: string[]` 和 `teachers: [{ id, name }]`

**`PUT /api/v1/classes/{class_id}/teachers`**
- 权限：管理员 + 该班级的教师
- Body：`{ teacher_ids: string[] }`
- 校验：teacher_ids 中每位教师必须在课程的 `course_teachers` 里

**`POST /api/v1/classes/`** — 创建班级

支持传入 `teacher_ids`。

### 3.3 提问改造

**`POST /api/v1/qa/questions`** — QuestionCreateBody 新增

- `class_id: str` — 学生所属班级

**`GET /api/v1/qa/questions`** — 权限过滤

- 教师：查自己名下的班级 → 这些班级的问题
- 返回已有字段，新增 `class_id`、`asker_name`

### 3.4 现有接口无变化

- `POST /api/v1/qa/questions/{id}/answers` — 教师回答 ✅
- `GET /api/v1/qa/questions/{id}` — 问题详情 ✅
- `POST /api/v1/qa/ai/ask` — AI 提问 ✅

## 四、前端改动

### 4.1 CourseEditor — 新增"授权教师"区块

管理员编辑课程时，新增一个多选组件：
- 左边：系统中所有教师
- 右边：已授权的教师列表
- 保存时调用 `PUT /courses/{id}/teachers`

### 4.2 ClassEditor — 教师多选

- 选择课程后，自动加载该课程的授权教师列表
- 教师选择从单选改为多选（Checkbox 或 Badge 列表）
- 可选择 0 到多个教师

### 4.3 CourseDetailView — 传入 classId

- 学生进入课程详情页时，查询该学生+该课程下的班级
- 新增 `api.get('/classes/mine?course_id=xxx')` 或复用现有接口
- 将 `classId` 传给 `CourseDetail` → `QuestionDrawer`

### 4.4 QA 列表页（/qa 路由）

- 用 `api.get('/qa/questions', { size: '100' })` 替换 mock `getQuestions()`
- 适配后端返回的字段名

### 4.5 问题详情页（/qa/:id 路由）

- 用 `api.get('/qa/questions/{id}')` 加载详情和答案
- 教师回答：`api.post('/qa/questions/{id}/answers', { content })`
- 移除 mock 本地写入逻辑

### 4.6 QuestionDrawer — 传 class_id

- 接收 `classId` prop
- 调用 `POST /qa/questions` 和 `POST /qa/ai/ask` 时传入 `class_id`

## 五、不改的部分

- `QAPanel`（课程内旧版问答组件）
- `QuestionDrawer` 的 AI 提问逻辑
- 旧 mock 存储代码（保留不删）

## 六、实施顺序

1. 后端数据模型（新增表 + 迁移）
2. 后端 API（course_teachers、class_teachers、qa 权限改造）
3. 前端 CourseEditor 授权教师
4. 前端 ClassEditor 多教师
5. 前端 QA 页面真实数据接入
6. 前端问题详情接入 API
7. 前端 QuestionDrawer 传 class_id
8. 联调验证
