# 数学类交互式学习平台（含 LLM 强化）— 技术计划书

> **版本**: v2.0
> **日期**: 2026-07-17
> **状态**: 设计阶段，待审批

---

## 目录

1. [项目概述](#1-项目概述)
2. [系统总体架构](#2-系统总体架构)
3. [数据库设计](#3-数据库设计)
4. [API 设计](#4-api-设计)
5. [前端架构](#5-前端架构)
6. [RAG Pipeline 设计](#6-rag-pipeline-设计)
7. [Lean 定理验证服务](#7-lean-定理验证服务)
8. [习题系统与成就](#8-习题系统与成就)
9. [试卷与组卷](#9-试卷与组卷)
10. [班级管理](#10-班级管理)
11. [知识图谱](#11-知识图谱)
12. [Docker Compose 部署配置](#12-docker-compose-部署配置)
13. [项目目录结构](#13-项目目录结构)
14. [页面级 Mock 数据设计](#14-页面级-mock-数据设计)
15. [实施阶段计划](#15-实施阶段计划)

---

## 1. 项目概述

### 1.1 项目定位

为数学类课程构建一个交互式学习平台，集成 LLM 驱动的 AI 答疑、RAG 检索增强生成、Lean 4 定理证明器（含游戏化交互）、习题系统与认知诊断、成就/徽章体系、组卷与阅卷、知识图谱可视化、班级管理，支持中英双语界面。

### 1.2 目标用户与角色

| 角色 | 核心能力 |
|------|---------|
| **学生 Student** | 注册/登录、选课、阅读讲义（含可视化组件+知识图谱）、做练习、AI/教师答疑、笔记管理、学习进度、代码实训、Lean 交互证明、游戏化证明关卡、认知诊断查看、成就/徽章收集、试卷自测 |
| **教师 Teacher** | 发布/编辑课程与讲义、管理章节与段落（含可视化组件嵌入）、管理习题（AI 生成 + 手动导入）、组卷、AI+人工阅卷、导出试卷/数据、回答学生提问、查看班级进度、管理代码实训（含学生工作流记录）、管理班级（含模板导入导出）、配置 Lean 证明器嵌入 |
| **管理员 Admin** | 管理用户与角色、课程目录、RAG 检索源状态、平台统计、班级管理、证明游戏关卡维护 |

### 1.3 技术栈

| 层 | 技术选型 |
|---|---------|
| **前端** | React 18 + TypeScript, Vite 6, Tailwind CSS 4, Zustand, React Router v7, react-i18next, D3.js/vis-network (知识图谱), KaTeX, CodeMirror 6 (Lean 编辑器) |
| **后端** | Python 3.12, FastAPI, SQLAlchemy 2.0, Alembic, Pydantic v2, Celery (异步阅卷/索引导出) |
| **数据库** | PostgreSQL 16 |
| **向量库** | ChromaDB（独立容器） |
| **缓存** | Redis 7 |
| **LLM** | OpenAI / Anthropic API（后端封装，习题生成 + AI 答疑 + AI 阅卷） |
| **定理验证** | Lean 4 + mathlib4（Docker 容器，Flask 微服务，支持交互式证明 + 游戏关卡） |
| **可视化** | Python matplotlib/plotly (服务端渲染) 或前端 D3.js/ECharts |
| **导出** | WeasyPrint / Puppeteer (PDF), openpyxl (Excel 批量导出) |
| **反向代理** | Nginx |
| **容器编排** | Docker Compose |
| **认证** | JWT (access + refresh token) |

### 1.4 双语支持

- 范围：UI 文案层面（按钮、标签、菜单、提示等）
- 方案：react-i18next + JSON 语言包（`zh.json` / `en.json`）
- 内容按创建时语言存储，不强制双版本

---

## 2. 系统总体架构

### 2.1 架构图

```
                    ┌──────────────────────┐
                    │   Nginx (反向代理)    │
                    │   :80 → 各服务        │
                    └──────┬───────────────┘
                           │
          ┌────────────────┼──────────────────┐
          │                │                  │
   ┌──────┴──────┐  ┌─────┴─────┐   ┌───────┴───────┐
   │  Frontend   │  │  Backend  │   │  Lean Container│
   │  Vite Dev   │  │  FastAPI  │   │  :8003         │
   │  :5173      │  │  :8000    │   │  + Game Server │
   └─────────────┘  └─────┬─────┘   └───────────────┘
                           │
          ┌────────────────┼──────────────────┐
          │                │                  │
   ┌──────┴──────┐  ┌─────┴─────┐   ┌───────┴───────┐
   │ PostgreSQL  │  │ ChromaDB  │   │  Redis        │
   │ :5432       │  │ :8001     │   │  :6379        │
   └─────────────┘  └───────────┘   └───────────────┘
```

### 2.2 关键设计决策

| 决策点 | 选择 | 理由 |
|--------|------|------|
| 数据库 | PostgreSQL 16 | 原型即可用，生产无需迁移 |
| 向量库 | ChromaDB 独立容器 | 与嵌入式 API 一致，升级无痛 |
| 容器编排 | Docker Compose | 一键 `docker compose up` 启动全栈 |
| 前端 Mock 模式 | `VITE_MOCK=true` 环境变量 | 原型可独立运行，无需后端 |
| API 风格 | RESTful JSON + OpenAPI | 前端直接调用，调试方便 |
| 认证 | JWT access (30min) + refresh (7d) | 无状态，适合原型扩展 |
| 异步任务 | Celery + Redis | 阅卷、索引导出、PDF 生成 |
| Lean 通信 | HTTP REST (Flask) | 解耦，Lean 可独立升级 |
| 知识图谱 | 前端 D3.js + 后端关系计算 | 可视化灵活，支持交互 |
| 可视化组件 | iframe 沙箱 + 后端渲染 | 安全隔离 Python/JS 用户代码 |

---

## 3. 数据库设计

### 3.1 PostgreSQL 核心表（完整版）

```
users
├── id (PK, UUID)
├── email (UNIQUE, NOT NULL)
├── password_hash (NOT NULL)
├── name (NOT NULL)
├── avatar_url
├── bio                          -- 个人简介
├── role: ENUM('student', 'teacher', 'admin')
├── lang: ENUM('zh', 'en'), DEFAULT 'zh'
├── created_at
└── updated_at

classes                               -- 班级
├── id (PK, UUID)
├── name (NOT NULL)
├── description
├── teacher_id (FK → users.id)        -- 班主任
├── created_at
└── updated_at

class_members                          -- 班级成员
├── id (PK, UUID)
├── class_id (FK → classes.id, ON DELETE CASCADE)
├── user_id (FK → users.id)
├── UNIQUE(class_id, user_id)
├── joined_at
└── created_at

courses
├── id (PK, UUID)
├── title (NOT NULL)
├── description
├── teacher_id (FK → users.id)
├── cover_url
├── status: ENUM('draft', 'published', 'archived')
├── enable_lean_prover (BOOLEAN, DEFAULT false)   -- 是否启用 Lean 证明器
├── lean_prover_placement: ENUM('inline', 'sidebar', 'none')
├── created_at
└── updated_at

chapters
├── id (PK, UUID)
├── course_id (FK → courses.id, ON DELETE CASCADE)
├── title (NOT NULL)
├── sort_order (INT)
├── created_at
└── updated_at

sections                                -- 段落
├── id (PK, UUID)
├── chapter_id (FK → chapters.id, ON DELETE CASCADE)
├── title (NOT NULL)
├── content (JSONB)                     -- { text, katex_expressions[], visual_components[] }
├── content_type: ENUM('text', 'katex', 'code', 'visualization', 'lean_proof')
├── sort_order (INT)
├── knowledge_graph_nodes (JSONB)        -- 知识图谱节点定义 [{id, label, weight}]
├── knowledge_graph_edges (JSONB)        -- 知识图谱边定义 [{source, target, relation}]
├── lean_exercise_config (JSONB)         -- Lean 证明练习配置（若 content_type='lean_proof'）
├── created_at
└── updated_at

visual_components                        -- 可视化组件
├── id (PK, UUID)
├── owner_type: ENUM('section', 'exercise')  -- 归属类型
├── owner_id (UUID)                      -- 归属 ID
├── title
├── component_type: ENUM('image', 'python_plot', 'js_canvas', 'iframe')
├── source_code (TEXT)                   -- Python/JS 源码
├── rendered_output_url                  -- 预渲染结果 URL
├── sort_order (INT)
├── created_at
└── updated_at

enrollments
├── id (PK, UUID)
├── user_id (FK → users.id)
├── course_id (FK → courses.id)
├── progress (FLOAT, DEFAULT 0.0)
├── last_section_id (FK → sections.id)
├── completed_at
├── UNIQUE(user_id, course_id)
├── created_at
└── updated_at

notes
├── id (PK, UUID)
├── user_id (FK → users.id)
├── section_id (FK → sections.id)
├── content (TEXT, NOT NULL)
├── tags (TEXT[])
├── is_excerpted (BOOLEAN, DEFAULT false)
├── created_at
└── updated_at

questions                               -- 问答
├── id (PK, UUID)
├── asker_id (FK → users.id)
├── section_id (FK → sections.id, nullable)
├── title (NOT NULL)
├── content (TEXT, NOT NULL)
├── type: ENUM('ai', 'teacher')
├── status: ENUM('open', 'solved', 'pinned')
├── created_at
└── updated_at

answers
├── id (PK, UUID)
├── question_id (FK → questions.id, ON DELETE CASCADE)
├── answerer_id (FK → users.id, nullable)    -- NULL 表示 AI 回答
├── content (TEXT, NOT NULL)
├── is_ai_generated (BOOLEAN, DEFAULT false)
├── sources (JSONB)                           -- AI 回答的来源引用 [{type, title, chapter}]
├── feedback: ENUM('none', 'helpful', 'unhelpful')  -- 学生反馈
├── is_follow_up (BOOLEAN, DEFAULT false)
├── created_at
└── updated_at

--------------------------------------------------------------------
-- 习题系统
--------------------------------------------------------------------

exercises                               -- 习题（独立于试卷）
├── id (PK, UUID)
├── creator_id (FK → users.id)
├── course_id (FK → courses.id, nullable)
├── section_id (FK → sections.id, nullable)
├── title (NOT NULL)
├── description (TEXT)
├── question_content (JSONB)            -- { text, katex_expressions[], visual_component_ids[] }
├── exercise_type: ENUM('single_choice', 'multiple_choice', 'fill_blank', 'proof', 'coding', 'short_answer')
├── difficulty: ENUM('easy', 'medium', 'hard')
├── tags (TEXT[])
├── source: ENUM('ai_generated', 'teacher_imported', 'manual')
├── correct_answer (JSONB)              -- 正确答案（结构依题型而定）
├── hints (TEXT[])                       -- 提示数组
├── created_at
└── updated_at

exercise_attempts                       -- 学生答题记录
├── id (PK, UUID)
├── exercise_id (FK → exercises.id)
├── user_id (FK → users.id)
├── test_paper_id (FK → test_papers.id, nullable)  -- 若来自试卷
├── student_answer (JSONB)
├── is_correct (BOOLEAN)
├── score (FLOAT, nullable)              -- 得分（仅试卷中的习题有分值）
├── time_spent_seconds (INT)
├── attempt_number (INT)
├── created_at
└── updated_at

--------------------------------------------------------------------
-- 试卷系统
--------------------------------------------------------------------

test_papers                             -- 试卷
├── id (PK, UUID)
├── creator_id (FK → users.id)
├── title (NOT NULL)
├── description (TEXT)
├── course_id (FK → courses.id, nullable)
├── status: ENUM('draft', 'published', 'archived')
├── total_score (FLOAT)                  -- 总分
├── time_limit_minutes (INT)             -- 考试时长
├── created_at
└── updated_at

test_paper_items                        -- 试卷中的习题（含分值）
├── id (PK, UUID)
├── test_paper_id (FK → test_papers.id, ON DELETE CASCADE)
├── exercise_id (FK → exercises.id)
├── score (FLOAT, NOT NULL)              -- 本题在试卷中的分值
├── sort_order (INT)
└── UNIQUE(test_paper_id, exercise_id)

test_paper_submissions                  -- 学生交卷记录
├── id (PK, UUID)
├── test_paper_id (FK → test_papers.id)
├── user_id (FK → users.id)
├── status: ENUM('in_progress', 'submitted', 'grading', 'graded')
├── total_score (FLOAT, nullable)        -- AI/人工阅卷后总分
├── grading_type: ENUM('ai', 'manual', 'hybrid')
├── grader_id (FK → users.id, nullable)  -- 阅卷人
├── submitted_at
├── graded_at
├── created_at
└── updated_at

--------------------------------------------------------------------
-- 成就与认知诊断
--------------------------------------------------------------------

badges                                  -- 徽章定义
├── id (PK, UUID)
├── name (NOT NULL)
├── description
├── icon_url
├── category: ENUM('course', 'exercise', 'proof', 'code_lab', 'social', 'streak')
├── unlock_criteria (JSONB)             -- { metric, threshold, ... }
├── created_at
└── updated_at

user_badges                             -- 用户获得的徽章
├── id (PK, UUID)
├── user_id (FK → users.id)
├── badge_id (FK → badges.id)
├── unlocked_at
└── UNIQUE(user_id, badge_id)

cognitive_diagnosis                     -- 认知诊断（按课程/知识点维度）
├── id (PK, UUID)
├── user_id (FK → users.id)
├── course_id (FK → courses.id)
├── knowledge_point (TEXT)              -- 知识点名称
├── mastery_level (FLOAT)               -- 掌握程度 0.0 ~ 1.0
├── confidence (FLOAT)                  -- 置信度 0.0 ~ 1.0
├── last_assessed_at
├── created_at
└── updated_at

--------------------------------------------------------------------
-- 实训 & Lean 证明游戏
--------------------------------------------------------------------

code_labs
├── id (PK, UUID)
├── course_id (FK → courses.id, nullable)
├── title (NOT NULL)
├── description (TEXT)
├── git_repo_url
├── created_by (FK → users.id)
├── created_at
└── updated_at

code_lab_submissions                    -- 含工作流运行记录
├── id (PK, UUID)
├── lab_id (FK → code_labs.id)
├── user_id (FK → users.id)
├── status: ENUM('pending', 'running', 'success', 'failed')
├── workflow_runs (JSONB)               -- [{run_id, trigger, start_time, end_time, status, log_summary}]
├── run_log (JSONB)
├── submitted_at
├── created_at
└── updated_at

lean_games                        -- 证明游戏世界（仿 NNG）
├── id (PK, UUID)
├── title (NOT NULL)
├── description (TEXT)
├── sort_order (INT)
├── created_by (FK → users.id)
├── created_at
└── updated_at

lean_game_levels                        -- 证明游戏关卡
├── id (PK, UUID)
├── world_id (FK → lean_games.id, ON DELETE CASCADE)
├── title (NOT NULL)
├── description (TEXT)                   -- 关卡说明
├── template_code (TEXT)                -- 初始代码模板
├── expected_theorem (TEXT)             -- 预期定理签名
├── hints (TEXT[])
├── sort_order (INT)
├── difficulty (INT, DEFAULT 1)
├── created_at
└── updated_at

lean_game_progress                      -- 学生游戏进度
├── id (PK, UUID)
├── user_id (FK → users.id)
├── level_id (FK → lean_game_levels.id)
├── status: ENUM('locked', 'unlocked', 'in_progress', 'completed')
├── best_solution (TEXT)                -- 最佳证明代码
├── attempts (INT, DEFAULT 0)
├── completed_at
└── UNIQUE(user_id, level_id)

--------------------------------------------------------------------
-- RAG
--------------------------------------------------------------------

rag_index_status
├── id (PK, UUID)
├── source_type: ENUM('notes', 'sections', 'qa_history', 'exercises')
├── source_id (UUID)
├── indexing_status: ENUM('pending', 'indexing', 'completed', 'failed')
├── last_indexed_at
├── error_message (TEXT)
├── created_at
└── updated_at
```

### 3.2 ChromaDB 向量 Collections

| Collection | 内容 | Embedding 维度 |
|---|---|---|
| `course_sections` | 所有已发布讲义段落 | 768 |
| `student_notes` | 学生笔记文本 | 768 |
| `qa_history` | 问答对（去敏后用于检索增强） | 768 |
| `exercises` | 习题内容（用于 AI 相似题推荐） | 768 |

---

## 4. API 设计

### 4.1 路由结构（完整版）

```
/api/v1
├── /auth
│   ├── POST   /register
│   ├── POST   /login
│   ├── POST   /refresh
│   └── GET    /me
│
├── /users
│   ├── GET    /{id}                          # 用户公开信息
│   ├── GET    /{id}/profile                  # 用户完整主页（含认知诊断+成就）
│   ├── PUT    /me                            # 更新个人信息
│   ├── GET    /{id}/badges                   # 用户徽章列表
│   └── GET    /{id}/cognitive-diagnosis      # 认知诊断数据
│
├── /courses
│   ├── GET    /                              # 课程列表（分页+搜索+筛选）
│   ├── POST   /                              # [Teacher/Admin] 创建课程（含详情配置）
│   ├── GET    /{id}                          # 课程详情+章节大纲
│   ├── PUT    /{id}                          # [Teacher/Admin] 更新课程
│   ├── DELETE /{id}                          # [Admin] 删除课程
│   ├── GET    /{id}/chapters                 # 章节列表
│   ├── POST   /{id}/chapters                 # [Teacher] 添加章节
│   ├── PUT    /chapters/{id}                 # [Teacher] 编辑章节
│   ├── DELETE /chapters/{id}                 # [Teacher] 删除章节
│   ├── GET    /chapters/{id}/sections        # 段落列表（阅读视图，含知识图谱数据）
│   ├── POST   /chapters/{id}/sections        # [Teacher] 添加段落（含可视化组件）
│   ├── PUT    /sections/{id}                 # [Teacher] 编辑段落
│   ├── DELETE /sections/{id}                 # [Teacher] 删除段落
│   ├── GET    /{id}/knowledge-graph          # 课程全局知识图谱
│   └── POST   /{id}/generate-knowledge-graph # [Teacher] AI 生成知识图谱
│
├── /visual-components
│   ├── POST   /                              # [Teacher] 创建可视化组件
│   ├── PUT    /{id}                          # [Teacher] 编辑
│   ├── DELETE /{id}                          # [Teacher] 删除
│   └── POST   /{id}/render                   # 触发服务端渲染（Python/JS → 图片/SVG）
│
├── /enrollments
│   ├── POST   /
│   ├── GET    /my
│   └── PUT    /{id}/progress
│
├── /notes
│   ├── GET    /
│   ├── POST   /
│   ├── PUT    /{id}
│   ├── DELETE /{id}
│   └── GET    /{id}
│
├── /qa
│   ├── POST   /questions
│   ├── GET    /questions                      # 我的问题列表（含筛选+分页）
│   ├── GET    /questions/{id}                 # 问题详情+所有回答（含AI来源引用）
│   ├── POST   /questions/{id}/follow-up
│   ├── POST   /questions/{id}/answers        # [Teacher] 回答问题
│   ├── PUT    /questions/{id}/status          # [Teacher] 置顶/已解决
│   └── POST   /ai/ask                         # AI 答疑（RAG+LLM）
│
├── /exercises
│   ├── GET    /                              # 习题列表（按课程/标签/难度/来源筛选）
│   ├── POST   /                              # [Teacher] 手动创建习题
│   ├── POST   /import                        # [Teacher] 批量导入习题 (JSON/CSV)
│   ├── POST   /generate                      # [Teacher] AI 从课程段落生成习题
│   ├── GET    /{id}                          # 习题详情
│   ├── PUT    /{id}                          # [Teacher] 编辑
│   ├── DELETE /{id}                          # [Teacher] 删除
│   ├── POST   /{id}/attempt                  # [Student] 提交答案
│   └── GET    /my-attempts                   # [Student] 我的答题记录
│
├── /test-papers
│   ├── GET    /                              # 试卷列表
│   ├── POST   /                              # [Teacher] 创建试卷
│   ├── GET    /{id}                          # 试卷详情（含习题列表+分值）
│   ├── PUT    /{id}                          # [Teacher] 编辑试卷
│   ├── DELETE /{id}                          # [Teacher] 删除
│   ├── POST   /{id}/items                    # [Teacher] 添加习题到试卷（含分值）
│   ├── DELETE /{id}/items/{item_id}          # [Teacher] 移除
│   ├── POST   /{id}/start                    # [Student] 开始作答
│   ├── POST   /{id}/submit                   # [Student] 交卷
│   ├── GET    /{id}/submissions              # [Teacher] 查看所有提交
│   ├── GET    /{id}/submissions/{sub_id}     # 具体提交详情
│   ├── POST   /{id}/submissions/{sub_id}/grade # [Teacher] 阅卷
│   ├── POST   /{id}/submissions/{sub_id}/ai-grade # [Teacher] 触发AI阅卷
│   ├── GET    /{id}/export/pdf               # 导出试卷 PDF
│   ├── GET    /{id}/submissions/export/csv   # 批量导出成绩 CSV
│   └── GET    /{id}/submissions/export/pdf   # 批量导出答卷 PDF
│
├── /code-labs
│   ├── GET    /
│   ├── GET    /{id}                          # 任务详情
│   ├── POST   /                              # [Teacher] 创建
│   ├── POST   /{id}/submit                   # [Student] 提交
│   ├── GET    /{id}/submissions              # [Teacher] 全部提交+工作流记录
│   └── GET    /{id}/submissions/{sub_id}     # 单个提交详情+工作流历史
│
├── /lean
│   ├── POST   /verify                        # 提交 Lean 代码验证
│   ├── POST   /interactive                   # 交互式证明（逐步验证+goal 反馈）
│   ├── GET    /games                         # 证明游戏列表
│   ├── GET    /games/{id}/levels             # 关卡列表
│   ├── GET    /game/levels/{id}              # 关卡详情+模板代码
│   ├── POST   /game/levels/{id}/submit       # 提交关卡证明
│   ├── GET    /game/progress                 # 我的游戏进度
│   ├── POST   /games                         # [Admin/Teacher] 创建游戏
│   ├── POST   /game/levels                   # [Admin/Teacher] 创建关卡
│   └── PUT    /game/levels/{id}              # [Admin/Teacher] 编辑关卡
│
├── /badges
│   ├── GET    /                              # 全部徽章定义
│   ├── POST   /                              # [Admin] 创建徽章
│   └── GET    /my                            # 我的徽章
│
├── /classes
│   ├── GET    /                              # 班级列表（教师看自己班，管理员看全部）
│   ├── POST   /                              # [Teacher/Admin] 创建班级
│   ├── GET    /{id}                          # 班级详情（名称+成员列表+搜索）
│   ├── PUT    /{id}                          # [Teacher/Admin] 编辑班级
│   ├── DELETE /{id}                          # [Admin] 删除班级
│   ├── POST   /{id}/members                  # 添加成员
│   ├── DELETE /{id}/members/{user_id}        # 移除成员
│   ├── POST   /{id}/import                   # 模板导入成员 (CSV/Excel)
│   └── GET    /{id}/export                   # 模板导出成员列表
│
└── /admin
    ├── GET    /users
    ├── PUT    /users/{id}/role
    ├── GET    /courses
    ├── GET    /rag/status
    ├── POST   /rag/reindex
    └── GET    /stats
```

### 4.2 统一响应格式

```json
{
  "code": 0,
  "message": "ok",
  "data": { ... },
  "pagination": { "page": 1, "size": 20, "total": 156 }
}
```

### 4.3 错误码约定（新增）

| Code | HTTP | 含义 |
|------|------|------|
| 0 | 200 | 成功 |
| 1001 | 400 | 参数校验失败 |
| 1002 | 401 | 未登录 / token 过期 |
| 1003 | 403 | 无权限（角色不符） |
| 1004 | 404 | 资源不存在 |
| 1005 | 409 | 冲突 |
| 2001 | 500 | RAG 检索服务异常 |
| 2002 | 500 | LLM 调用失败 |
| 2003 | 500 | Lean 验证服务不可用 |
| 2004 | 500 | 习题生成失败 |
| 2005 | 500 | PDF 导出失败 |
| 2006 | 500 | 可视化组件渲染失败 |

---

## 5. 前端架构

### 5.1 目录结构

```
frontend/
├── Dockerfile
├── package.json
├── vite.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── index.html
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── i18n/
    │   ├── index.ts
    │   ├── zh.json
    │   └── en.json
    ├── routes/
    │   ├── index.tsx              # 路由定义
    │   └── guards.tsx             # 角色鉴权 HOC
    ├── layouts/
    │   ├── MainLayout.tsx         # 顶栏 + 侧边导航 + 内容区
    │   └── AuthLayout.tsx         # 登录/注册布局
    ├── pages/
    │   ├── LoginPage.tsx
    │   ├── RegisterPage.tsx
    │   ├── DashboardPage.tsx      # 角色自适应面板
    │   ├── CourseListPage.tsx
    │   ├── CourseDetailPage.tsx   # 章节+段落+右侧问答/证明器
    │   ├── CourseCreatePage.tsx   # [Teacher] 创建/编辑课程详情
    │   ├── UserProfilePage.tsx    # 用户主页（信息+认知诊断+成就）
    │   ├── NotesPage.tsx
    │   ├── QAPage.tsx             # 问答中心
    │   ├── QADetailPage.tsx       # 问题详情页
    │   ├── ExercisesPage.tsx      # 习题列表+筛选
    │   ├── ExerciseDetailPage.tsx # 习题详情+作答
    │   ├── TestPapersPage.tsx     # 试卷列表
    │   ├── TestPaperDetailPage.tsx # 试卷详情+组卷界面
    │   ├── TestPaperTakePage.tsx  # [Student] 在线答题
    │   ├── TestPaperGradePage.tsx # [Teacher] 阅卷界面
    │   ├── CodeLabsPage.tsx
    │   ├── CodeLabDetailPage.tsx  # 实训任务详情+工作流记录
    │   ├── LeanGamePage.tsx       # 证明游戏/关卡
    │   ├── ClassesPage.tsx        # [Teacher/Admin] 班级列表
    │   ├── ClassDetailPage.tsx    # 班级详情+成员管理
    │   └── AdminPage.tsx
    ├── components/
    │   ├── ui/                    # 通用 UI
    │   │   ├── Button.tsx
    │   │   ├── Card.tsx
    │   │   ├── Input.tsx
    │   │   ├── Modal.tsx
    │   │   ├── Toast.tsx
    │   │   ├── Table.tsx
    │   │   ├── Pagination.tsx
    │   │   ├── EmptyState.tsx
    │   │   ├── LoadingSpinner.tsx
    │   │   ├── ErrorAlert.tsx
    │   │   ├── Badge.tsx           # 徽章展示组件
    │   │   ├── FileUpload.tsx      # 文件上传（导入习题/成员）
    │   │   ├── FilterBar.tsx       # 通用筛选器
    │   │   └── ThemeToggle.tsx
    │   ├── layout/
    │   │   ├── Topbar.tsx
    │   │   └── Sidebar.tsx
    │   ├── course/
    │   │   ├── CourseCard.tsx
    │   │   ├── ChapterList.tsx
    │   │   ├── SectionReader.tsx   # 段落阅读（含可视化组件渲染+Lean嵌入）
    │   │   ├── KnowledgeGraph.tsx  # 知识图谱可视化 (D3.js)
    │   │   ├── VisualComponent.tsx # 可视化组件渲染器
    │   │   └── LeanProver.tsx      # 内嵌 Lean 交互证明器 (CodeMirror 6)
    │   ├── qa/
    │   │   ├── QuestionPanel.tsx
    │   │   ├── AIAnswer.tsx        # AI 答案 + source chips + 反馈
    │   │   ├── TeacherAnswer.tsx   # 教师回答 + 跟进回复线程
    │   │   └── QuestionStatusBadge.tsx
    │   ├── notes/
    │   │   ├── NoteCard.tsx
    │   │   └── NoteEditor.tsx
    │   ├── exercises/
    │   │   ├── ExerciseCard.tsx
    │   │   ├── ExerciseForm.tsx    # 创建/导入习题表单
    │   │   ├── ExercisePlayer.tsx  # 答题交互组件（按题型适配）
    │   │   └── ExerciseImport.tsx  # 批量导入界面
    │   ├── test-papers/
    │   │   ├── TestPaperCard.tsx
    │   │   ├── TestPaperBuilder.tsx # 组卷界面（拖拽习题+设分值）
    │   │   ├── TestPaperPlayer.tsx  # 答题界面
    │   │   ├── GradingPanel.tsx     # 阅卷面板（AI+人工）
    │   │   └── ExportButtons.tsx    # PDF/CSV 导出按钮
    │   ├── code-lab/
    │   │   ├── CodeLabCard.tsx
    │   │   └── WorkflowRuns.tsx    # 工作流运行记录列表
    │   ├── lean-game/
    │   │   ├── WorldCard.tsx
    │   │   ├── LevelCard.tsx
    │   │   └── GameProver.tsx      # 游戏化证明交互组件
    │   ├── classes/
    │   │   ├── ClassCard.tsx
    │   │   ├── MemberList.tsx
    │   │   └── MemberImportExport.tsx
    │   ├── profile/
    │   │   ├── CognitiveRadar.tsx  # 认知诊断雷达图
    │   │   ├── BadgeCollection.tsx # 徽章收集墙
    │   │   └── AchievementTimeline.tsx
    │   └── admin/
    │       ├── UserTable.tsx
    │       └── RAGStatusPanel.tsx
    ├── stores/
    │   ├── authStore.ts
    │   ├── courseStore.ts
    │   ├── noteStore.ts
    │   ├── qaStore.ts
    │   ├── exerciseStore.ts
    │   ├── testPaperStore.ts
    │   ├── classStore.ts
    │   ├── leanGameStore.ts
    │   ├── badgeStore.ts
    │   └── mockData.ts             # 全量种子数据
    ├── hooks/
    │   ├── useAuth.ts
    │   ├── useDebounce.ts
    │   ├── useMediaQuery.ts
    │   └── usePagination.ts
    ├── services/
    │   ├── api.ts
    │   ├── authService.ts
    │   ├── courseService.ts
    │   ├── noteService.ts
    │   ├── qaService.ts
    │   ├── exerciseService.ts
    │   ├── testPaperService.ts
    │   ├── codeLabService.ts
    │   ├── leanService.ts
    │   ├── classService.ts
    │   └── adminService.ts
    ├── types/
    │   └── index.ts
    └── utils/
        ├── cn.ts
        └── constants.ts
```

### 5.2 核心页面组件层级

#### 课程详情页（CourseDetailPage）

```
CourseDetailPage
├── Topbar (课程标题 + 面包屑 + 进度)
├── SplitPane (三栏可调)
│   ├── Left: ChapterSidebar
│   │   ├── ChapterTree (可折叠章节树)
│   │   └── KnowledgeGraphToggle → KnowledgeGraph (全屏模态)
│   ├── Center: SectionReader
│   │   ├── SectionTitle + NavButtons (上一段/下一段)
│   │   ├── ContentRenderer
│   │   │   ├── RichText + KaTeX
│   │   │   ├── VisualComponent[] (图片/Python图/JS动画)
│   │   │   └── LeanProver (内嵌证明器，可选)
│   │   └── ActionBar
│   │       ├── "摘录为笔记"
│   │       ├── "做练习题"
│   │       └── "AI提问"
│   └── Right: SidePanel (Tab切换)
│       ├── Tab: AI答疑
│       │   ├── ContextSelector (讲义/笔记/两者)
│       │   ├── ChatInput + SendButton
│       │   └── AnswerBlock (Markdown + SourceChips + 👍👎)
│       ├── Tab: 教师答疑
│       │   ├── QuestionList (筛选+状态badge)
│       │   └── QuestionDetail (回答线程)
│       ├── Tab: 知识图谱 (小型内嵌版)
│       └── Tab: Lean证明器 (全功能版，侧边栏模式)
└── KnowledgeGraphModal (全屏，D3.js 交互)
    ├── GraphCanvas (节点/边/缩放/拖拽)
    ├── NodeDetailPopover (点击节点 → 知识点详情+跳转)
    └── Legend + FilterControls
```

#### 用户主页（UserProfilePage）

```
UserProfilePage
├── ProfileHeader (头像 + 姓名 + 角色 + bio)
├── TabBar: 概览 | 认知诊断 | 成就徽章 | 学习记录
├── Tab: 概览
│   ├── StatCards (课程数/习题数/证明数/徽章数)
│   └── RecentActivity (时间线)
├── Tab: 认知诊断
│   ├── CourseSelector (切换课程)
│   ├── CognitiveRadar (雷达图, D3.js/Recharts)
│   └── KnowledgePointList (按掌握度排序)
├── Tab: 成就徽章
│   ├── BadgeCollection (网格，已获得/未获得)
│   └── BadgeDetailModal (徽章详情+解锁条件)
└── Tab: 学习记录
    ├── ExerciseHistory (答题记录分页表)
    └── TestPaperHistory (试卷成绩折线图)
```

#### 试卷详情/组卷页（TestPaperDetailPage）

```
TestPaperDetailPage
├── Header (试卷标题/描述/总分/时长)
├── TestPaperBuilder
│   ├── Left: ExercisePool (可筛选可搜索的习题池)
│   │   ├── FilterBar (课程/标签/难度/题型/来源)
│   │   ├── ExerciseCard[] (可拖拽)
│   │   └── AI生成按钮
│   └── Right: PaperComposition
│       ├── ItemList (已添加习题 + 分值输入)
│       ├── DragDropZone (拖拽排序)
│       ├── TotalScore (自动求和)
│       └── ActionButtons (保存/发布/预览/导出PDF)
└── SubmissionsTab
    ├── SubmissionTable (学生/状态/得分/时间)
    ├── ExportButtons (CSV批量 / PDF批量)
    └── GradingView → GradingPanel (逐题阅卷)
```

#### 问题详情页（QADetailPage）

```
QADetailPage
├── QuestionHeader
│   ├── Title + StatusBadge (open/solved/pinned)
│   ├── AskerInfo + Time
│   └── QuestionContent (Markdown + KaTeX)
├── AnswerThread
│   ├── AIAnswer (若有)
│   │   ├── Content + SourceChips[]
│   │   ├── FeedbackButtons (👍/👎)
│   │   └── "补充提问" 按钮
│   ├── TeacherAnswer[] (多个)
│   │   ├── AnswererAvatar + Name + Time
│   │   ├── Content
│   │   └── FollowUpReplies[] (追问线程，缩进)
│   └── TeacherActionBar (置顶/标记已解决/补充AI回答)
└── ReplyBox (底部固定)
    ├── TextEditor (Markdown + KaTeX)
    └── SubmitButton
```

### 5.3 路由设计（完整版）

| 路径 | 页面 | 权限 |
|------|------|------|
| `/login` | 登录 | 公开 |
| `/register` | 注册 | 公开 |
| `/dashboard` | 角色自适应面板 | 已登录 |
| `/courses` | 课程目录 | 已登录 |
| `/courses/new` | 创建课程 | teacher, admin |
| `/courses/:id/edit` | 编辑课程 | teacher, admin |
| `/courses/:id` | 课程详情 | 已登录 |
| `/notes` | 我的笔记 | 已登录 |
| `/qa` | 问答中心 | 已登录 |
| `/qa/:id` | 问题详情 | 已登录 |
| `/exercises` | 习题列表 | 已登录 |
| `/exercises/:id` | 习题详情+作答 | 已登录 |
| `/test-papers` | 试卷列表 | 已登录 |
| `/test-papers/new` | 组卷 | teacher, admin |
| `/test-papers/:id` | 试卷详情+组卷编辑 | teacher, admin |
| `/test-papers/:id/take` | 在线答题 | student |
| `/test-papers/:id/grade/:subId` | 阅卷 | teacher |
| `/code-labs` | 代码实训列表 | 已登录 |
| `/code-labs/:id` | 实训详情+工作流 | 已登录 |
| `/lean-game` | 证明游戏列表 | 已登录 |
| `/lean-game/:gameId` | 关卡列表 | 已登录 |
| `/lean-game/:gameId/:levelId` | 证明关卡 | 已登录 |
| `/profile/:id` | 用户主页 | 已登录 |
| `/classes` | 班级列表 | teacher, admin |
| `/classes/:id` | 班级详情 | teacher, admin |
| `/admin` | 管理面板 | admin |

---

## 6. RAG Pipeline 设计

（保持 v1.0 设计不变，略。新增 exercises collection 用于习题相似题推荐。）

---

## 7. Lean 定理验证服务（增强版）

### 7.1 三种 Lean 集成模式

| 模式 | 入口 | 描述 |
|------|------|------|
| **API 验证** | `/api/v1/lean/verify` | 提交代码片段，返回验证结果。用于代码实训、习题自动判分。 |
| **交互式证明器** | `/api/v1/lean/interactive` | 逐步验证，返回当前 goal 列表。教师可嵌入课程段落（inline/sidebar）。前端使用 CodeMirror 6 + Lean 语法高亮。 |
| **游戏化证明** | `/api/v1/lean/game/*` | 仿 [NNG4](https://adam.math.hhu.de/#/g/leanprover-community/NNG4) 的世界/关卡系统。每个关卡提供模板代码 + 预期定理，逐步解锁。进度持久化。 |

### 7.2 交互式证明器 UI 流程

```
┌─────────────────────────────────────────────┐
│  Lean 交互证明器                              │
│                                             │
│  ┌─────────────────────────────────────────┐│
│  │ Goal 面板                                ││
│  │ ⊢ ∀ a b : ℕ, a + b = b + a             ││
│  │                                          ││
│  │ Context:                                ││
│  │   a b : ℕ                               ││
│  │   IH: ∀ b, a + b = b + a               ││
│  └─────────────────────────────────────────┘│
│                                              │
│  ┌─────────────────────────────────────────┐│
│  │ CodeMirror 6 Editor (Lean syntax)       ││
│  │                                          ││
│  │ theorem add_comm (a b : ℕ) :            ││
│  │   a + b = b + a := by                   ││
│  │   induction a with                       ││
│  │   | zero =>                              ││
│  │     simp                                 ││
│  │   | succ a ih =>                         ││
│  │     simp [ih]                            ││
│  └─────────────────────────────────────────┘│
│                                              │
│  [▶ Run]  [Reset]  [Hint]                   │
│  Status: ✅ Verified (342ms)                 │
│  Error: -                                    │
└─────────────────────────────────────────────┘
```

### 7.3 游戏化证明器设计（Lean Game）

**世界 & 关卡树示例：**

```
🌍 自然数算术 (Nat Arithmetic)
├── 🔒 1.1 加法交换律 (add_comm)
├── 🔓 1.2 加法结合律 (add_assoc)
├── ✅ 1.3 乘法交换律 (mul_comm)
└── 🔒 1.4 分配律 (mul_add)

🌍 命题逻辑 (Propositional Logic)
├── 🔒 2.1 → 的传递性
├── 🔒 2.2 ∧ 的交换律
└── 🔒 2.3 德摩根律

🌍 集合论基础 (Set Theory)
...
```

**关卡交互流程：**

```
用户进入关卡
    │
    ▼
┌─────────────────────────────────────┐
│ LevelDetailPage                     │
│                                     │
│ Title: "1.1 加法交换律"              │
│ Description: 证明 ∀ a b, a+b = b+a  │
│                                     │
│ Template Code (左) + Goals (右上)    │
│                                     │
│ 每提交一次，验证：                  │
│  ✅ 全部 goal 闭合 → 解锁下一关      │
│  ❌ 编译错误 → 显示错误行            │
│  🔄 部分 goal 闭合 → 显示剩余 goal  │
│                                     │
│ 消耗 hints: [显示类型] [展开定义]    │
│ 最佳记录: 3 attempts, 245ms         │
└─────────────────────────────────────┘
```

**关卡数据维护：**
- 教师/管理员通过管理界面创建世界和关卡
- 关卡定义：模板代码 + 预期定理签名 + 提示列表
- 系统验证：提交代码是否包含预期定理且无编译错误
- 每个关卡可绑定徽章（完成即解锁）

---

## 8. 习题系统与成就

### 8.1 习题生命周期

```
习题创建
├── 方式1: 教师手动创建 (ExerciseForm)
├── 方式2: 教师批量导入 (CSV/JSON, ExerciseImport)
└── 方式3: AI 从段落生成
    │   教师选择课程段落 → 后端调用 LLM
    │   → 返回候选习题列表 → 教师审核/编辑 → 发布
    └── 接口: POST /api/v1/exercises/generate
         Body: { section_id, count, types[], difficulty }

习题使用
├── 嵌入课程段落 (作为"课后练习")
├── 加入试卷 (赋分值)
└── 独立练习 (学生自测，不计分)

习题作答 → 记录 exercise_attempts → 更新 cognitive_diagnosis
```

### 8.2 AI 习题生成 Prompt 设计

```
System: 你是数学教育专家。根据以下讲义段落，生成 {count} 道{difficulty}难度的习题。
支持的题型：{types}。每道题需包含：题干、选项(选择题)、正确答案、解析、提示。

Context: {section_content}

Output JSON Schema:
[{
  "title": "...",
  "description": "...",
  "question_content": {...},
  "exercise_type": "single_choice",
  "difficulty": "medium",
  "correct_answer": {...},
  "hints": ["..."]
}]
```

### 8.3 成就/徽章体系

**徽章类别与示例：**

| 类别 | 示例徽章 | 解锁条件 |
|------|---------|---------|
| **course** | 🏅 微积分入门 | 完成"微积分I"课程 |
| **course** | 🎓 数学达人 | 完成 3 门课程 |
| **exercise** | ✏️ 勤学苦练 | 累计完成 100 道习题 |
| **exercise** | 🎯 满分学霸 | 某试卷获得满分 |
| **proof** | 🔰 证明新手 | 完成第 1 个 Lean 游戏关卡 |
| **proof** | ⚡ 证明大师 | 完成全部 Lean 游戏关卡 |
| **code_lab** | 💻 实训先锋 | 完成 5 次代码实训任务 |
| **social** | 💬 乐于助人 | 回答 10 个教师答疑问题 |
| **streak** | 🔥 连续 7 天 | 连续 7 天有学习记录 |

**徽章数据流：**

```
事件触发 (答题/完成课程/通过关卡...)
    → BadgeService.checkUnlock(user_id, event)
    → 遍历 badges 表 WHERE category = event.category
    → 检查 unlock_criteria 是否满足
    → 满足且未获得 → INSERT user_badges + Toast 通知
```

### 8.4 认知诊断

```
认知诊断数据来源:
├── exercise_attempts (答题正误 + 耗时)
├── test_paper_submissions (试卷得分)
├── lean_game_progress (证明完成度)
└── course_progress (学习进度)

更新机制:
- 每次答题后异步更新对应 knowledge_point 的 mastery_level
- 使用简单贝叶斯知识追踪 (BKT) 模型或 ELO 变体
- 前端雷达图按课程展示各知识点的掌握程度
```

---

## 9. 试卷与组卷

### 9.1 试卷生命周期

```
教师组卷
├── 1. 创建试卷 (标题/描述/课程绑定/时长)
├── 2. 添加习题 (从习题池拖拽或搜索添加)
├── 3. 设置每题分值 (自动求和为总分)
├── 4. 排序调整
├── 5. 发布 (status → published)
└── 6. 导出试卷 PDF

学生作答
├── 1. 浏览试卷列表 → 开始作答
├── 2. 逐题作答 (计时器运行)
├── 3. 交卷 (status → submitted)
└── 4. 查看成绩 (阅卷完成后)

阅卷
├── AI 阅卷: 客观题自动判分 + 主观题 LLM 评估
├── 人工阅卷: 教师逐题打分 (GradingPanel)
├── 混合模式: AI 预打分 → 教师审核调整
└── 发布成绩 → 通知学生

导出
├── 单份答卷 → PDF
├── 全部答卷 → CSV (含每题得分/总分/用时)
└── 全部答卷 → 批量下载 PDF (ZIP)
```

### 9.2 组卷界面（TestPaperBuilder）详细设计

```
┌──────────────────────────────────────────────────────────────┐
│  组卷: "微积分期中考试"                   总分: 100 | 时长: 90min │
├────────────────────────┬─────────────────────────────────────┤
│  习题池 (可筛选)         │  已选习题                              │
│                         │                                      │
│  [搜索...]  [课程▼]      │  1. (10分) 求函数 f(x)=x² 的导数       │
│  [题型▼]   [难度▼]       │     [单选题] [easy]  ─  [×]            │
│  [来源▼]                │                                      │
│                         │  2. (15分) 证明拉格朗日中值定理          │
│  ┌─────────────────┐    │     [证明题] [hard]  ─  [×]            │
│  │ 习题卡片 1       │    │                                      │
│  │ 求极限 lim(x→0)  │    │  3. (20分) ...                       │
│  │ [填空] [medium]  │    │                                      │
│  │ [拖拽添加]       │    │  ─────────────────────               │
│  └─────────────────┘    │  总分: 45 / 100  ⚠ 未达满分             │
│  ┌─────────────────┐    │                                      │
│  │ 习题卡片 2       │    │  [保存草稿] [发布] [预览] [导出PDF]      │
│  │ ...              │    │                                      │
│  └─────────────────┘    │                                      │
│                         │                                      │
│  [AI生成更多习题]        │                                      │
└─────────────────────────┴─────────────────────────────────────┘
```

---

## 10. 班级管理

### 10.1 班级数据模型

```
班级 (class)
├── 基本信息: 名称、描述、班主任
├── 成员列表: 学生 + 教师
└── 关联内容: 课程（可选）

功能:
├── 创建班级 + 手动添加成员
├── 模板导入: 下载 CSV/Excel 模板 → 填写 → 上传
├── 模板导出: 导出当前成员列表为 CSV/Excel
├── 成员搜索: 按姓名/邮箱筛选
├── 点击成员 → 跳转用户主页 (可公开部分)
└── 班级进度: 查看班级整体课程完成情况 (可选)
```

### 10.2 班级详情页布局

```
ClassDetailPage
├── ClassHeader
│   ├── ClassName + Description
│   ├── MemberCount + CourseCount
│   └── ActionButtons [导入成员] [导出成员] [编辑班级]
├── SearchBar (搜索成员)
├── MemberTable
│   ├── Avatar + Name (可点击→ProfilePage)
│   ├── Email
│   ├── Role
│   ├── JoinedDate
│   └── Actions [移除]
└── Pagination
```

### 10.3 成员导入导出格式

**CSV 模板：**

```csv
name,email,role
张三,zhangsan@example.com,student
李四,lisi@example.com,student
```

**导出列：**

```csv
name,email,role,joined_at
张三,zhangsan@example.com,student,2026-07-01
李四,lisi@example.com,student,2026-07-03
```

---

## 11. 知识图谱

### 11.1 知识图谱定义

每个课程段落可定义知识点节点和关系边：

```json
// sections.knowledge_graph_nodes
[
  { "id": "derivative", "label": "导数", "weight": 1.0 },
  { "id": "limit", "label": "极限", "weight": 0.8 },
  { "id": "continuity", "label": "连续", "weight": 0.6 }
]

// sections.knowledge_graph_edges
[
  { "source": "limit", "target": "derivative", "relation": "前置知识" },
  { "source": "continuity", "target": "derivative", "relation": "相关概念" }
]
```

### 11.2 知识图谱可视化

- **单段落视图**：右侧 Tab 小型知识图谱
- **课程全局视图**：合并所有段落的节点和边，全屏模态
- **交互**：D3.js force-directed graph，节点大小=权重，拖拽/缩放，点击节点展开详情+跳转关联段落
- **AI 生成**：教师可选择课程 → 调用 LLM 分析章节内容 → 自动建议知识点节点和关系 → 教师审核调整

### 11.3 知识图谱在前端的实现

```
KnowledgeGraph.tsx
├── 使用 d3-force 力导向布局
├── 节点: 圆形 + 标签, 按权重调整半径
├── 边: 带箭头连线 + 关系标签
├── 交互: 拖拽/缩放/节点点击→popover
└── 联动: 点击节点 → 跳转对应章节段落
```

---

## 12. Docker Compose 部署配置

### 12.1 服务清单（修订）

| 服务 | 镜像 | 端口 | 用途 |
|------|------|------|------|
| `frontend` | node:20 + Vite | 5173 | React SPA |
| `backend` | python:3.12 + FastAPI | 8000 | REST API / RAG / LLM / 习题生成 / 阅卷 |
| `celery_worker` | python:3.12 | - | 异步任务 (PDF导出/AI阅卷/批量索引导出) |
| `postgres` | postgres:16-alpine | 5432 | 业务数据 |
| `chromadb` | chromadb/chroma | 8001 | 向量存储 |
| `redis` | redis:7-alpine | 6379 | 缓存 / Celery broker |
| `lean` | 自定义 (lean4 + lake) | 8003 | 定理验证 + 游戏服务 |
| `nginx` | nginx:alpine | 80 | 反向代理 |

### 12.2 docker-compose.yml（关键服务）

```yaml
services:
  backend:
    # ... 同上
    environment:
      - CELERY_BROKER_URL=redis://redis:6379/0
      # ... 同上

  celery_worker:
    build:
      context: ./backend
      dockerfile: Dockerfile
    command: celery -A app.celery_app worker --loglevel=info
    environment:
      - DATABASE_URL=postgresql://user:pass@postgres:5432/ilearn
      - CELERY_BROKER_URL=redis://redis:6379/0
      - LLM_API_KEY=${LLM_API_KEY}
    depends_on:
      - postgres
      - redis
```

---

## 13. 项目目录结构（修订）

```
interactive-learning-platform/
├── docker-compose.yml
├── nginx.conf
├── .env
├── README.md
├── PLAN.md
│
├── frontend/
│   └── src/
│       ├── pages/         (23 个页面)
│       └── components/    (ui/ + 12 个业务组件目录)
│
├── backend/
│   └── app/
│       ├── celery_app.py           # Celery 配置
│       ├── services/
│       │   ├── exercise_service.py  # 习题 CRUD + AI生成
│       │   ├── test_paper_service.py # 组卷 + 阅卷 + 导出
│       │   ├── badge_service.py     # 徽章检测 + 解锁
│       │   ├── cognitive_service.py # 认知诊断计算
│       │   ├── knowledge_graph_service.py
│       │   ├── class_service.py
│       │   ├── lean_game_service.py
│       │   └── export_service.py    # PDF/CSV 导出
│       └── api/
│           ├── exercises.py
│           ├── test_papers.py
│           ├── badges.py
│           ├── classes.py
│           ├── lean_game.py
│           └── users.py
│
├── lean-verifier/
│   ├── server.py           # 增强: /verify + /interactive + /game/*
│   └── game_levels/        # 预置游戏关卡定义 (JSON)
│
└── docs/
    ├── architecture.md
    ├── api-spec.md
    ├── database-schema.md
    └── mock-data-design.md
```

---

## 14. 页面级 Mock 数据设计

### 14.1 种子数据概览

原型阶段 `mockData.ts` 提供以下种子数据，每个列表场景均覆盖 **空态、单条、多条** 三种状态。

### 14.2 课程与章节示例（至少一章详细展开）

```
课程1: "微积分 I — 从极限到导数"
├── 教师: 李教授
├── 状态: published
├── 章节1: "函数与极限"
│   ├── 段落1.1: "函数的概念"
│   │   ├── 内容: 富文本 + KaTeX: $$f(x) = x^2$$
│   │   ├── 可视化组件: 函数图像 (matplotlib 渲染 SVG)
│   │   ├── 知识图谱节点: [函数, 定义域, 值域]
│   │   └── Lean嵌入: inline (简单函数定义示例)
│   ├── 段落1.2: "极限的直观理解"
│   │   ├── 内容: 富文本 + KaTeX: $$\lim_{x \to 0} \frac{\sin x}{x} = 1$$
│   │   ├── 可视化组件: 极限动画 (JS Canvas)
│   │   ├── 知识图谱节点: [极限, 左极限, 右极限]
│   │   └── 知识图谱边: [函数→极限 (前置)]
│   └── 段落1.3: "极限的严格定义 (ε-δ)"
│       ├── 内容: 富文本 + KaTeX
│       ├── 知识图谱节点: [ε-δ定义, 柯西收敛]
│       └── Lean嵌入: sidebar (尝试证明极限唯一性)
├── 章节2: "导数与微分"
│   ├── 段落2.1: "导数的定义"
│   ├── 段落2.2: "求导法则"
│   └── 段落2.3: "中值定理"
└── 章节3: "导数的应用"
    ├── 段落3.1: "函数单调性"
    ├── 段落3.2: "极值与最值"
    └── 段落3.3: "洛必达法则"

课程2: "线性代数"
课程3: "概率论与数理统计"
```

### 14.3 习题种子数据

```
习题池 (15+ 条):
├── 题型覆盖: 单选题 x4, 多选题 x2, 填空题 x3, 证明题 x3, 编程题 x2, 简答题 x1
├── 难度: easy x5, medium x6, hard x4
├── 来源: ai_generated x8, teacher_imported x5, manual x2
└── 关联: 部分绑定到"微积分 I"的段落

示例:
├── 习题1: "函数 f(x)=|x| 在 x=0 处是否可导？" [单选题] [easy] [来自AI生成]
├── 习题2: "证明：若 f 在 [a,b] 连续且 f(a)f(b)<0，则存在 c∈(a,b) 使 f(c)=0" [证明题] [hard] [教师导入]
└── 习题3: "用 Python 实现牛顿法求根" [编程题] [medium] [教师导入]
```

### 14.4 问答种子数据

```
问题列表 (8+ 条):
├── 问题1: "ε-δ 定义中为什么要求对任意 ε>0？" [AI答疑] [status: open]
│   ├── AI回答: 含来源引用 ["微积分 I, 章节1, 段落1.3"]
│   └── 反馈: 👍 (helpful)
├── 问题2: "拉格朗日中值定理和罗尔定理的关系？" [教师答疑] [status: solved]
│   ├── 教师回答: 李教授
│   ├── 学生追问: "能否给一个具体例子？"
│   └── 教师追加回复: 含 KaTeX 示例
├── 问题3: "链式法则的直观理解" [AI答疑] [status: open]
│   └── AI回答: 含 2 个来源引用
└── ...
```

### 14.5 代码实训种子数据（含工作流记录）

```
实训任务1: "用 Python 实现数值积分"
├── Git Repo: https://github.com/example/numerical-integration
├── 提交1: 学生A
│   ├── status: success
│   └── workflow_runs:
│       ├── Run #1: 2026-07-15 10:30 → passed, 2.3s
│       ├── Run #2: 2026-07-15 14:20 → failed, 1.8s (test_integration_failure)
│       └── Run #3: 2026-07-16 09:15 → passed, 2.1s
├── 提交2: 学生B
│   ├── status: running
│   └── workflow_runs:
│       └── Run #1: 2026-07-17 08:00 → running...
└── 提交3: 学生C
    ├── status: failed
    └── workflow_runs:
        ├── Run #1 → failed
        └── Run #2 → failed
```

### 14.6 试卷种子数据

```
试卷1: "微积分 I 期中考试"
├── 总分: 100 | 时长: 90min
├── 题目1: 单选题 (10分) "f(x)=x²的导数是？"
├── 题目2: 填空题 (15分) "lim(x→0)sinx/x = ___"
├── 题目3: 证明题 (25分) "证明罗尔定理"
├── ...
├── 提交记录: 学生A (已阅卷, 88分), 学生B (待阅卷), 学生C (作答中)
└── 导出: [导出PDF] [导出CSV] [批量导出]

试卷2: "微积分 I 期末综合测试" (草稿)
```

### 14.7 班级种子数据

```
班级1: "2026春-数学A班"
├── 班主任: 李教授
├── 成员: 15名学生 + 1名助教
└── 关联课程: 微积分 I

班级2: "2026春-数学B班"
├── 班主任: 王教授
└── 成员: 12名学生
```

### 14.8 徽章种子数据

```
徽章定义 (10+):
├── 🏅 微积分入门: 完成"微积分 I"课程
├── 🎓 数学达人: 完成 3 门课程
├── ✏️ 勤学苦练: 累计完成 100 道习题
├── 🎯 满分学霸: 某试卷满分
├── 🔰 证明新手: 完成第1个 Lean 游戏关卡
├── ⚡ 证明大师: 完成全部关卡
├── 💻 实训先锋: 完成 5 次代码实训
├── 💬 乐于助人: 回答 10 个问题
├── 🔥 连续7天: 连续7天有学习记录
└── 🧠 知识图谱: 解锁课程全部知识节点

当前用户 (学生A):
├── 已获得: 🏅 微积分入门, ✏️ 勤学苦练, 🔥 连续7天
└── 未获得: (灰显) 🎯 满分学霸, 💻 实训先锋, ...
```

### 14.9 认知诊断种子数据

```
学生A 的认知诊断 (微积分 I):
├── 函数概念:     mastery=0.92, confidence=0.85
├── 极限:         mastery=0.78, confidence=0.72
├── ε-δ定义:      mastery=0.45, confidence=0.60  ← 薄弱点
├── 导数定义:     mastery=0.88, confidence=0.90
├── 求导法则:     mastery=0.95, confidence=0.93
├── 中值定理:     mastery=0.60, confidence=0.55  ← 薄弱点
└── 洛必达法则:   mastery=0.70, confidence=0.68
```

### 14.10 Lean 游戏种子数据

```
世界1: 自然数算术 (3个关卡)
├── 1.1 加法交换律: "证明 ∀ a b : ℕ, a + b = b + a" [template提供|hint: 归纳法]
├── 1.2 加法结合律: "证明 ∀ a b c, (a+b)+c = a+(b+c)" 
└── 1.3 零元性质: "证明 ∀ a, a + 0 = a"

世界2: 命题逻辑 (3个关卡)
├── 2.1 → 的传递性
├── 2.2 ∧ 的交换律
└── 2.3 德摩根律

学生A 进度:
├── 1.1 ✅ (2 attempts)
├── 1.2 🔓 (进行中, 4 attempts)
├── 1.3 🔒
└── 2.x 🔒 (世界未解锁)
```

---

## 15. 实施阶段计划（修订）

### P0 — 项目骨架（预计 3-5 天）

- Docker Compose 全服务可启动
- 前端脚手架 + 路由框架（全部 23 个路由注册）+ MainLayout + 主题切换
- 后端 FastAPI 入口 + DB 连接 + Alembic 初始迁移 + 全部表结构
- 认证模块 前后端全链路
- 全部种子数据 (`mockData.ts`) 就位
- 产出：可登录、切换角色、浏览全部页面骨架（空态/加载态可见）

### P1 — 核心学习流（预计 7-10 天）

- 课程模块：列表/详情/创建课程详情页/章节/段落阅读（含可视化组件渲染+KaTeX）
- 选课 + 学习进度追踪
- 知识图谱组件（段落级 + 课程全局，D3.js）
- 笔记 CRUD + 搜索 + 标签
- 用户主页：信息展示 + 认知诊断雷达图 + 徽章收集墙
- 产出：学员可浏览课程、查看知识图谱、做笔记、查看个人诊断

### P2 — 问答 + 习题 + 试卷 + Lean（预计 10-14 天）

- QA 模块：问题列表 + 问题详情（AI回答含来源+反馈，教师回答含追问线程）+ AI答疑面板
- 习题系统：习题列表/详情/作答、AI生成、教师导入
- 试卷系统：组卷（TestPaperBuilder）、在线答题、AI+人工阅卷、PDF/CSV导出
- Lean 模块：交互式证明器 + 游戏世界/关卡
- 代码实训：工作流记录展示
- 产出：全部教学核心功能可用

### P3 — 班级 + 成就 + 完善（预计 5-7 天）

- 班级管理：班级列表/详情/成员管理/模板导入导出
- 成就系统：徽章解锁逻辑 + 通知
- 中英双语 i18n 全量覆盖
- 加载态 / 空态 / 错误态全覆盖
- 响应式适配（平板 + 移动端）
- Toast 操作反馈、可访问性检查
- 产出：可完整演示的原型

---

> **文档结束**
> 下一步：审阅本计划书 → 修改确认 → 进入实施计划（writing-plans）
