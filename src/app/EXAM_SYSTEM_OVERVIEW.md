# 试卷系统架构概览

## 系统简介

这是一个完整的在线测验和考试系统，支持教师组卷、学生答题、混合批改（AI+人工）和成绩导出。

## 核心设计理念

### 1. 习题与试卷分离
```
┌─────────────┐         ┌──────────────┐
│  习题库      │         │   试卷       │
│  Exercise   │◄────────│   Exam       │
│  (无分值)    │   引用   │              │
└─────────────┘         └──────────────┘
                              │
                              ├─ ExamQuestion
                              │  (有分值)
                              │
                              └─ 同一习题可用于
                                 多份试卷，分值各异
```

**优势：**
- 习题复用性强
- 灵活的分值设置
- 便于题库管理
- 支持动态组卷

### 2. 混合批改策略
```
答卷 (ExamAttempt)
    │
    ├─ 选择题 → 自动批改 (gradingType: 'auto')
    │             ├─ 即时反馈
    │             └─ 100%准确
    │
    ├─ 填空题 → AI批改 (gradingType: 'ai')
    │             ├─ 智能评估
    │             └─ 教师可调整
    │
    └─ 主观题 → 人工批改 (gradingType: 'manual')
                  ├─ 详细反馈
                  └─ 灵活评分
```

### 3. 数据流设计
```
创建试卷
    ↓
从习题库选题
    ↓
设置分值/顺序
    ↓
发布试卷 ──────┐
               │
学生答题 ◄─────┘
    ↓
提交答卷
    ↓
批改流程 ───┬─ 自动批改（客观题）
            ├─ AI批改（半主观题）
            └─ 人工批改（主观题）
    ↓
成绩发布
    ↓
学生查看 ◄──── 教师导出
```

## 技术架构

### 数据模型

#### 核心实体
1. **Exam（试卷）**
   - 基本信息：标题、描述、课程
   - 规则：时长、及格分、总分
   - 设置：打乱顺序、查看答案
   - 状态：draft/published/archived

2. **ExamQuestion（试卷题目）**
   - 关联：examId + exerciseId
   - 属性：顺序(order)、分值(points)
   - 特点：独立于习题的分值

3. **ExamAttempt（答卷记录）**
   - 答题：startTime、submitTime、duration
   - 状态：in-progress/submitted/graded
   - 成绩：score、aiScore、manualScore
   - 答案：ExamAnswer[]

4. **ExamAnswer（每题答案）**
   - 答案：answer (string | string[])
   - 评判：isCorrect、score
   - 批改：gradingType、feedback

5. **ExamGrading（批改记录）**
   - 批改人：graderId、graderName
   - 内容：score、feedback
   - 类型：ai/manual

#### 关系图
```
Course ──┬─→ Exam ──→ ExamQuestion ──→ Exercise
         │              ↓
         │          ExamAttempt
         │              ↓
         └───────→  ExamAnswer
                        ↓
                   ExamGrading
```

### 组件架构

```
/pages
├── ExamList.tsx          试卷列表
│   ├── 教师视图
│   │   ├── 全部/已发布/草稿/已归档 Tab
│   │   ├── 批量选择和导出
│   │   └── 统计信息
│   └── 学生视图
│       ├── 可用试卷列表
│       └── 答卷状态
│
├── ExamEditor.tsx        组卷编辑器
│   ├── 基本信息 Tab
│   ├── 选择题目 Tab
│   │   ├── 习题库浏览
│   │   ├── 搜索和过滤
│   │   └── 分值设置
│   └── 高级设置 Tab
│
└── ExamDetail.tsx        答题/阅卷/成绩
    ├── 学生答题模式
    │   ├── 实时倒计时
    │   └── 分题型输入
    ├── 学生查看模式
    │   ├── 成绩展示
    │   ├── 答案对比
    │   └── 批改反馈
    └── 教师批改模式
        ├── 学生列表
        ├── 逐题批改
        └── 统计分析
```

### 状态管理

#### 试卷状态机
```
draft ──publish──→ published ──archive──→ archived
  ↑                    │
  └─────unpublish──────┘
```

#### 答卷状态机
```
(start) ──→ in-progress ──submit──→ submitted ──grade──→ graded
                ↓                         ↓
              (save draft)              (auto-grade)
```

## 功能矩阵

### 角色权限

| 功能 | 学生 | 教师 | 管理员 |
|-----|------|------|--------|
| 查看已发布试卷 | ✅ | ✅ | ✅ |
| 答题 | ✅ | ❌ | ❌ |
| 查看成绩 | ✅ (自己) | ✅ (全部) | ✅ |
| 创建试卷 | ❌ | ✅ | ✅ |
| 编辑试卷 | ❌ | ✅ | ✅ |
| 删除试卷 | ❌ | ✅ | ✅ |
| 批改试卷 | ❌ | ✅ | ✅ |
| 导出数据 | ❌ | ✅ | ✅ |
| 查看草稿 | ❌ | ✅ | ✅ |

### 题型支持

| 题型 | 答题方式 | 批改方式 | 自动评分 |
|-----|---------|---------|---------|
| 选择题 | 单选按钮 | 自动 | ✅ |
| 填空题 | 文本输入 | AI | ⚡ |
| 证明题 | 文本域 | 人工 | ❌ |
| 编程题 | 代码编辑器 | 人工/自动测试 | ⚡ |

## 用户流程

### 教师流程图
```
进入试卷管理
    ↓
创建试卷
    ↓
填写基本信息
    ↓
从习题库选题 ──┐
    ↓         │
设置分值      │← 添加更多题目
    ↓         │
调整顺序 ─────┘
    ↓
配置高级设置
    ↓
保存/发布
    ↓
等待学生答题
    ↓
查看提交列表
    ↓
选择学生答卷
    ↓
批改主观题 ──┐
    ↓       │
保存评分    │← 批改下一位
    ↓       │
查看统计 ───┘
    ↓
导出成绩
```

### 学生流程图
```
进入在线测验
    ↓
选择试卷
    ↓
开始答题
    ↓
答题中 ──┐
    ↓   │← 保存草稿
逐题作答 │
    ↓   │
下一题 ──┘
    ↓
提交试卷
    ↓
等待批改
    ↓
查看成绩
    ↓
查看答案对比
    ↓
查看批改反馈
    ↓
查看答案解析
```

## 关键算法

### 1. 自动批改
```typescript
function autoGrade(question: Exercise, answer: string): number {
  if (question.type === 'choice') {
    return answer === question.correctAnswer ? question.points : 0;
  }
  return 0;
}
```

### 2. AI批改（伪代码）
```typescript
async function aiGrade(
  question: Exercise,
  answer: string
): Promise<{ score: number; feedback: string }> {
  // 1. 构造提示词
  const prompt = `
    题目: ${question.content}
    标准答案: ${question.correctAnswer}
    学生答案: ${answer}
    满分: ${question.points}
    
    请评分并给出反馈。
  `;
  
  // 2. 调用AI模型
  const result = await callAI(prompt);
  
  // 3. 解析结果
  return {
    score: result.score,
    feedback: result.feedback,
  };
}
```

### 3. 总分计算
```typescript
function calculateTotalScore(answers: ExamAnswer[]): number {
  return answers.reduce((total, ans) => {
    return total + (ans.score || 0);
  }, 0);
}
```

### 4. 及格判定
```typescript
function isPassing(score: number, passingScore: number): boolean {
  return score >= passingScore;
}
```

## 数据导出

### Excel格式
```
学生姓名 | 学号 | 题1得分 | 题2得分 | ... | 总分 | 是否及格
------------------------------------------------------------
张三    | 001 |   10   |   15   | ... |  85  |   是
李四    | 002 |   10   |   20   | ... |  95  |   是
```

### PDF格式
```
┌─────────────────────────────────┐
│ 试卷标题                          │
│ 学生：XXX                        │
│ 得分：XX/100                     │
├─────────────────────────────────┤
│ 第1题 (10分)                     │
│ 题目内容...                      │
│                                 │
│ 你的答案：XXX                    │
│ 标准答案：XXX                    │
│ 得分：X/10                       │
│ 批改反馈：XXX                    │
├─────────────────────────────────┤
│ ...                             │
└─────────────────────────────────┘
```

## 性能优化

### 1. 数据缓存
```typescript
// 使用 React Query 缓存试卷数据
const { data: exam } = useQuery(['exam', examId], () => getExamById(examId));
```

### 2. 虚拟滚动
```typescript
// 习题列表使用虚拟滚动
<VirtualList items={exercises} height={400} itemHeight={80} />
```

### 3. 懒加载
```typescript
// 路由懒加载
const ExamList = lazy(() => import('./pages/ExamList'));
const ExamEditor = lazy(() => import('./pages/ExamEditor'));
const ExamDetail = lazy(() => import('./pages/ExamDetail'));
```

### 4. 防抖保存
```typescript
// 答题草稿自动保存
const debouncedSave = useDebouncedCallback((answers) => {
  saveExamDraft(examId, answers);
}, 2000);
```

## 安全考虑

### 1. 时间窗口验证
```typescript
function canTakeExam(exam: Exam): boolean {
  if (!exam.startTime || !exam.endTime) return true;
  
  const now = new Date();
  const start = new Date(exam.startTime);
  const end = new Date(exam.endTime);
  
  return now >= start && now <= end;
}
```

### 2. 防止重复提交
```typescript
function canSubmit(attempt: ExamAttempt): boolean {
  return attempt.status === 'in-progress' && !attempt.submitTime;
}
```

### 3. 权限检查
```typescript
function canGrade(user: User, exam: Exam): boolean {
  return (
    (user.role === 'teacher' || user.role === 'admin') &&
    (exam.creatorId === user.id || user.role === 'admin')
  );
}
```

## 扩展方向

### 1. 高级功能
- [ ] 试卷模板库
- [ ] 题库智能推荐
- [ ] 难度自适应
- [ ] 实时协同批改
- [ ] 成绩曲线分析
- [ ] 防作弊检测
- [ ] 语音识别答题
- [ ] 图片识别批改

### 2. 数据分析
- [ ] 试卷难度系数
- [ ] 题目区分度
- [ ] 知识点掌握度
- [ ] 学习曲线预测

### 3. 集成能力
- [ ] 第三方题库导入
- [ ] LMS系统对接
- [ ] 成绩管理系统
- [ ] 学分认证系统

## 最佳实践

### 1. 组卷建议
- 题目数量：5-20题
- 时间设置：1-2分钟/题
- 难度配比：简单30% 中等50% 困难20%
- 题型搭配：客观题60% 主观题40%

### 2. 批改建议
- 客观题：依赖自动批改
- 填空题：先AI批改，再抽查
- 主观题：详细反馈，鼓励为主
- 及时性：24小时内完成批改

### 3. 导出建议
- 数据导出：用于存档和分析
- PDF导出：用于学生查阅
- 批量导出：期末总结使用

## 总结

这个试卷系统设计完整、功能全面、易于扩展。通过习题与试卷分离的设计，实现了灵活的组卷和复用。混合批改策略既保证了效率，又确保了质量。是现代教育技术在线测验的理想解决方案。

## 快速开始

1. 查看 `INTEGRATION_GUIDE.md` 了解如何集成到主应用
2. 查看 `RECENT_UPDATES.md` 了解最新功能和变更
3. 运行应用并以教师账号登录开始组卷
4. 切换学生账号体验完整答题流程

祝使用愉快！🎉
