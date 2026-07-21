# 最近更新 (2024-11-05)

## 核心特性

### 🎯 分值体系
- **习题本身无分值**：习题库中的题目不带分值
- **试卷题目有分值**：加入试卷时由教师设定分值
- **灵活组卷**：同一习题可用于不同试卷，设置不同分值

### 🤖 智能批改
- **自动批改**：选择题自动判分
- **AI批改**：填空题和简单证明题AI评分
- **人工批改**：复杂主观题由教师批改
- **混合模式**：AI批改后教师可调整分数

### 📊 数据导出
- **单份导出**：导出为Excel数据或PDF文件
- **批量导出**：选中多份试卷一次性导出
- **格式支持**：
  - Excel：包含学生答案、得分、批改反馈
  - PDF：格式化的试卷和答卷

## 新增功能

### 📝 试卷系统（全新模块）

一个完整的在线测验和考试系统，支持教师组卷、学生答题、AI+人工批改、数据导出等功能。

#### 1. 试卷列表 (`/pages/ExamList.tsx`)
**教师视图：**
- 查看全部/已发布/草稿/已归档试卷
- 批量选择和导出试卷（Excel数据/PDF文件）
- 查看试卷统计信息（参与人数、已批改人数、平均分）
- 快速编辑、批阅和删除试卷

**学生视图：**
- 查看可用的已发布试卷
- 显示答卷状态（已批改/待批改/答题中）
- 查看得分和成绩
- 快速开始答题或继续答题

#### 2. 组卷编辑器 (`/pages/ExamEditor.tsx`)
**基本信息：**
- 试卷标题、描述、所属课程
- 考试时长、及格分数
- 实时显示题目数量和总分

**题目选择：**
- 从习题库选择题目
- 支持搜索和多条件过滤（难度、类型）
- 拖拽调整题目顺序
- 为每道题设置独立分值
- 删除和替换题目

**高级设置：**
- 发布状态控制（草稿/已发布）
- 是否允许查看答案和解析
- 打乱题目顺序
- 打乱选项顺序（选择题）
- 限制答题时间（可选）

#### 3. 答题/阅卷/成绩页 (`/pages/ExamDetail.tsx`)
**学生答题：**
- 实时倒计时显示
- 支持所有题型（选择、填空、证明、编程）
- 保存草稿功能
- 提交答卷

**学生查看成绩：**
- 显示总得分和每题得分
- 对比学生答案和标准答案
- 查看AI/教师批改反馈
- 查看答案解析（如果允许）
- 区分AI批改和人工批改

**教师批改：**
- 学生列表快速切换
- 查看所有学生答卷
- 自动批改：选择题、填空题自动评分
- AI批改：智能评估填空题和简单证明题
- 人工批改：为主观题评分和写反馈
- 实时保存批改结果
- 成绩统计表格

#### 4. 数据导出功能
- 导出单份试卷数据（Excel）
- 导出单份试卷（PDF）
- 批量导出多份试卷
- 导出成绩统计报告

## 新增数据类型

### 1. 问题详情页面 (`/pages/QuestionDetail.tsx`)
- **AI答疑Tab**：显示AI生成的答案，包含RAG检索来源
- **教师答疑Tab**：显示教师的详细回复
- **互动功能**：支持投票（点赞/踩）
- **相关信息**：显示课程、章节和相关问题
- **响应式设计**：适配桌面和移动端

### 2. 课程编辑器 (`/pages/CourseEditor.tsx`)
- **基本信息管理**：课程标题、描述、封面图
- **章节管理**：
  - 拖拽排序章节
  - 添加/编辑/删除章节
  - Markdown内容编辑器
- **可视化组件**：
  - 支持图片插入
  - 支持Python代码绘图（matplotlib等）
  - 支持JavaScript代码绘图
- **课程设置**：发布状态、权限配置、功能开关

### 3. 代码实训增强 (`/pages/CodeLabs.tsx`)
- **教师视图**：
  - 查看所有学生的提交记录
  - 按状态筛选（全部/成功/失败）
  - 显示测试通过率和执行时间
  - 统计信息卡片（总提交数、成功率、参与学生数）
- **学生视图**：
  - 查看自己的运行历史
  - 查看详细的测试日志
  - 测试通过情况可视化

## 类型系统增强

### 试卷系统类型 (`/lib/types.ts`)
```typescript
// 试卷
interface Exam {
  id: string;
  courseId: string;
  title: string;
  description: string;
  creatorId: string;
  totalPoints: number; // 总分
  duration: number; // 时长（分钟）
  passingScore: number; // 及格分
  status: 'draft' | 'published' | 'archived';
  startTime?: string; // 定时考试
  endTime?: string;
  allowReview: boolean; // 是否允许查看答案
  shuffleQuestions: boolean; // 是否打乱题序
  shuffleOptions: boolean; // 是否打乱选项
  createdAt: string;
  updatedAt: string;
}

// 试卷题目（关联习题，但有独立分值）
interface ExamQuestion {
  id: string;
  examId: string;
  exerciseId: string; // 关联的习题ID
  order: number; // 在试卷中的顺序
  points: number; // 该题在试卷中的分值
}

// 答卷记录
interface ExamAttempt {
  id: string;
  examId: string;
  userId: string;
  startTime: string;
  submitTime?: string;
  duration: number; // 实际用时（秒）
  status: 'in-progress' | 'submitted' | 'graded';
  score?: number; // 得分
  aiScore?: number; // AI批改得分
  manualScore?: number; // 人工批改得分
  gradedBy?: string;
  gradedAt?: string;
  answers: ExamAnswer[];
}

// 每题答案
interface ExamAnswer {
  questionId: string;
  exerciseId: string;
  answer: string | string[];
  isCorrect?: boolean;
  score?: number; // 该题得分
  aiScore?: number;
  manualScore?: number;
  feedback?: string; // 批改反馈
  gradingType?: 'auto' | 'ai' | 'manual';
}

// 批改记录
interface ExamGrading {
  id: string;
  attemptId: string;
  questionId: string;
  graderId: string;
  graderName?: string;
  score: number;
  feedback: string;
  gradingType: 'ai' | 'manual';
  createdAt: string;
}
```

### 可视化组件类型 (`/lib/types.ts`)
```typescript
// 可视化组件
interface VisualizationComponent {
  id: string;
  type: 'image' | 'python-plot' | 'js-plot' | 'interactive';
  title?: string;
  description?: string;
  imageUrl?: string; // 用于图像类型
  code?: string; // 用于代码绘图类型
  language?: 'python' | 'javascript';
  libraries?: string[]; // 所需库
  data?: any;
  config?: any;
}
```

### 扩展类型
- **Exercise**: 添加 `source`（ai-generated | teacher-imported | teacher-created）、`authorId`、`visualizations`
- **Chapter**: 添加 `visualizations`
- **CodeLabRun**: 添加 `userName`、`testsPassed`、`testsTotal`、`executionTime`、`commitHash`

## Mock数据增强 (`/lib/mock-data.ts`)

### 试卷系统（新增）
**试卷（mockExams）：**
- exam1: 线性代数基础 - 第一次测验（已发布，4道题，100分）
- exam2: 线性代数基础 - 期中考试（已发布，有时间限制，150分）
- exam3: 微积分I - 自测练习卷（已发布，80分）
- exam4: 矩阵运算专项练习（草稿状态）

**试卷题目（mockExamQuestions）：**
- 9个ExamQuestion记录
- 关联到现有习题库
- 每道题设置了独立分值

**答卷记录（mockExamAttempts）：**
- ea1: 张三的exam1答卷（已批改，75分，混合批改）
- ea2: 李四的exam1答卷（已批改，95分）
- ea3: 王五的exam1答卷（答题中）
- ea4: 张三的exam3答卷（已提交，待批改）

**批改记录（mockExamGradings）：**
- 2条人工批改记录
- 包含详细的评分和反馈

### 新增用户
- u4: 李四（学生）
- u5: 王五（学生）

### 习题系统
- 添加教师导入的习题示例（ex3）
- 添加教师创建的习题示例（ex5）
- 习题包含可视化组件（Python matplotlib、JavaScript图表、图片）

### 问答系统
- 新增3个问题（q3, q4, q5）
- 增强答疑内容，包含更详细的解释和示例
- AI答疑包含RAG检索来源

### 代码实训
- 添加5条运行记录，来自不同学生（张三、李四、王五）
- 包含详细的测试结果和日志
- 包含成功和失败的案例

## 存储函数增强 (`/lib/storage.ts`)

新增试卷系统相关的存储函数：

```typescript
// 试卷管理
getExams()
getExamById(id)
getExamsByCourse(courseId)
getPublishedExams(courseId?)
addExam(exam)
updateExam(id, updates)
deleteExam(id)

// 试卷题目
getExamQuestions()
getQuestionsByExam(examId)
addExamQuestion(question)
updateExamQuestion(id, updates)
deleteExamQuestion(id)

// 答卷记录
getExamAttempts()
getAttemptById(id)
getAttemptsByExam(examId)
getExamAttemptsByUser(userId)
getUserAttemptForExam(userId, examId)
addExamAttempt(attempt)
updateExamAttempt(id, updates)

// 批改记录
getExamGradings()
getGradingsByAttempt(attemptId)
addExamGrading(grading)
```

## 使用指南

### 创建和管理试卷（教师）
1. 进入试卷管理页面，点击"创建试卷"
2. 填写试卷基本信息（标题、描述、时长、及格分等）
3. 在"选择题目"Tab中从习题库添加题目
4. 为每道题设置分值
5. 调整题目顺序
6. 在"高级设置"Tab中配置发布和答题规则
7. 保存试卷（草稿或直接发布）

### 批量导出试卷
1. 在试卷列表中勾选要导出的试卷
2. 点击"导出"按钮
3. 选择导出格式（Excel数据/PDF文件）
4. 系统生成并下载文件

### 学生答题流程
1. 在试卷列表中选择要答的试卷
2. 点击"开始答题"进入答题页面
3. 页面顶部显示剩余时间
4. 依次回答每道题目：
   - 选择题：点选选项
   - 填空题：输入答案
   - 证明题/编程题：在文本框中输入
5. 可随时点击"保存草稿"
6. 完成后点击"提交"

### 查看成绩（学生）
1. 在试卷列表中点击已提交的试卷
2. 如果已批改，显示总得分和各题得分
3. 查看自己的答案和标准答案对比
4. 查看AI或教师的批改反馈
5. 查看答案解析（如果允许）

### 批改试卷（教师）
1. 在试卷列表中点击"批阅"按钮
2. 在学生列表中选择要批改的学生
3. 查看每道题的学生答案和标准答案
4. 对于客观题：
   - 系统已自动批改
   - 可查看AI批改结果
5. 对于主观题：
   - 输入评分（0到该题满分）
   - 填写批改反馈
   - 点击"保存批改"
6. 切换到"统计分析"Tab查看整体成绩

### 导出成绩和试卷
- **单份导出**：在批阅页面点击"导出数据"或"导出PDF"
- **批量导出**：在列表页勾选多份试卷，点击"导出"

### 查看问题详情
从问答中心点击任何问题，即可进入问题详情页。页面展示：
- 问题的完整描述
- AI答疑和教师答疑两个Tab
- RAG检索来源（AI答疑）
- 投票和互动功能

### 创建/编辑课程
教师和管理员可以：
1. 进入课程页面，点击"创建课程"按钮
2. 填写课程基本信息
3. 在"章节管理"Tab中添加和编辑章节
4. 为章节添加可视化组件（图片或代码绘图）
5. 在"课程设置"Tab中配置权限和功能

### 查看学生代码提交记录（教师）
教师进入代码实训任务详情页后：
1. 看到"学生提交记录"卡片（替代学生的"我的运行历史"）
2. 使用Tab切换查看：全部/成功/失败
3. 表格显示学生姓名、状态、测试通过情况、执行时间
4. 侧边栏显示统计信息卡片

## 技术实现

### 可视化组件渲染
- 图片类型：使用 `ImageWithFallback` 组件
- Python代码：显示代码，注释说明需要后端执行
- JavaScript代码：显示代码，注释说明可以前端执行或后端执行

### 响应式设计
- 所有新页面使用响应式布局
- 表格在移动端使用 `overflow-x-auto`
- Tab在移动端简化显示
- 统计信息卡片在移动端堆叠

## 待实现功能（占位）

以下功能在原型中为占位，实际应用需要后端支持：
- 可视化组件的实际渲染（Python/JS代码执行）
- 课程发布和权限控制
- 实时代码执行和测试
- 文件上传（课程封面、习题图片等）

## 文件变更列表

### 新增文件
- `/pages/ExamList.tsx` - 试卷列表页面
- `/pages/ExamEditor.tsx` - 组卷编辑器
- `/pages/ExamDetail.tsx` - 答题/阅卷/成绩页面
- `/pages/QuestionDetail.tsx` - 问题详情页面
- `/pages/CourseEditor.tsx` - 课程编辑器

### 修改文件
- `/lib/types.ts` - 添加试卷系统类型、可视化组件类型、CodeLabRun扩展
- `/lib/mock-data.ts` - 添加试卷示例数据、扩展习题和问答数据
- `/lib/storage.ts` - 添加试卷系统存储函数
- `/pages/CodeLabs.tsx` - 教师视图增强，支持查看学生提交记录
- `/components/ui/sheet.tsx` - 修复forwardRef警告

## 技术亮点

### 1. 分离关注点
- **习题库**：独立管理，无分值
- **试卷**：引用习题，设置分值
- 同一习题可用于多份试卷，分值灵活

### 2. 混合批改策略
```typescript
// 自动批改：选择题
gradingType: 'auto'

// AI批改：填空题、简单证明题
gradingType: 'ai'

// 人工批改：复杂主观题
gradingType: 'manual'
```

### 3. 响应式设计
- 移动端优化的答题界面
- 教师批改页面支持平板
- 成绩统计表格横向滚动

### 4. 数据导出
```typescript
// 导出格式
type ExportFormat = 'data' | 'pdf';

// 批量导出
onExport(selectedExams, format);
```

## 待实现功能（占位）

### 试卷系统
- [ ] 实时倒计时（当前为静态显示）
- [ ] AI批改接口集成
- [ ] Excel/PDF导出功能实现
- [ ] 试卷打印预览
- [ ] 防作弊措施（切屏检测等）
- [ ] 试卷分析报告（难度分布、区分度等）

### 其他系统
- [ ] 可视化组件的实际渲染（Python/JS代码执行）
- [ ] 课程发布和权限控制
- [ ] 实时代码执行和测试
- [ ] 文件上传（课程封面、习题图片等）

## 下一步建议

1. **集成新页面到路由**：
   - 在 `App.tsx` 中添加试卷系统路由
   - 添加导航菜单中的"试卷"入口
   - 实现页面间的跳转逻辑

2. **实现核心功能**：
   - 倒计时逻辑（useEffect + setInterval）
   - AI批改API调用
   - 导出功能（生成Excel/PDF文件）

3. **优化用户体验**：
   - 添加答题进度指示器
   - 实现自动保存草稿（每30秒）
   - 添加提交确认对话框
   - 批改时显示参考答案

4. **数据分析**：
   - 试卷难度系数计算
   - 题目区分度分析
   - 学生答题时间分析
   - 成绩分布图表

5. **权限和安全**：
   - 试卷查看权限控制
   - 答题时间窗口验证
   - 防止重复提交
   - 成绩发布控制
