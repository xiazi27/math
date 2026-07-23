# 管理员课程管理功能设计文档

**日期**: 2026-07-23
**状态**: 已批准

---

## 1. 背景与目标

Interactive Learning Platform 的 Admin 页面已有用户管理和 RAG 索引管理两个功能模块，"课程管理"tab 目前为占位状态。本功能在 Admin 页面中实现完整的课程管理能力，包括课程列表、搜索筛选、创建、编辑和删除。

## 2. 范围

### 2.1 包含

- Admin 页面"课程管理"tab 中的课程列表表格（分页、搜索、状态筛选）
- 复用已有 CourseEditor 组件进行课程创建和编辑
- 课程删除功能（仅 admin）
- 后端 courses API 完整实现（CRUD）
- 前端 adminService 扩展

### 2.2 不包含

- CourseEditor 的修改（已完善，直接复用）
- 课程内容（章节/段落）的批量管理
- 课程审批流程

## 3. 架构设计

### 3.1 组件关系

```
Admin.tsx（课程管理 tab）
  ├── 搜索/筛选栏
  │     ├── Input（标题搜索）
  │     └── Select（状态筛选：全部/draft/published/archived）
  ├── Table（课程列表）
  │     ├── 列：标题、教师、章节数、状态Badge、创建时间、操作
  │     ├── 操作：查看、编辑（→ CourseEditor）、删除、切换发布状态
  │     └── 分页
  ├── 创建按钮 → 导航至 /courses/new/edit → CourseEditor ✅ 已存在
  ├── 编辑按钮 → 导航至 /courses/:id/edit → CourseEditor ✅ 已存在
  └── 删除确认弹窗
```

### 3.2 数据流

```
Admin.tsx
  ├── useEffect → fetchCourses(page, status, search) → GET /api/v1/admin/courses
  ├── handleDelete → deleteCourse(id) → DELETE /api/v1/courses/:id
  ├── handleToggleStatus → updateCourse(id, {status}) → PUT /api/v1/courses/:id
  └── 创建/编辑 → 导航到路由 → CourseEditor 自行处理保存
```

## 4. 后端 API

### 4.1 实现现有 stub 端点

以下端点在 `backend/app/api/courses.py` 中已有签名，需补充实现：

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/api/v1/courses/` | 课程列表（分页+搜索+状态筛选） | 登录用户 |
| GET | `/api/v1/courses/{id}` | 课程详情+章节大纲 | 登录用户 |
| POST | `/api/v1/courses/` | 创建课程 | teacher, admin |
| PUT | `/api/v1/courses/{id}` | 更新课程 | teacher, admin |
| DELETE | `/api/v1/courses/{id}` | 删除课程（级联删除章节/段落） | admin |

### 4.2 新增管理端课程列表端点

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/api/v1/admin/courses` | 管理端课程列表（含教师名、章节数） | admin |

### 4.3 数据库模型

已有模型（无需修改）：
- `Course`: id, title, description, teacher_id, cover_url, status, enable_lean_prover, lean_prover_placement, created_at, updated_at
- `Chapter`: id, course_id, title, sort_order, created_at, updated_at
- `Section`: id, chapter_id, title, content, content_type, sort_order, ...

## 5. 前端变更

### 5.1 adminService.ts 扩展

```typescript
// 新增接口
export interface AdminCourse {
  id: string;
  title: string;
  description: string;
  teacher_name: string;  // join 查询
  status: 'draft' | 'published' | 'archived';
  chapter_count: number;
  cover_url: string | null;
  created_at: string | null;
}

// 新增函数
fetchCourses(page, size, status, search): Promise<{courses, pagination}>
deleteCourse(courseId): Promise<void>
updateCourseStatus(courseId, status): Promise<void>
```

### 5.2 Admin.tsx 修改

替换 `TabsContent value="courses"` 中的占位内容为完整的课程管理界面：
- 搜索+筛选栏
- Table 列表（shadcn/ui Table 组件）
- 状态 Badge（draft=灰色, published=绿色, archived=橙色）
- 操作按钮组（编辑、切换状态、删除）
- 分页控件
- 删除确认 Dialog

### 5.3 i18n 扩展

新增 i18n key（zh.json / en.json）：
- `admin.courseTitle` - 课程标题
- `admin.courseStatus` - 状态
- `admin.courseTeacher` - 教师
- `admin.courseChapters` - 章节数
- `admin.filterByStatus` - 按状态筛选
- `admin.allStatus` - 全部状态
- `admin.statusDraft` - 草稿
- `admin.statusPublished` - 已发布
- `admin.statusArchived` - 已归档
- `admin.editCourse` - 编辑课程
- `admin.deleteCourse` - 删除课程
- `admin.confirmDeleteCourse` - 确认删除课程
- `admin.confirmDeleteCourseDesc` - 删除课程描述文本
- `admin.courseDeleted` - 课程已删除
- `admin.courseStatusChanged` - 状态已更新
- `admin.noCourses` - 暂无课程
- `admin.createCourse` - 创建课程
- `admin.viewCourse` - 查看课程

## 6. 权限矩阵

| 操作 | student | teacher | admin |
|------|---------|---------|-------|
| 查看课程列表 | ✓ | ✓ | ✓ |
| 创建课程 | ✗ | ✓ | ✓ |
| 编辑自己创建的课程 | ✗ | ✓ | ✓ |
| 编辑任意课程 | ✗ | ✗ | ✓ |
| 删除课程 | ✗ | ✗ | ✓ |
| 切换课程状态 | ✗ | ✓（自己的） | ✓ |

## 7. 实现步骤

1. 实现后端 courses.py 所有 stub 端点
2. 新增后端 admin courses 列表端点
3. 扩展前端 adminService.ts
4. 修改 Admin.tsx 课程管理 tab
5. 扩展 i18n 翻译文件
6. 端到端验证
