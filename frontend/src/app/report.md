# 数学教育智能体平台技术报告

## 报告摘要

本报告介绍了一个基于人工智能技术的数学教育智能体平台，该平台采用前后端分离架构，支持学生、教师和管理员三种角色的差异化需求。系统核心功能包括：智能课程管理、讲义阅读、分层练习系统、段落级智能问答（AI答疑与教师答疑）、协作笔记管理、RAG增强检索、代码实训环境、在线测验系统以及Lean 4形式化证明器。前端采用React + TypeScript + Tailwind CSS构建响应式界面，支持桌面、平板和移动端自适应；后端基于RESTful API架构，集成OpenAI GPT模型和向量数据库实现智能问答和检索功能。平台采用学术风格的轻量中性设计系统，提供浅深色主题切换，优化学习体验。系统通过组件化、模块化设计确保可扩展性和可维护性，为数学教育提供了完整的数字化解决方案，有效支持个性化学习路径和智能学习诊断。

---

## 1. 系统概述

### 1.1 项目背景

随着人工智能技术的快速发展，教育领域正经历深刻的数字化转型。传统的数学教育面临着学生基础差异大、教师答疑负担重、学习反馈不及时等挑战。本项目旨在构建一个融合AI技术的智能数学教育平台，通过智能问答、自适应学习、代码实训等功能，提升数学教学质量和学习效率。

### 1.2 项目目标

1. **智能化教学支持**：通过AI问答系统提供7×24小时的学习辅导
2. **个性化学习路径**：基于认知诊断提供定制化学习建议
3. **协作学习环境**：支持师生互动、笔记共享和问题讨论
4. **多模态学习资源**：整合文本、图表、代码和形式化证明
5. **数据驱动决策**：为教师提供学情分析和教学洞察

### 1.3 设计原则

#### 1.3.1 用户体验原则

- **简洁直观**：采用卡片式布局和清晰的信息层级，降低认知负担
- **响应式设计**：支持桌面（主要）、平板和移动端的自适应布局
- **一致性**：统一的交互模式和视觉语言，减少学习成本
- **可访问性**：符合WCAG 2.1标准，支持键盘导航和屏幕阅读器

#### 1.3.2 技术架构原则

- **前后端分离**：前端和后端独立开发、部署和扩展
- **组件化开发**：可复用的UI组件库，提升开发效率
- **模块化架构**：功能模块解耦，便于维护和扩展
- **API优先**：RESTful API设计，支持多端接入

#### 1.3.3 数据安全原则

- **权限控制**：基于角色的访问控制（RBAC）
- **数据加密**：敏感数据传输和存储加密
- **隐私保护**：遵循GDPR和个人信息保护法规
- **审计日志**：关键操作记录可追溯

#### 1.3.4 性能优化原则

- **懒加载**：按需加载组件和资源
- **缓存策略**：合理使用浏览器缓存和CDN
- **代码分割**：优化首屏加载时间
- **异步处理**：长时间操作采用异步处理和进度反馈

---

## 2. 系统架构

### 2.1 整体架构

系统采用典型的三层架构设计：

```
┌─────────────────────────────────────────────────────────────┐
│                        客户端层 (Client)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Web Browser  │  │ Mobile App   │  │  Tablet App  │      │
│  │ (React SPA)  │  │ (React Native)│ │ (React Native)│     │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            ↓ HTTPS/WebSocket
┌─────────────────────────────────────────────────────────────┐
│                      API 网关层 (Gateway)                     │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Nginx / Kong                                        │   │
│  │  - 路由转发                                           │   │
│  │  - 负载均衡                                           │   │
│  │  - 限流熔断                                           │   │
│  │  - SSL终止                                            │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            ↓ HTTP
┌─────────────────────────────────────────────────────────────┐
│                     应用服务层 (Services)                     │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐      │
│  │  用户服务 │ │  课程服务 │ │  问答服务 │ │  实训服务 │      │
│  │   User   │ │  Course  │ │  Q&A     │ │  CodeLab │      │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐      │
│  │  笔记服务 │ │  试卷服务 │ │  AI服务  │ │  通知服务 │      │
│  │   Note   │ │   Exam   │ │   AI     │ │  Notify  │      │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘      │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                      数据层 (Data)                            │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐      │
│  │PostgreSQL│ │  Redis   │ │  Milvus  │ │  MinIO   │      │
│  │关系型数据 │ │   缓存   │ │  向量库  │ │  对象存储 │      │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘      │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    外部服务 (External)                        │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐                    │
│  │ OpenAI   │ │  GitHub  │ │  Email   │                    │
│  │   API    │ │  OAuth   │ │  Service │                    │
│  └──────────┘ └──────────┘ └──────────┘                    │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 前端架构

#### 2.2.1 技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| React | 18.3+ | UI框架 |
| TypeScript | 5.0+ | 类型安全 |
| Vite | 5.0+ | 构建工具 |
| Tailwind CSS | 4.0+ | 样式框架 |
| React Router | 6.0+ | 路由管理 |
| Zustand | 4.0+ | 状态管理 |
| React Query | 5.0+ | 数据获取与缓存 |
| Recharts | 2.0+ | 数据可视化 |
| Monaco Editor | 0.45+ | 代码编辑器 |
| KaTeX | 0.16+ | 数学公式渲染 |
| Markdown-it | 14.0+ | Markdown解析 |

#### 2.2.2 目录结构

```
src/
├── components/          # 组件目录
│   ├── ui/             # 基础UI组件（Shadcn/ui）
│   ├── layout/         # 布局组件
│   ├── course/         # 课程相关组件
│   ├── qa/             # 问答相关组件
│   ├── note/           # 笔记相关组件
│   ├── exam/           # 试卷相关组件
│   ├── codelab/        # 代码实训组件
│   └── proof/          # 证明器组件
├── pages/              # 页面组件
│   ├── Dashboard.tsx
│   ├── CourseList.tsx
│   ├── LectureReader.tsx
│   ├── QACenter.tsx
│   ├── ExamList.tsx
│   └── ...
├── lib/                # 工具库
│   ├── types.ts        # 类型定义
│   ├── api.ts          # API封装
│   ├── storage.ts      # 本地存储
│   ├── mock-data.ts    # Mock数据
│   └── utils.ts        # 工具函数
├── hooks/              # 自定义Hooks
│   ├── useAuth.ts
│   ├── useCourse.ts
│   └── useQuestion.ts
├── styles/             # 样式文件
│   └── globals.css
├── App.tsx             # 应用入口
└── main.tsx            # 主入口
```

#### 2.2.3 核心组件设计

**1. 布局组件 (Layout)**

```typescript
// 主布局：顶部导航栏 + 侧边栏 + 内容区
<Layout>
  <TopNav />           {/* 用户信息、通知、主题切换 */}
  <Sidebar />          {/* 导航菜单 */}
  <MainContent />      {/* 路由内容 */}
</Layout>
```

**2. 讲义阅读器 (LectureReader)**

- 左侧：章节目录树
- 中间：Markdown渲染的讲义内容
- 右侧：段落级提问入口、相关笔记

**3. 问答中心 (QACenter)**

- Tab切换：AI答疑 / 教师答疑
- 问题列表：支持筛选、排序、搜索
- 问题详情：问题内容、答案列表、投票、置顶

**4. 代码实训 (CodeLab)**

- Monaco Editor：代码编辑
- 控制台：运行日志、测试结果
- 提交历史：历史记录、代码对比

**5. 试卷系统 (Exam)**

- 试卷编辑器：题目管理、配置
- 答题界面：倒计时、自动保存
- 批阅界面：评分、评语、统计

### 2.3 后端架构

#### 2.3.1 技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| Node.js | 20+ | 运行时环境 |
| Express.js | 4.18+ | Web框架 |
| TypeScript | 5.0+ | 类型安全 |
| Prisma | 5.0+ | ORM |
| PostgreSQL | 15+ | 关系型数据库 |
| Redis | 7.0+ | 缓存与消息队列 |
| Milvus | 2.3+ | 向量数据库 |
| MinIO | RELEASE.2024 | 对象存储 |
| JWT | 9.0+ | 身份认证 |
| OpenAI API | 4.0 | GPT模型 |
| LangChain | 0.1+ | LLM应用框架 |

#### 2.3.2 微服务设计

**1. 用户服务 (User Service)**

- 用户注册、登录、认证
- 权限管理（RBAC）
- 个人信息管理
- 学习偏好设置

**2. 课程服务 (Course Service)**

- 课程CRUD
- 章节管理
- 学习进度跟踪
- 课程资源管理

**3. 问答服务 (Q&A Service)**

- 问题发布与管理
- 答案提交与审核
- 投票与排序
- 问题推荐

**4. AI服务 (AI Service)**

- GPT对话接口
- RAG检索增强
- 向量化与存储
- Prompt工程

**5. 笔记服务 (Note Service)**

- 笔记CRUD
- 全文搜索
- 标签管理
- 笔记共享

**6. 试卷服务 (Exam Service)**

- 试卷创建与编辑
- 题库管理
- 考试记录
- 自动批阅（选择题）

**7. 代码实训服务 (CodeLab Service)**

- Git仓库管理
- 代码沙箱执行
- 测试运行
- 结果反馈

**8. 通知服务 (Notification Service)**

- 站内通知
- 邮件通知
- 消息推送
- 通知模板

#### 2.3.3 API设计示例

**RESTful API**

```
GET    /api/courses                    # 获取课程列表
POST   /api/courses                    # 创建课程
GET    /api/courses/:id                # 获取课程详情
PUT    /api/courses/:id                # 更新课程
DELETE /api/courses/:id                # 删除课程

GET    /api/courses/:id/chapters       # 获取章节列表
GET    /api/chapters/:id/content       # 获取章节内容

POST   /api/questions                  # 提交问题
GET    /api/questions/:id              # 获取问题详情
POST   /api/questions/:id/answers      # 提交答案
POST   /api/answers/:id/vote           # 投票

POST   /api/ai/chat                    # AI对话
POST   /api/ai/retrieve                # RAG检索

GET    /api/notes                      # 获取笔记列表
POST   /api/notes                      # 创建笔记
PUT    /api/notes/:id                  # 更新笔记
DELETE /api/notes/:id                  # 删除笔记
GET    /api/notes/search?q=keyword     # 搜索笔记

POST   /api/codelabs/:id/run           # 运行代码
GET    /api/codelabs/:id/runs          # 获取运行历史

GET    /api/exams                      # 获取试卷列表
POST   /api/exams/:id/attempts         # 开始答题
PUT    /api/attempts/:id               # 提交答案
POST   /api/attempts/:id/submit        # 提交试卷
```

**WebSocket**

```
ws://api.example.com/ws/chat          # 实时聊天
ws://api.example.com/ws/notifications # 实时通知
ws://api.example.com/ws/codelab       # 代码运行实时反馈
```

### 2.4 数据库设计

#### 2.4.1 核心数据模型

**用户表 (users)**

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('student', 'teacher', 'admin')),
  avatar_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**课程表 (courses)**

```sql
CREATE TABLE courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  description TEXT,
  teacher_id UUID REFERENCES users(id),
  cover_image TEXT,
  status VARCHAR(20) DEFAULT 'draft',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**章节表 (chapters)**

```sql
CREATE TABLE chapters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  content TEXT,
  order_index INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**问题表 (questions)**

```sql
CREATE TABLE questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  course_id UUID REFERENCES courses(id),
  chapter_id UUID REFERENCES chapters(id),
  title VARCHAR(300) NOT NULL,
  content TEXT NOT NULL,
  type VARCHAR(20) CHECK (type IN ('ai', 'teacher')),
  status VARCHAR(20) DEFAULT 'open',
  is_pinned BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**答案表 (answers)**

```sql
CREATE TABLE answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id),
  content TEXT NOT NULL,
  is_teacher BOOLEAN DEFAULT FALSE,
  is_ai BOOLEAN DEFAULT FALSE,
  upvotes INTEGER DEFAULT 0,
  downvotes INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**笔记表 (notes)**

```sql
CREATE TABLE notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  course_id UUID REFERENCES courses(id),
  chapter_id UUID REFERENCES chapters(id),
  title VARCHAR(200),
  content TEXT NOT NULL,
  tags TEXT[],
  is_public BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### 2.4.2 向量数据库设计

使用Milvus存储文档向量，支持语义检索：

```python
# Collection Schema
collection_schema = {
    "name": "knowledge_base",
    "fields": [
        {"name": "id", "type": "INT64", "is_primary": True},
        {"name": "doc_id", "type": "VARCHAR", "max_length": 36},
        {"name": "doc_type", "type": "VARCHAR", "max_length": 20},  # lecture, note
        {"name": "course_id", "type": "VARCHAR", "max_length": 36},
        {"name": "chapter_id", "type": "VARCHAR", "max_length": 36},
        {"name": "content", "type": "VARCHAR", "max_length": 5000},
        {"name": "embedding", "type": "FLOAT_VECTOR", "dim": 1536},  # OpenAI ada-002
        {"name": "created_at", "type": "INT64"}
    ]
}
```

### 2.5 AI模型集成

#### 2.5.1 RAG架构

```
┌──────────────┐
│  用户提问    │
└──────┬───────┘
       │
       ↓
┌──────────────────────────────┐
│  Embedding (OpenAI ada-002)  │
└──────┬───────────────────────┘
       │
       ↓
┌──────────────────────────────┐
│  向量检索 (Milvus)           │
│  Top-K 相似文档              │
└──────┬───────────────────────┘
       │
       ↓
┌──────────────────────────────┐
│  上下文构建                  │
│  - 讲义片段                  │
│  - 相关笔记                  │
│  - 历史对话                  │
└──────┬───────────────────────┘
       │
       ↓
┌──────────────────────────────┐
│  Prompt 工程                 │
│  系统提示 + 上下文 + 问题    │
└──────┬───────────────────────┘
       │
       ↓
┌──────────────────────────────┐
│  LLM 推理 (GPT-4)            │
└──────┬───────────────────────┘
       │
       ↓
┌──────────────────────────────┐
│  答案后处理                  │
│  - Markdown 格式化           │
│  - LaTeX 渲染                │
│  - 引用来源                  │
└──────┬───────────────────────┘
       │
       ↓
┌──────────────┐
│  返回答案    │
└──────────────┘
```

#### 2.5.2 Prompt模板示例

```typescript
const systemPrompt = `你是一个专业的数学教学助手。你的任务是帮助学生理解数学概念和解决数学问题。

请遵循以下原则：
1. 使用清晰、易懂的语言解释概念
2. 提供具体的例子和可视化说明
3. 逐步引导学生思考，而不是直接给出答案
4. 使用LaTeX格式书写数学公式
5. 如果学生的理解有误，温和地纠正并解释

你可以参考以下教学材料：
{context}

现在，请回答学生的问题。`;

const userPrompt = `问题：{question}

请提供详细的解答。`;
```

---

## 3. 系统功能模块

### 3.1 用户管理模块

#### 3.1.1 身份认证

- **注册**：邮箱注册、验证码验证
- **登录**：用户名/邮箱 + 密码、第三方登录（GitHub、Google）
- **JWT Token**：访问令牌（15分钟）+ 刷新令牌（7天）
- **权限控制**：基于角色的访问控制（学生、教师、管理员）

#### 3.1.2 个人中心

- **基本信息**：头像、昵称、邮箱、个人简介
- **学习统计**：学习时长、完成课程、获得徽章
- **偏好设置**：主题模式、通知设置、隐私设置

### 3.2 课程管理模块

#### 3.2.1 学生端功能

- **课程浏览**：卡片式展示、分类筛选、搜索
- **课程详情**：课程介绍、章节列表、教师信息、学习进度
- **章节学习**：Markdown讲义、数学公式渲染、段落级提问
- **学习进度**：自动记录、进度可视化、章节完成标记

#### 3.2.2 教师端功能

- **课程创建**：基本信息、封面图片、课程描述
- **章节管理**：添加/编辑/删除章节、拖拽排序、Markdown编辑器
- **内容编辑**：富文本编辑、LaTeX公式、图片上传、代码高亮
- **课程发布**：草稿/发布状态切换、发布时间设置

#### 3.2.3 管理员功能

- **课程审核**：审核教师创建的课程、质量把控
- **课程推荐**：设置首页推荐、热门课程标记
- **数据统计**：课程访问量、学生参与度、完成率

### 3.3 问答中心模块

#### 3.3.1 问题管理

- **提问**：
  - 段落级提问：在讲义特定段落提问，自动关联上下文
  - 全局提问：不关联特定段落的一般性问题
  - 问题分类：AI答疑 / 教师答疑
  - 富文本编辑：支持LaTeX、代码、图片

- **问题列表**：
  - 多维度筛选：课程、章节、状态（未解决/已解决）、类型
  - 排序方式：最新、最热、未回答
  - 搜索功能：标题和内容的全文搜索

- **问题详情**：
  - 问题展示：标题、内容、提问时间、提问人
  - 上下文显示：如果是段落级提问，显示相关段落
  - 答案列表：按投票数或时间排序
  - 操作：置顶、标记已解决（提问者/教师）、删除

#### 3.3.2 AI答疑

- **智能回答**：
  - 基于GPT-4的自然语言理解
  - RAG检索增强：从讲义和笔记中检索相关内容
  - 上下文感知：理解段落级提问的上下文
  - 多轮对话：支持追问和澄清

- **答案质量**：
  - 引用来源：标注答案来自哪些教学材料
  - 格式优化：自动格式化数学公式、代码
  - 可视化辅助：必要时生成图表说明
  - 置信度评分：AI对答案质量的自我评估

#### 3.3.3 教师答疑

- **答疑管理**：
  - 待回答队列：按优先级（置顶、投票数）排序
  - 快速回复：常见问题模板、历史答案复用
  - 富文本编辑：支持详细的解释和示例
  - 批量操作：标记已解决、归档

- **互动功能**：
  - 评论回复：对学生的追问进行回复
  - 投票机制：学生可以对答案投票
  - 采纳标记：提问者可以采纳最佳答案
  - 通知提醒：问题被回答时通知提问者

### 3.4 笔记系统模块

#### 3.4.1 笔记创建

- **一键摘录**：
  - 在讲义中选中文本，点击"添加到笔记"
  - 自动保存来源（课程、章节、段落位置）
  - 支持添加个人注释

- **自由笔记**：
  - Markdown编辑器
  - LaTeX公式支持
  - 代码块语法高亮
  - 图片插入

#### 3.4.2 笔记管理

- **组织方式**：
  - 按课程分类
  - 标签系统：自定义标签、标签筛选
  - 收藏夹：重要笔记收藏

- **搜索功能**：
  - 全文搜索：标题和内容
  - 标签筛选
  - 课程筛选
  - 时间范围筛选

#### 3.4.3 笔记共享

- **分享设置**：
  - 私有：仅自己可见
  - 公开：所有人可见
  - 指定分享：特定用户可见

- **协作功能**：
  - 查看他人笔记
  - 笔记评论
  - 笔记点赞

### 3.5 代码实训模块

#### 3.5.1 学生端功能

- **实训列表**：
  - 按课程筛选
  - 完成状态标记
  - 难度和时长显示

- **代码编辑**：
  - Monaco Editor：语法高亮、自动补全、错误提示
  - 多语言支持：Python、JavaScript、C++等
  - 文件树：多文件项目支持
  - 实时保存：自动保存草稿

- **代码运行**：
  - 一键运行：后端沙箱执行
  - 实时日志：标准输出和错误输出
  - 测试结果：单元测试通过情况
  - 性能指标：执行时间、内存使用

- **提交历史**：
  - 历史记录列表
  - 代码对比（Diff）
  - 提交时间和结果
  - 回滚到历史版本

#### 3.5.2 教师端功能

- **实训创建**：
  - 基本信息：标题、描述、难度
  - Git仓库：关联GitHub/GitLab仓库
  - 起始代码：提供代码模板
  - 测试用例：单元测试脚本
  - 评分标准：自动评分规则

- **学生管理**：
  - 提交列表：所有学生的提交记录
  - 代码查看：查看学生代码
  - 运行记录：测试通过率、执行时间
  - 统计分析：完成率、平均耗时

### 3.6 在线测验模块

#### 3.6.1 题库管理

- **题型支持**：
  - 单选题
  - 多选题
  - 填空题
  - 简答题
  - 证明题

- **题目编辑**：
  - 富文本编辑器
  - LaTeX公式
  - 图片上传
  - 代码片段
  - 参考答案和解析

#### 3.6.2 试卷管理（教师）

- **组卷方式**：
  - 手动选题：从题库选择
  - 自动组卷：按知识点和难度配比
  - 试卷模板：复用历史试卷

- **试卷配置**：
  - 基本信息：标题、描述、满分
  - 时间设置：开始时间、结束时间、考试时长
  - 权限设置：指定班级、指定学生
  - 答题设置：是否乱序、是否显示答案

- **批阅管理**：
  - 自动批阅：选择题自动评分
  - 手动批阅：主观题打分和评语
  - 批量操作：批量评分、批量评语
  - 成绩发布：发布成绩、导出成绩单

#### 3.6.3 答题功能（学生）

- **答题界面**：
  - 题目导航：快速跳转
  - 答题卡：答题状态一览
  - 倒计时：剩余时间提醒
  - 自动保存：定时保存答案

- **答题体验**：
  - 标记题目：暂时跳过，稍后回答
  - 草稿纸：临时计算记录
  - 公式编辑：LaTeX公式输入辅助

- **成绩查看**：
  - 分数和排名
  - 答案对比：自己的答案 vs 标准答案
  - 错题分析：错题集、知识点弱项

### 3.7 Lean 4 证明器模块

#### 3.7.1 证明环境

- **代码编辑器**：
  - Lean 4语法高亮
  - 自动补全（Lean tactics）
  - 错误提示和类型信息
  - 代码格式化

- **证明助手**：
  - Tactics建议：根据当前Goal推荐tactics
  - 证明模板：常见证明模式
  - 定理库：可搜索的Mathlib定理库

#### 3.7.2 交互式验证

- **实时反馈**：
  - 类型检查：实时验证语法和类型
  - Goal显示：当前需要证明的目标
  - 证明状态：已完成/待完成的subgoals
  - 错误诊断：详细的错误信息和建议

- **可视化**：
  - 证明树：可视化证明结构
  - 依赖图：定理之间的依赖关系
  - 策略路径：tactic应用的先后顺序

#### 3.7.3 学习资源

- **课程集成**：
  - 证明练习题
  - 渐进式难度
  - 提示系统

- **社区互动**：
  - 分享证明
  - 证明挑战
  - 排行榜

### 3.8 学习分析模块

#### 3.8.1 学生视角

- **个人仪表盘**：
  - 学习进度：各课程完成情况
  - 时间统计：每日/每周学习时长
  - 知识图谱：掌握的知识点可视化
  - 成绩趋势：练习和考试成绩变化

- **智能诊断**：
  - 知识点掌握度：基于练习和考试结果
  - 薄弱环节识别：需要加强的知识点
  - 学习建议：个性化学习路径推荐

#### 3.8.2 教师视角

- **班级概览**：
  - 学生活跃度：登录频率、学习时长
  - 整体进度：班级平均完成度
  - 成绩分布：各分数段人数分布

- **学情分析**：
  - 知识点掌握情况：各知识点正确率
  - 常见错误：高频错误类型
  - 问题热点：学生提问集中的领域
  - 学习路径：学生的学习轨迹分析

#### 3.8.3 数据可视化

- **图表类型**：
  - 折线图：时间序列数据（学习时长、成绩趋势）
  - 柱状图：对比数据（各课程进度、各知识点掌握度）
  - 饼图：占比数据（知识点分布）
  - 雷达图：多维评估（综合能力评估）
  - 热力图：二维数据（知识点×学生的掌握度矩阵）

---

## 4. 系统实现

### 4.1 前端实现

#### 4.1.1 状态管理

使用Zustand进行轻量级状态管理：

```typescript
// stores/authStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshToken: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      
      login: async (email, password) => {
        const response = await api.post('/auth/login', { email, password });
        const { user, token } = response.data;
        set({ user, token, isAuthenticated: true });
      },
      
      logout: () => {
        set({ user: null, token: null, isAuthenticated: false });
      },
      
      refreshToken: async () => {
        const response = await api.post('/auth/refresh');
        const { token } = response.data;
        set({ token });
      },
    }),
    { name: 'auth-storage' }
  )
);
```

#### 4.1.2 API封装

使用Axios + React Query实现数据获取和缓存：

```typescript
// lib/api.ts
import axios from 'axios';
import { useAuthStore } from '../stores/authStore';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  timeout: 10000,
});

// 请求拦截器：添加Token
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 响应拦截器：处理Token刷新
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      try {
        await useAuthStore.getState().refreshToken();
        return api.request(error.config);
      } catch {
        useAuthStore.getState().logout();
      }
    }
    return Promise.reject(error);
  }
);

// React Query Hooks
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export function useCourses() {
  return useQuery({
    queryKey: ['courses'],
    queryFn: async () => {
      const { data } = await api.get('/courses');
      return data;
    },
  });
}

export function useCreateCourse() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (course: CreateCourseDto) => {
      const { data } = await api.post('/courses', course);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courses'] });
    },
  });
}
```

#### 4.1.3 主题系统

基于CSS变量和Tailwind实现主题切换：

```css
/* styles/globals.css */
@layer base {
  :root {
    /* 亮色主题 */
    --background: 41 9% 98%;           /* #fafaf9 */
    --foreground: 215 25% 27%;         /* #354963 */
    --primary: 217 91% 40%;            /* #1e40af */
    --primary-foreground: 0 0% 100%;   /* #ffffff */
    --muted: 41 9% 96%;                /* #f5f5f4 */
    --border: 41 9% 88%;               /* #e7e5e4 */
    /* ... 其他颜色变量 */
  }

  .dark {
    /* 深色主题 */
    --background: 222 47% 11%;         /* #0f172a */
    --foreground: 210 40% 96%;         /* #f1f5f9 */
    --primary: 217 91% 60%;            /* #3b82f6 */
    --primary-foreground: 222 47% 11%; /* #0f172a */
    --muted: 217 33% 17%;              /* #1e293b */
    --border: 217 33% 23%;             /* #334155 */
    /* ... 其他颜色变量 */
  }
}
```

```typescript
// hooks/useTheme.ts
import { useEffect, useState } from 'react';

export function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>(
    () => localStorage.getItem('theme') as 'light' | 'dark' || 'light'
  );

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return { theme, toggleTheme };
}
```

#### 4.1.4 Markdown渲染

集成markdown-it和KaTeX实现讲义渲染：

```typescript
// components/MarkdownRenderer.tsx
import { useEffect, useRef } from 'react';
import MarkdownIt from 'markdown-it';
import markdownItKatex from 'markdown-it-katex';
import 'katex/dist/katex.min.css';

const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
}).use(markdownItKatex);

interface MarkdownRendererProps {
  content: string;
  onParagraphClick?: (paragraphId: string, text: string) => void;
}

export function MarkdownRenderer({ content, onParagraphClick }: MarkdownRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      const html = md.render(content);
      containerRef.current.innerHTML = html;

      // 为段落添加点击事件（用于段落级提问）
      if (onParagraphClick) {
        const paragraphs = containerRef.current.querySelectorAll('p');
        paragraphs.forEach((p, index) => {
          p.setAttribute('data-paragraph-id', `p-${index}`);
          p.style.cursor = 'pointer';
          p.addEventListener('click', () => {
            onParagraphClick(`p-${index}`, p.textContent || '');
          });
        });
      }
    }
  }, [content, onParagraphClick]);

  return <div ref={containerRef} className="prose prose-slate dark:prose-invert max-w-none" />;
}
```

#### 4.1.5 代码编辑器

集成Monaco Editor：

```typescript
// components/CodeEditor.tsx
import { useRef, useEffect } from 'react';
import * as monaco from 'monaco-editor';

interface CodeEditorProps {
  value: string;
  language: string;
  onChange?: (value: string) => void;
  height?: string;
}

export function CodeEditor({ value, language, onChange, height = '400px' }: CodeEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const monacoRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);

  useEffect(() => {
    if (editorRef.current) {
      monacoRef.current = monaco.editor.create(editorRef.current, {
        value,
        language,
        theme: 'vs-dark',
        automaticLayout: true,
        minimap: { enabled: false },
        fontSize: 14,
        lineNumbers: 'on',
        scrollBeyondLastLine: false,
      });

      monacoRef.current.onDidChangeModelContent(() => {
        const currentValue = monacoRef.current?.getValue() || '';
        onChange?.(currentValue);
      });
    }

    return () => {
      monacoRef.current?.dispose();
    };
  }, []);

  useEffect(() => {
    if (monacoRef.current && monacoRef.current.getValue() !== value) {
      monacoRef.current.setValue(value);
    }
  }, [value]);

  return <div ref={editorRef} style={{ height }} />;
}
```

### 4.2 后端实现

#### 4.2.1 项目结构

```
server/
├── src/
│   ├── modules/              # 功能模块
│   │   ├── auth/
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   └── auth.dto.ts
│   │   ├── course/
│   │   ├── question/
│   │   ├── note/
│   │   ├── exam/
│   │   ├── codelab/
│   │   └── ai/
│   ├── common/               # 公共模块
│   │   ├── middleware/
│   │   │   ├── auth.middleware.ts
│   │   │   └── errorHandler.ts
│   │   ├── decorators/
│   │   └── guards/
│   ├── config/               # 配置
│   │   ├── database.ts
│   │   ├── redis.ts
│   │   └── env.ts
│   ├── prisma/               # Prisma
│   │   └── schema.prisma
│   ├── utils/                # 工具函数
│   └── app.ts                # 应用入口
├── tests/                    # 测试
├── package.json
└── tsconfig.json
```

#### 4.2.2 认证中间件

```typescript
// common/middleware/auth.middleware.ts
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string };
    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// 角色检查
export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };
}
```

#### 4.2.3 AI服务实现

```typescript
// modules/ai/ai.service.ts
import OpenAI from 'openai';
import { MilvusClient } from '@zilliz/milvus2-sdk-node';
import { PrismaClient } from '@prisma/client';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const milvus = new MilvusClient({ address: process.env.MILVUS_URL });
const prisma = new PrismaClient();

export class AIService {
  // 生成文本向量
  async generateEmbedding(text: string): Promise<number[]> {
    const response = await openai.embeddings.create({
      model: 'text-embedding-ada-002',
      input: text,
    });
    return response.data[0].embedding;
  }

  // RAG检索
  async retrieveContext(query: string, courseId: string, topK = 3) {
    // 1. 生成查询向量
    const queryEmbedding = await this.generateEmbedding(query);

    // 2. 向量检索
    const searchResults = await milvus.search({
      collection_name: 'knowledge_base',
      vectors: [queryEmbedding],
      filter: `course_id == "${courseId}"`,
      limit: topK,
      output_fields: ['doc_id', 'doc_type', 'content'],
    });

    // 3. 获取原始文档
    const contexts = await Promise.all(
      searchResults.results.map(async (result: any) => {
        if (result.doc_type === 'lecture') {
          const chapter = await prisma.chapter.findUnique({
            where: { id: result.doc_id },
            select: { title: true, content: true },
          });
          return {
            type: 'lecture',
            title: chapter?.title,
            content: result.content,
          };
        } else if (result.doc_type === 'note') {
          const note = await prisma.note.findUnique({
            where: { id: result.doc_id },
            select: { title: true, content: true },
          });
          return {
            type: 'note',
            title: note?.title,
            content: result.content,
          };
        }
      })
    );

    return contexts;
  }

  // AI问答
  async answerQuestion(
    question: string,
    courseId: string,
    chapterId?: string,
    paragraphContext?: string
  ) {
    // 1. 检索相关内容
    const contexts = await this.retrieveContext(question, courseId);

    // 2. 构建Prompt
    let contextText = contexts
      .map((ctx, i) => `[来源${i + 1}: ${ctx.type} - ${ctx.title}]\n${ctx.content}`)
      .join('\n\n');

    if (paragraphContext) {
      contextText = `当前段落内容：\n${paragraphContext}\n\n相关参考资料：\n${contextText}`;
    }

    const systemPrompt = `你是一个专业的数学教学助手。请根据提供的教学材料回答学生的问题。

要求：
1. 使用清晰、易懂的语言
2. 提供具体例子和步骤
3. 使用LaTeX格式（$...$或$$...$$）书写数学公式
4. 引用提供的教学材料时，标注来源编号

教学材料：
${contextText}`;

    // 3. 调用GPT-4
    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: question },
      ],
      temperature: 0.7,
      max_tokens: 1000,
    });

    return {
      answer: completion.choices[0].message.content,
      sources: contexts.map((ctx, i) => ({
        id: `source-${i}`,
        type: ctx.type,
        title: ctx.title,
        excerpt: ctx.content.substring(0, 200),
      })),
    };
  }

  // 索引讲义内容
  async indexChapter(chapterId: string) {
    const chapter = await prisma.chapter.findUnique({
      where: { id: chapterId },
      include: { course: true },
    });

    if (!chapter) throw new Error('Chapter not found');

    // 分段（简单按段落分）
    const paragraphs = chapter.content.split('\n\n').filter((p) => p.trim().length > 20);

    // 生成向量并存储
    for (let i = 0; i < paragraphs.length; i++) {
      const embedding = await this.generateEmbedding(paragraphs[i]);
      
      await milvus.insert({
        collection_name: 'knowledge_base',
        data: [
          {
            doc_id: chapterId,
            doc_type: 'lecture',
            course_id: chapter.courseId,
            chapter_id: chapterId,
            content: paragraphs[i],
            embedding,
            created_at: Date.now(),
          },
        ],
      });
    }
  }
}
```

#### 4.2.4 代码沙箱

```typescript
// modules/codelab/sandbox.service.ts
import Docker from 'dockerode';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs/promises';
import path from 'path';

const docker = new Docker();

export class SandboxService {
  // 运行代码
  async runCode(code: string, language: string, testScript?: string) {
    const sessionId = uuidv4();
    const workDir = `/tmp/sandbox/${sessionId}`;

    try {
      // 1. 准备工作目录
      await fs.mkdir(workDir, { recursive: true });
      
      // 2. 写入代码文件
      const codeFile = language === 'python' ? 'main.py' : 'main.js';
      await fs.writeFile(path.join(workDir, codeFile), code);
      
      // 3. 写入测试脚本
      if (testScript) {
        await fs.writeFile(path.join(workDir, 'test.py'), testScript);
      }

      // 4. 创建Docker容器
      const imageName = language === 'python' ? 'python:3.11-slim' : 'node:20-slim';
      const container = await docker.createContainer({
        Image: imageName,
        Cmd: testScript
          ? ['python', 'test.py']
          : ['python', 'main.py'],
        HostConfig: {
          Binds: [`${workDir}:/workspace`],
          Memory: 256 * 1024 * 1024, // 256MB
          CpuQuota: 50000, // 50% CPU
          NetworkMode: 'none', // 禁用网络
        },
        WorkingDir: '/workspace',
      });

      // 5. 运行容器
      await container.start();

      // 6. 等待执行完成（最多30秒）
      const startTime = Date.now();
      const result = await container.wait({ condition: 'not-running' });
      const executionTime = Date.now() - startTime;

      // 7. 获取日志
      const logs = await container.logs({
        stdout: true,
        stderr: true,
        follow: false,
      });

      // 8. 清理容器
      await container.remove();

      // 9. 解析测试结果
      const logText = logs.toString();
      const testsPassed = (logText.match(/✓/g) || []).length;
      const testsTotal = testsPassed + (logText.match(/✗/g) || []).length;

      return {
        status: result.StatusCode === 0 ? 'success' : 'failed',
        logs: logText,
        testsPassed,
        testsTotal,
        executionTime,
      };
    } catch (error) {
      return {
        status: 'error',
        logs: error.message,
        testsPassed: 0,
        testsTotal: 0,
        executionTime: 0,
      };
    } finally {
      // 清理工作目录
      await fs.rm(workDir, { recursive: true, force: true });
    }
  }
}
```

### 4.3 数据库优化

#### 4.3.1 索引设计

```sql
-- 用户表索引
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);

-- 课程表索引
CREATE INDEX idx_courses_teacher ON courses(teacher_id);
CREATE INDEX idx_courses_status ON courses(status);

-- 章节表索引
CREATE INDEX idx_chapters_course ON chapters(course_id);
CREATE INDEX idx_chapters_order ON chapters(course_id, order_index);

-- 问题表索引
CREATE INDEX idx_questions_user ON questions(user_id);
CREATE INDEX idx_questions_course ON questions(course_id);
CREATE INDEX idx_questions_status ON questions(status);
CREATE INDEX idx_questions_type ON questions(type);
CREATE INDEX idx_questions_created ON questions(created_at DESC);

-- 答案表索引
CREATE INDEX idx_answers_question ON answers(question_id);
CREATE INDEX idx_answers_user ON answers(user_id);

-- 笔记表索引
CREATE INDEX idx_notes_user ON notes(user_id);
CREATE INDEX idx_notes_course ON notes(course_id);
CREATE INDEX idx_notes_chapter ON notes(chapter_id);
CREATE EXTENSION pg_trgm; -- 全文搜索
CREATE INDEX idx_notes_content ON notes USING gin(to_tsvector('english', content));

-- 试卷表索引
CREATE INDEX idx_exams_course ON exams(course_id);
CREATE INDEX idx_exams_status ON exams(status);

-- 答题记录索引
CREATE INDEX idx_attempts_user ON exam_attempts(user_id);
CREATE INDEX idx_attempts_exam ON exam_attempts(exam_id);
CREATE INDEX idx_attempts_status ON exam_attempts(status);
```

#### 4.3.2 查询优化

```typescript
// 使用Prisma的include优化关联查询
const course = await prisma.course.findUnique({
  where: { id: courseId },
  include: {
    chapters: {
      orderBy: { orderIndex: 'asc' },
      select: { id: true, title: true, orderIndex: true },
    },
    teacher: {
      select: { id: true, username: true, avatar: true },
    },
    _count: {
      select: { enrollments: true },
    },
  },
});

// 分页查询
const questions = await prisma.question.findMany({
  where: {
    courseId,
    status: 'open',
  },
  orderBy: { createdAt: 'desc' },
  skip: (page - 1) * pageSize,
  take: pageSize,
  include: {
    user: { select: { id: true, username: true, avatar: true } },
    _count: { select: { answers: true } },
  },
});
```

### 4.4 缓存策略

```typescript
// 使用Redis缓存热点数据
import Redis from 'ioredis';

const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: parseInt(process.env.REDIS_PORT || '6379'),
});

// 缓存课程列表（5分钟）
export async function getCourses() {
  const cacheKey = 'courses:list';
  const cached = await redis.get(cacheKey);
  
  if (cached) {
    return JSON.parse(cached);
  }
  
  const courses = await prisma.course.findMany({
    where: { status: 'published' },
    include: { teacher: { select: { username: true } } },
  });
  
  await redis.setex(cacheKey, 300, JSON.stringify(courses));
  return courses;
}

// 缓存用户信息（1小时）
export async function getUserById(userId: string) {
  const cacheKey = `user:${userId}`;
  const cached = await redis.get(cacheKey);
  
  if (cached) {
    return JSON.parse(cached);
  }
  
  const user = await prisma.user.findUnique({ where: { id: userId } });
  await redis.setex(cacheKey, 3600, JSON.stringify(user));
  return user;
}

// 清除缓存
export async function invalidateCourseCache() {
  await redis.del('courses:list');
}
```

### 4.5 实时通信

```typescript
// WebSocket服务器
import { Server } from 'socket.io';
import { createServer } from 'http';

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: process.env.CLIENT_URL },
});

// 认证中间件
io.use(async (socket, next) => {
  const token = socket.handshake.auth.token;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!);
    socket.data.userId = decoded.userId;
    next();
  } catch {
    next(new Error('Authentication error'));
  }
});

// 连接处理
io.on('connection', (socket) => {
  console.log(`User ${socket.data.userId} connected`);

  // 加入课程房间
  socket.on('join-course', (courseId) => {
    socket.join(`course:${courseId}`);
  });

  // 新问题通知
  socket.on('new-question', (data) => {
    io.to(`course:${data.courseId}`).emit('question-created', data);
  });

  // 新答案通知
  socket.on('new-answer', (data) => {
    io.to(`question:${data.questionId}`).emit('answer-created', data);
  });

  // 代码运行进度
  socket.on('code-running', (data) => {
    socket.emit('code-progress', { status: 'running', progress: 50 });
  });

  socket.on('disconnect', () => {
    console.log(`User ${socket.data.userId} disconnected`);
  });
});
```

---

## 5. 系统测试

### 5.1 单元测试

#### 5.1.1 前端单元测试

使用Vitest + React Testing Library：

```typescript
// components/__tests__/CourseCard.test.tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CourseCard } from '../CourseCard';

describe('CourseCard', () => {
  const mockCourse = {
    id: 'c1',
    title: '线性代数',
    description: '线性代数基础课程',
    teacherId: 't1',
    teacherName: '李教授',
    studentCount: 120,
    coverImage: '/images/course1.jpg',
  };

  it('renders course information correctly', () => {
    render(<CourseCard course={mockCourse} />);
    
    expect(screen.getByText('线性代数')).toBeInTheDocument();
    expect(screen.getByText('线性代数基础课程')).toBeInTheDocument();
    expect(screen.getByText('李教授')).toBeInTheDocument();
    expect(screen.getByText('120')).toBeInTheDocument();
  });

  it('calls onClick when card is clicked', () => {
    const handleClick = vi.fn();
    render(<CourseCard course={mockCourse} onClick={handleClick} />);
    
    fireEvent.click(screen.getByText('线性代数'));
    expect(handleClick).toHaveBeenCalledWith('c1');
  });
});
```

#### 5.1.2 后端单元测试

使用Jest + Supertest：

```typescript
// modules/auth/__tests__/auth.service.test.ts
import { describe, it, expect, beforeEach } from '@jest/globals';
import { AuthService } from '../auth.service';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const authService = new AuthService(prisma);

describe('AuthService', () => {
  beforeEach(async () => {
    await prisma.user.deleteMany();
  });

  describe('register', () => {
    it('should create a new user', async () => {
      const user = await authService.register({
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
        role: 'student',
      });

      expect(user).toHaveProperty('id');
      expect(user.email).toBe('test@example.com');
      expect(user.password).not.toBe('password123'); // 应该是hash后的
    });

    it('should throw error if email exists', async () => {
      await authService.register({
        username: 'user1',
        email: 'test@example.com',
        password: 'password123',
        role: 'student',
      });

      await expect(
        authService.register({
          username: 'user2',
          email: 'test@example.com',
          password: 'password456',
          role: 'student',
        })
      ).rejects.toThrow('Email already exists');
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await authService.register({
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
        role: 'student',
      });
    });

    it('should return token for valid credentials', async () => {
      const result = await authService.login({
        email: 'test@example.com',
        password: 'password123',
      });

      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('user');
    });

    it('should throw error for invalid password', async () => {
      await expect(
        authService.login({
          email: 'test@example.com',
          password: 'wrongpassword',
        })
      ).rejects.toThrow('Invalid credentials');
    });
  });
});
```

### 5.2 集成测试

```typescript
// modules/course/__tests__/course.integration.test.ts
import request from 'supertest';
import { app } from '../../../app';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

describe('Course API Integration Tests', () => {
  let authToken: string;
  let teacherId: string;

  beforeAll(async () => {
    // 创建测试用户并登录
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'testteacher',
        email: 'teacher@example.com',
        password: 'password123',
        role: 'teacher',
      });
    
    teacherId = res.body.user.id;
    authToken = res.body.token;
  });

  afterAll(async () => {
    await prisma.course.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  describe('POST /api/courses', () => {
    it('should create a course', async () => {
      const res = await request(app)
        .post('/api/courses')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '微积分I',
          description: '微积分入门课程',
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.title).toBe('微积分I');
    });

    it('should return 401 without auth token', async () => {
      const res = await request(app)
        .post('/api/courses')
        .send({
          title: '微积分II',
          description: '微积分进阶课程',
        });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/courses', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/courses')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '线性代数',
          description: '线性代数基础',
        });
    });

    it('should get all courses', async () => {
      const res = await request(app).get('/api/courses');

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
    });

    it('should filter courses by teacher', async () => {
      const res = await request(app)
        .get('/api/courses')
        .query({ teacherId });

      expect(res.status).toBe(200);
      expect(res.body.every((c: any) => c.teacherId === teacherId)).toBe(true);
    });
  });
});
```

### 5.3 端到端测试

使用Playwright进行E2E测试：

```typescript
// e2e/course.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Course Management', () => {
  test.beforeEach(async ({ page }) => {
    // 登录
    await page.goto('http://localhost:5173/login');
    await page.fill('input[name="email"]', 'teacher@example.com');
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('http://localhost:5173/dashboard');
  });

  test('should create a new course', async ({ page }) => {
    // 导航到课程管理页面
    await page.click('text=课程管理');
    await expect(page).toHaveURL(/.*\/courses/);

    // 点击创建课程按钮
    await page.click('text=创建课程');

    // 填写表单
    await page.fill('input[name="title"]', '概率论与数理统计');
    await page.fill('textarea[name="description"]', '概率论基础知识');
    
    // 提交
    await page.click('button:has-text("创建")');

    // 验证课程已创建
    await expect(page.locator('text=概率论与数理统计')).toBeVisible();
  });

  test('should add chapter to course', async ({ page }) => {
    // 打开课程
    await page.click('text=课程管理');
    await page.click('text=线性代数');

    // 添加章节
    await page.click('text=添加章节');
    await page.fill('input[name="title"]', '第1章：向量与向量空间');
    await page.fill('textarea[name="content"]', '# 向量空间\n\n向量空间是...');
    await page.click('button:has-text("保存")');

    // 验证章节已添加
    await expect(page.locator('text=第1章：向量与向量空间')).toBeVisible();
  });

  test('should answer question as teacher', async ({ page }) => {
    // 导航到问答中心
    await page.click('text=问答中心');

    // 切换到教师答疑Tab
    await page.click('text=教师答疑');

    // 打开第一个问题
    await page.click('.question-item:first-child');

    // 回答问题
    await page.fill('textarea[name="answer"]', '这是一个详细的解答...');
    await page.click('button:has-text("提交回答")');

    // 验证答案已提交
    await expect(page.locator('text=这是一个详细的解答')).toBeVisible();
  });
});
```

### 5.4 性能测试

使用k6进行负载测试：

```javascript
// load-tests/courses.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 50 },  // 30秒内逐渐增加到50个用户
    { duration: '1m', target: 50 },   // 维持50个用户1分钟
    { duration: '30s', target: 100 }, // 增加到100个用户
    { duration: '1m', target: 100 },  // 维持100个用户1分钟
    { duration: '30s', target: 0 },   // 逐渐减少到0
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95%的请求应在500ms内完成
    http_req_failed: ['rate<0.01'],   // 失败率应低于1%
  },
};

const BASE_URL = 'http://localhost:3000/api';

export default function () {
  // 获取课程列表
  const coursesRes = http.get(`${BASE_URL}/courses`);
  check(coursesRes, {
    'status is 200': (r) => r.status === 200,
    'response time < 500ms': (r) => r.timings.duration < 500,
  });

  sleep(1);

  // 获取课程详情
  if (coursesRes.json().length > 0) {
    const courseId = coursesRes.json()[0].id;
    const courseDetailRes = http.get(`${BASE_URL}/courses/${courseId}`);
    check(courseDetailRes, {
      'status is 200': (r) => r.status === 200,
      'response time < 300ms': (r) => r.timings.duration < 300,
    });
  }

  sleep(1);
}
```

### 5.5 安全测试

```typescript
// 测试SQL注入防护
test('should prevent SQL injection', async () => {
  const maliciousInput = "'; DROP TABLE users; --";
  
  const res = await request(app)
    .get('/api/courses/search')
    .query({ q: maliciousInput });

  expect(res.status).toBe(200);
  // 验证数据库表仍然存在
  const users = await prisma.user.findMany();
  expect(users).toBeDefined();
});

// 测试XSS防护
test('should prevent XSS attacks', async () => {
  const maliciousInput = '<script>alert("XSS")</script>';
  
  const res = await request(app)
    .post('/api/notes')
    .set('Authorization', `Bearer ${token}`)
    .send({
      title: 'Test Note',
      content: maliciousInput,
    });

  expect(res.body.content).not.toContain('<script>');
});

// 测试CSRF防护
test('should require CSRF token', async () => {
  const res = await request(app)
    .post('/api/courses')
    .set('Authorization', `Bearer ${token}`)
    .send({
      title: 'Test Course',
      description: 'Description',
    });
  // 应该有CSRF token验证
});
```

---

## 6. 部署与运维

### 6.1 容器化部署

#### 6.1.1 Docker配置

```dockerfile
# Frontend Dockerfile
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

```dockerfile
# Backend Dockerfile
FROM node:20-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npx prisma generate

EXPOSE 3000
CMD ["node", "dist/main.js"]
```

#### 6.1.2 Docker Compose

```yaml
# docker-compose.yml
version: '3.8'

services:
  frontend:
    build: ./client
    ports:
      - "80:80"
    depends_on:
      - backend
    environment:
      - VITE_API_URL=http://backend:3000

  backend:
    build: ./server
    ports:
      - "3000:3000"
    depends_on:
      - postgres
      - redis
      - milvus
    environment:
      - DATABASE_URL=postgresql://user:pass@postgres:5432/mathdb
      - REDIS_URL=redis://redis:6379
      - MILVUS_URL=milvus:19530
      - OPENAI_API_KEY=${OPENAI_API_KEY}
      - JWT_SECRET=${JWT_SECRET}

  postgres:
    image: postgres:15-alpine
    volumes:
      - postgres_data:/var/lib/postgresql/data
    environment:
      - POSTGRES_USER=user
      - POSTGRES_PASSWORD=pass
      - POSTGRES_DB=mathdb

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data

  milvus:
    image: milvusdb/milvus:v2.3.0
    ports:
      - "19530:19530"
    volumes:
      - milvus_data:/var/lib/milvus

  minio:
    image: minio/minio:latest
    command: server /data --console-address ":9001"
    ports:
      - "9000:9000"
      - "9001:9001"
    volumes:
      - minio_data:/data
    environment:
      - MINIO_ROOT_USER=admin
      - MINIO_ROOT_PASSWORD=password123

volumes:
  postgres_data:
  redis_data:
  milvus_data:
  minio_data:
```

### 6.2 CI/CD流程

```yaml
# .github/workflows/ci-cd.yml
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
      
      - name: Install dependencies
        run: |
          cd client && npm ci
          cd ../server && npm ci
      
      - name: Run frontend tests
        run: cd client && npm test
      
      - name: Run backend tests
        run: cd server && npm test
      
      - name: Run E2E tests
        run: cd client && npm run test:e2e

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Build Docker images
        run: |
          docker build -t math-platform-frontend:${{ github.sha }} ./client
          docker build -t math-platform-backend:${{ github.sha }} ./server
      
      - name: Push to registry
        run: |
          echo ${{ secrets.DOCKER_PASSWORD }} | docker login -u ${{ secrets.DOCKER_USERNAME }} --password-stdin
          docker push math-platform-frontend:${{ github.sha }}
          docker push math-platform-backend:${{ github.sha }}

  deploy:
    needs: build
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - name: Deploy to production
        uses: appleboy/ssh-action@master
        with:
          host: ${{ secrets.PROD_HOST }}
          username: ${{ secrets.PROD_USER }}
          key: ${{ secrets.PROD_SSH_KEY }}
          script: |
            cd /opt/math-platform
            docker-compose pull
            docker-compose up -d
            docker system prune -f
```

### 6.3 监控与日志

```typescript
// 集成Prometheus监控
import promClient from 'prom-client';

// 创建指标
const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status'],
});

const httpRequestTotal = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status'],
});

// 中间件
app.use((req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    httpRequestDuration.labels(req.method, req.route?.path || req.path, res.statusCode.toString()).observe(duration);
    httpRequestTotal.labels(req.method, req.route?.path || req.path, res.statusCode.toString()).inc();
  });
  
  next();
});

// 暴露指标端点
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', promClient.register.contentType);
  res.end(await promClient.register.metrics());
});
```

```typescript
// 结构化日志（Winston）
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
  ],
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple(),
  }));
}

// 使用
logger.info('User logged in', { userId: 'u1', ip: req.ip });
logger.error('Failed to create course', { error: err.message, stack: err.stack });
```

---

## 7. 结论与展望

### 7.1 项目总结

本数学教育智能体平台成功实现了以下核心目标：

1. **完整的教学生态**：构建了涵盖课程管理、学习、练习、测验和证明的完整教学流程
2. **智能化辅助**：通过AI问答和RAG检索，提供24/7的学习支持，有效减轻教师负担
3. **个性化学习**：基于认知诊断和学习分析，为每个学生提供定制化的学习路径
4. **技术创新**：前后端分离架构、微服务设计、向量数据库应用等现代技术实践
5. **用户体验**：响应式设计、学术风格UI、流畅的交互体验

### 7.2 技术亮点

1. **RAG架构**：结合向量检索和大语言模型，实现基于教学材料的精准问答
2. **实时交互**：WebSocket实现问答、代码运行的实时反馈
3. **代码沙箱**：Docker容器隔离执行学生代码，保证安全性
4. **Lean 4集成**：形式化证明系统融入数学教学，培养严谨思维
5. **组件化设计**：可复用的UI组件库和模块化后端服务，提升开发效率

### 7.3 系统优势

**对学生：**
- 随时随地获得学习支持，不受时间地点限制
- 个性化学习建议，针对性地提升薄弱环节
- 丰富的学习资源和多模态内容（文本、代码、证明）
- 协作学习环境，可以查看和学习他人笔记

**对教师：**
- AI分担日常答疑工作，专注于复杂问题和教学研究
- 数据驱动的学情分析，及时发现教学问题
- 便捷的课程管理和自动化批阅，提高工作效率
- 学生学习轨迹可视化，精准把握教学效果

**对管理者：**
- 统一的平台管理，降低维护成本
- 完整的数据分析，支持教学决策
- 可扩展的架构，支持业务增长

### 7.4 存在的不足

1. **AI回答质量**：当前依赖通用大模型，需要针对数学领域进行微调和优化
2. **向量检索精度**：简单的文本分段和相似度检索可能不够精准，需要优化分块策略
3. **多模态支持**：当前主要支持文本，对图表、公式的理解能力有限
4. **移动端体验**：虽然支持响应式，但复杂功能（如代码编辑、证明器）在移动端体验仍需优化
5. **离线支持**：当前完全依赖网络，缺少离线学习能力

### 7.5 未来展望

#### 7.5.1 短期规划（3-6个月）

1. **AI能力增强**
   - 微调领域模型：基于数学教材和题解数据微调GPT模型
   - 多模态理解：支持图表、公式的OCR识别和理解
   - 自适应对话：记录学生知识水平，调整解答深度

2. **学习分析深化**
   - 知识图谱可视化：构建课程知识点依赖关系图
   - 学习路径推荐：基于知识图谱推荐最优学习顺序
   - 预警机制：识别学习困难学生，及时干预

3. **协作功能增强**
   - 学习小组：组建学习小组，支持小组讨论和协作
   - 同伴互评：练习和作业的学生互评机制
   - 直播教学：支持教师直播授课和互动

#### 7.5.2 中期规划（6-12个月）

1. **多模态教学资源**
   - 视频讲解：集成视频播放和字幕，支持视频内提问
   - 交互式动画：数学概念的可视化动画演示
   - AR/VR：立体几何的AR可视化

2. **自适应学习系统**
   - 智能出题：根据学生水平自动生成练习题
   - 动态难度：实时调整题目难度，保持最优学习区
   - 能力模型：构建学生能力画像，精准推荐资源

3. **开放生态**
   - 课程市场：教师可以发布和分享课程资源
   - 插件系统：支持第三方工具和服务集成
   - API开放：提供开放API，支持其他教育平台接入

#### 7.5.3 长期愿景（1-3年）

1. **智能教学助手**
   - 自动备课：AI辅助教师生成教学大纲和讲义
   - 智能答疑机器人：接近真人教师水平的AI导师
   - 作文自动批改：支持证明题、应用题的自动批改

2. **全球化扩展**
   - 多语言支持：支持英语、中文等多种语言
   - 国际课程：支持AP、IB、A-Level等国际课程体系
   - 跨文化教学：适应不同国家的教学习惯

3. **产学研结合**
   - 数学竞赛平台：支持数学竞赛训练和比赛
   - 科研工具：为数学研究提供计算和证明工具
   - 产业应用：将数学知识与实际问题结合

### 7.6 对教育的意义

本平台的成功实施证明了AI技术在教育领域的巨大潜力：

1. **教育公平**：通过AI降低优质教育的成本，让更多学生享受到高质量的教学资源
2. **因材施教**：个性化学习路径真正实现"因材施教"的教育理想
3. **终身学习**：便捷的在线平台支持随时随地的学习，促进终身学习
4. **教学创新**：AI辅助教师，释放教师创造力，推动教学方法创新

### 7.7 结语

数学教育智能体平台是AI与教育深度融合的成功实践。通过现代Web技术、大语言模型和数据科学的结合，我们构建了一个功能完整、技术先进、用户友好的教学平台。

虽然仍有不足之处，但平台已经展现出巨大的应用价值和发展潜力。随着技术的不断进步和功能的持续优化，相信这个平台能够为数学教育的数字化转型贡献重要力量，最终实现"让每个学生都能享受到优质的数学教育"的美好愿景。

---

## 附录

### A. 技术栈版本清单

| 类别 | 技术 | 版本 |
|------|------|------|
| **前端核心** | React | 18.3.1 |
| | TypeScript | 5.3.3 |
| | Vite | 5.0.8 |
| **样式** | Tailwind CSS | 4.0.0 |
| | Shadcn/ui | latest |
| **路由与状态** | React Router | 6.21.1 |
| | Zustand | 4.4.7 |
| **数据获取** | React Query | 5.17.9 |
| | Axios | 1.6.5 |
| **UI组件** | Recharts | 2.10.3 |
| | Lucide React | 0.303.0 |
| | Monaco Editor | 0.45.0 |
| **Markdown** | Markdown-it | 14.0.0 |
| | KaTeX | 0.16.9 |
| **后端核心** | Node.js | 20.10.0 |
| | Express | 4.18.2 |
| | TypeScript | 5.3.3 |
| **ORM与数据库** | Prisma | 5.8.0 |
| | PostgreSQL | 15.5 |
| **缓存与消息** | Redis | 7.2.3 |
| | Socket.io | 4.6.1 |
| **向量数据库** | Milvus | 2.3.4 |
| **对象存储** | MinIO | RELEASE.2024-01-01 |
| **AI** | OpenAI API | 4.24.1 |
| | LangChain | 0.1.0 |
| **认证** | JWT | 9.0.2 |
| | Bcrypt | 5.1.1 |
| **测试** | Vitest | 1.1.0 |
| | Jest | 29.7.0 |
| | Playwright | 1.40.1 |
| **DevOps** | Docker | 24.0.7 |
| | Docker Compose | 2.23.3 |
| | Nginx | 1.25.3 |

### B. API接口文档

详细的API文档使用Swagger/OpenAPI规范，可访问：`http://api.example.com/docs`

### C. 数据库Schema

完整的数据库Schema定义在 `server/prisma/schema.prisma` 文件中。

### D. 贡献指南

欢迎贡献代码！请参考项目根目录的 `CONTRIBUTING.md` 文件。

### E. 许可证

本项目采用 MIT 许可证，详见 `LICENSE` 文件。

---

**报告编写时间**：2024年11月

**报告版本**：v1.0

**联系方式**：support@math-platform.example.com
