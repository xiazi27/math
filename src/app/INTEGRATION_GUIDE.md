# 试卷系统集成指南

## 概述

本指南说明如何将新增的试卷系统集成到主应用中。

## 1. 导入新页面组件

在 `App.tsx` 顶部添加：

```typescript
import { ExamList } from './pages/ExamList';
import { ExamEditor } from './pages/ExamEditor';
import { ExamDetail } from './pages/ExamDetail';
```

## 2. 扩展路由类型

更新 `Route` 类型定义：

```typescript
type Route = 
  | '/login'
  | '/register'
  | '/dashboard'
  | '/courses'
  | `/courses/${string}`
  | `/courses/${string}/knowledge-graph`
  | `/courses/${string}/exercises`
  | '/notes'
  | '/qa'
  | '/code-labs'
  | '/admin'
  | '/profile'
  | '/exercises'
  | '/exams'                    // 新增：试卷列表
  | '/exams/create'             // 新增：创建试卷
  | `/exams/${string}/edit`     // 新增：编辑试卷
  | `/exams/${string}`          // 新增：试卷详情/答题
  | `/exams/${string}/grade`;   // 新增：批改试卷
```

## 3. 添加导航菜单项

在 `Sidebar.tsx` 中添加试卷入口：

```typescript
const menuItems = [
  // ... 现有菜单项
  {
    icon: FileText,
    label: '试卷管理', // 或"在线测验"（学生）
    path: '/exams',
    roles: ['student', 'teacher', 'admin'],
  },
];
```

## 4. 导入存储函数

在 `App.tsx` 中添加试卷相关的导入：

```typescript
import {
  // ... 现有导入
  getExams,
  getExamById,
  getExamQuestions,
  getQuestionsByExam,
  getExamAttempts,
  getAttemptsByExam,
  getUserAttemptForExam,
  addExam,
  updateExam,
  deleteExam,
  addExamAttempt,
  updateExamAttempt,
  addExamGrading,
} from './lib/storage';
```

## 5. 添加路由处理

在 `App.tsx` 的主渲染函数中添加试卷路由：

```typescript
// 在路由匹配逻辑中添加：

// 试卷列表
if (currentRoute === '/exams') {
  const exams = getExams();
  const attempts = getExamAttempts();
  const exercises = getExercises(); // 用于显示题目详情
  
  return (
    <div className="flex">
      {currentUser && <Sidebar currentRoute={currentRoute} onNavigate={setCurrentRoute} />}
      <div className="flex-1">
        <Navbar
          user={currentUser}
          onLogout={handleLogout}
          onSwitchRole={handleSwitchRole}
          onNavigate={setCurrentRoute}
        />
        <main className="p-4 sm:p-6 lg:p-8">
          <ExamList
            exams={exams}
            attempts={attempts}
            userRole={currentUser!.role}
            userId={currentUser!.id}
            onCreateExam={() => setCurrentRoute('/exams/create')}
            onEditExam={(examId) => setCurrentRoute(`/exams/${examId}/edit`)}
            onViewExam={(examId) => setCurrentRoute(`/exams/${examId}`)}
            onGradeExam={(examId) => setCurrentRoute(`/exams/${examId}/grade`)}
            onDeleteExam={(examId) => {
              deleteExam(examId);
              toast.success('试卷已删除');
              // 刷新页面
            }}
          />
        </main>
      </div>
    </div>
  );
}

// 创建试卷
if (currentRoute === '/exams/create') {
  const exercises = getExercises();
  
  return (
    <ExamEditor
      exercises={exercises}
      onBack={() => setCurrentRoute('/exams')}
      onSave={(examData, questions) => {
        const examId = `exam${Date.now()}`;
        const exam = {
          id: examId,
          creatorId: currentUser!.id,
          creatorName: currentUser!.username,
          ...examData,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        
        addExam(exam as Exam);
        questions.forEach((q) => {
          addExamQuestion({ ...q, examId });
        });
        
        toast.success('试卷创建成功');
        setCurrentRoute('/exams');
      }}
    />
  );
}

// 编辑试卷
if (currentRoute.startsWith('/exams/') && currentRoute.endsWith('/edit')) {
  const examId = currentRoute.split('/')[2];
  const exercises = getExercises();
  
  return (
    <ExamEditor
      examId={examId}
      exercises={exercises}
      onBack={() => setCurrentRoute('/exams')}
      onSave={(examData, questions) => {
        updateExam(examId, examData);
        // 更新题目（简化版，实际需要处理增删改）
        toast.success('试卷更新成功');
        setCurrentRoute('/exams');
      }}
    />
  );
}

// 试卷详情/答题
if (currentRoute.match(/^\/exams\/[^/]+$/) && !currentRoute.endsWith('/grade')) {
  const examId = currentRoute.split('/')[2];
  const exam = getExamById(examId);
  const questions = getQuestionsByExam(examId);
  const exercises = getExercises();
  const attempt = getUserAttemptForExam(currentUser!.id, examId);
  
  if (!exam) {
    return <div>试卷不存在</div>;
  }
  
  return (
    <ExamDetail
      exam={exam}
      questions={questions}
      exercises={exercises}
      attempt={attempt}
      userRole={currentUser!.role}
      userId={currentUser!.id}
      onBack={() => setCurrentRoute('/exams')}
      onSubmit={(answers) => {
        const attemptId = `ea${Date.now()}`;
        const attempt: ExamAttempt = {
          id: attemptId,
          examId: exam.id,
          userId: currentUser!.id,
          userName: currentUser!.username,
          startTime: new Date().toISOString(),
          submitTime: new Date().toISOString(),
          duration: 3600, // 简化：实际应计算
          status: 'submitted',
          answers: answers.map((ans: any) => ({
            ...ans,
            exerciseId: questions.find((q) => q.id === ans.questionId)!.exerciseId,
          })),
        };
        
        addExamAttempt(attempt);
        toast.success('试卷已提交');
        setCurrentRoute('/exams');
      }}
    />
  );
}

// 批改试卷
if (currentRoute.endsWith('/grade')) {
  const examId = currentRoute.split('/')[2];
  const exam = getExamById(examId);
  const questions = getQuestionsByExam(examId);
  const exercises = getExercises();
  const allAttempts = getAttemptsByExam(examId);
  
  if (!exam) {
    return <div>试卷不存在</div>;
  }
  
  return (
    <ExamDetail
      exam={exam}
      questions={questions}
      exercises={exercises}
      allAttempts={allAttempts}
      userRole={currentUser!.role}
      onBack={() => setCurrentRoute('/exams')}
      onGrade={(attemptId, questionId, score, feedback) => {
        // 更新attempt中对应题目的分数和反馈
        const attempt = getAttemptById(attemptId);
        if (attempt) {
          const updatedAnswers = attempt.answers.map((ans) => {
            if (ans.questionId === questionId) {
              return {
                ...ans,
                manualScore: score,
                score,
                feedback,
                gradingType: 'manual' as const,
              };
            }
            return ans;
          });
          
          const totalScore = updatedAnswers.reduce((sum, ans) => sum + (ans.score || 0), 0);
          
          updateExamAttempt(attemptId, {
            answers: updatedAnswers,
            score: totalScore,
            status: 'graded',
            gradedBy: currentUser!.id,
            gradedAt: new Date().toISOString(),
          });
          
          // 记录批改
          addExamGrading({
            id: `eg${Date.now()}`,
            attemptId,
            questionId,
            graderId: currentUser!.id,
            graderName: currentUser!.username,
            score,
            feedback,
            gradingType: 'manual',
            createdAt: new Date().toISOString(),
          });
          
          toast.success('批改已保存');
        }
      }}
      onExport={(format) => {
        console.log(`导出试卷 ${exam.id} 为 ${format} 格式`);
        toast.success(`正在导出为 ${format} 格式...`);
        // 实际应用中这里���触发下载
      }}
    />
  );
}
```

## 6. Dashboard统计增强

在 `Dashboard.tsx` 中添加试卷相关统计：

```typescript
// 获取试卷数据
const exams = getPublishedExams();
const myAttempts = getExamAttempts().filter((a) => a.userId === user.id);

// 统计卡片
<Card>
  <CardHeader>
    <CardTitle>我的测验</CardTitle>
  </CardHeader>
  <CardContent>
    <div className="space-y-2">
      <div className="flex justify-between">
        <span className="text-muted-foreground">已参与</span>
        <span>{myAttempts.length}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-muted-foreground">已批改</span>
        <span>{myAttempts.filter((a) => a.status === 'graded').length}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-muted-foreground">平均分</span>
        <span>
          {myAttempts.length > 0
            ? Math.round(
                myAttempts
                  .filter((a) => a.score !== undefined)
                  .reduce((sum, a) => sum + (a.score || 0), 0) /
                  myAttempts.filter((a) => a.score !== undefined).length
              )
            : '-'}
        </span>
      </div>
    </div>
  </CardContent>
</Card>
```

## 7. 导航菜单显示逻辑

根据用户角色显示不同文本：

```typescript
// 在 Sidebar.tsx 中
{
  icon: FileText,
  label: user.role === 'student' ? '在线测验' : '试卷管理',
  path: '/exams',
  roles: ['student', 'teacher', 'admin'],
}
```

## 8. 快速访问入口

在相关页面添加试卷入口：

### 课程详情页
```typescript
// 在 CourseDetail.tsx 中添加按钮
<Button onClick={() => onNavigate(`/exams?course=${course.id}`)}>
  <FileText className="mr-2 h-4 w-4" />
  课程测验
</Button>
```

### 习题页面
```typescript
// 在 Exercises.tsx 中添加提示
<Alert>
  <AlertDescription>
    想测试学习效果？试试
    <Button variant="link" onClick={() => onNavigate('/exams')}>
      在线测验
    </Button>
  </AlertDescription>
</Alert>
```

## 9. 权限控制

确保只有相应角色可以访问特定功能：

```typescript
// 在路由处理前检查权限
if (currentRoute.includes('/exams/create') || currentRoute.includes('/edit')) {
  if (currentUser!.role === 'student') {
    toast.error('权限不足');
    setCurrentRoute('/exams');
    return;
  }
}

if (currentRoute.includes('/grade')) {
  if (currentUser!.role !== 'teacher' && currentUser!.role !== 'admin') {
    toast.error('权限不足');
    setCurrentRoute('/exams');
    return;
  }
}
```

## 10. 测试流程

### 教师流程
1. 登录为教师账号（li@example.com）
2. 进入"试卷管理"
3. 点击"创建试卷"
4. 填写基本信息，选择题目，设置分值
5. 发布试卷
6. 切换到学生账号测试答题
7. 返回教师账号批阅试卷

### 学生流程
1. 登录为学生账号（zhangsan@example.com）
2. 进入"在线测验"
3. 选择一份试卷开始答题
4. 提交试卷
5. 等待批改后查看成绩

## 11. 常见问题

### Q: 如何实现实时倒计时？
```typescript
// 在 ExamDetail.tsx 中
useEffect(() => {
  if (timeRemaining > 0 && attempt?.status === 'in-progress') {
    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          handleSubmit(); // 时间到自动提交
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => clearInterval(timer);
  }
}, [timeRemaining, attempt?.status]);
```

### Q: 如何实现自动保存？
```typescript
// 在 ExamDetail.tsx 中
useEffect(() => {
  const autoSave = setInterval(() => {
    if (Object.keys(answers).length > 0) {
      // 保存草稿逻辑
      console.log('自动保存草稿');
    }
  }, 30000); // 每30秒
  
  return () => clearInterval(autoSave);
}, [answers]);
```

### Q: 如何集成AI批改？
```typescript
// 创建 /lib/ai-grading.ts
export async function aiGradeAnswer(
  question: Exercise,
  answer: string
): Promise<{ score: number; feedback: string }> {
  // 调用AI API
  // 实际应用中这里会调用GPT等模型
  return {
    score: 0,
    feedback: 'AI批改功能需要集成外部API',
  };
}
```

## 12. 性能优化建议

1. **懒加载**：使用 React.lazy 懒加载试卷页面
2. **虚拟滚动**：题目列表使用虚拟滚动
3. **防抖保存**：草稿保存添加防抖
4. **本地缓存**：使用 IndexedDB 缓存答题进度

## 总结

集成试卷系统后，平台将拥有完整的在线测验功能。确保：
- ✅ 所有路由正确配置
- ✅ 权限检查到位
- ✅ 数据流清晰
- ✅ 错误处理完善
- ✅ 用户体验流畅

下一步可以考虑添加更多高级功能，如试卷模板、题库标签分类、成绩曲线分析等。
