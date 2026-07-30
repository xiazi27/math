# AI 多轮会话系统设计文档

**日期**: 2026-07-30  
**状态**: 已确认

## 概述

将 AI 答疑从单次提问升级为多轮对话会话系统。用户可以创建多个会话，每个会话内连续交流，AI 记住上下文。

## 一、数据模型

### 1.1 新表 `ai_sessions`

```
ai_sessions
├── id (String, PK, UUID)
├── user_id (String, FK → users.id)
├── course_id (String, FK → courses.id)
├── title (String, 用户命名，默认 "新会话")
├── created_at (DateTime)
└── updated_at (DateTime)
```

### 1.2 新表 `ai_messages`

```
ai_messages
├── id (String, PK, UUID)
├── session_id (String, FK → ai_sessions.id, ON DELETE CASCADE)
├── role (String, "user" | "assistant")
├── content (Text, Markdown)
├── quoted_text (String, nullable)
├── created_at (DateTime)
```

## 二、API 设计

### 2.1 会话 CRUD

**`POST /api/v1/ai/sessions`**
- Body: `{ course_id, section_id?, title? }`
- 返回: session 对象

**`GET /api/v1/ai/sessions`**
- Query: `course_id?`
- 返回: 当前用户的会话列表（按 updated_at 倒序）

**`PUT /api/v1/ai/sessions/{id}`**
- Body: `{ title }`

**`DELETE /api/v1/ai/sessions/{id}`**

**`GET /api/v1/ai/sessions/{id}`**
- 返回: session 详情 + messages 列表

### 2.2 消息发送

**`POST /api/v1/ai/sessions/{id}/messages`**
- Body: `{ content, quoted_text?, section_id? }`
- 行为:
  1. 保存 user message
  2. 查询 session 的所有历史 messages，组装成 `[{role, content}, ...]`
  3. 获取当前 section 的课程上下文作为 system prompt
  4. 调用 LLM，system + 历史消息 + 新消息
  5. 保存 assistant message
  6. 更新 session.updated_at
- 返回: `{ user_message, assistant_message }`

### 2.3 旧接口保留

- `POST /api/v1/qa/ai/ask` — 不删，兼容旧逻辑

## 三、前端改动

### 3.1 QuestionDrawer 重构

AI Tab 改为会话模式：

**布局:**

```
头部: 会话名称（可编辑）+ 下拉切换会话 + 新建/删除
消息区（ScrollArea）: 聊天气泡列表（用户靠右、AI靠左，Markdown 渲染）
底部固定: 引用文字提示 + 输入框 + 发送按钮
```

**交互:**
- 打开抽屉 → 自动加载最近会话（没有则新建）
- 下拉切换已有会话
- 输入问题 → 发送 → 消息区追加 user 气泡 → AI 思考中 → 追加 AI 气泡
- AI 回答过程中输入框禁用
- ⌘+Enter 发送
- 新建会话：弹出命名或自动命名

### 3.2 消息气泡样式

- 用户消息：右对齐，蓝色/主色背景
- AI 消息：左对齐，灰色背景，Markdown 渲染
- 每条消息显示时间戳

## 四、保留不改

- 教师提问（/qa/questions）流程完全不变
- QAPanel（旧版课程内面板）
- SelectionToolbar 选中文字提问
- 选中文字引用的 quoted_text 继续生效

## 五、实施顺序

1. 后端数据模型（ai_sessions + ai_messages）
2. 后端 API（会话 CRUD + 消息发送）
3. 前端 QuestionDrawer AI Tab 重构
4. 联调验证
