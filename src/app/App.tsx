// 数学课程交互式学习平台 - 主应用

import { useEffect, useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Toaster } from './components/ui/sonner';
import { toast } from 'sonner';

// 页面组件
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { Courses } from './pages/Courses';
import { CourseDetail } from './pages/CourseDetail';
import { Notes } from './pages/Notes';
import { QA } from './pages/QA';
import { CodeLabs } from './pages/CodeLabs';
import { Admin } from './pages/Admin';
import { UserProfile } from './pages/UserProfile';
import { Exercises } from './pages/Exercises';
import { KnowledgeGraphView } from './pages/KnowledgeGraphView';
import { ExamList } from './pages/ExamList';
import { ExamEditor } from './pages/ExamEditor';
import { ExamDetail } from './pages/ExamDetail';
import ProofWorlds from './pages/ProofWorlds';
import ProofWorldDetail from './pages/ProofWorldDetail';
import ProofChallengeDetail from './pages/ProofChallengeDetail';
import ProofManagement from './pages/ProofManagement';
import { Notifications } from './pages/Notifications';
import { ClassManagement } from './pages/ClassManagement';
import { ClassDetail } from './pages/ClassDetail';
import { ClassEditor } from './pages/ClassEditor';
import { CourseEditor } from './pages/CourseEditor';
import { CodeLabEditor } from './pages/CodeLabEditor';
import { QuestionDetail } from './pages/QuestionDetail';
import { CourseDetailView } from './components/CourseDetailView';

// 布局组件
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';

// UI组件
import { Button } from './components/ui/button';

// 数据和工具函数
import { initializeData, resetAllData, getCourses, getChaptersByCourse, getNotesByUser, getQuestions, getUserProgress, updateProgress, addNote, addQuestion, updateQuestion, getCodeLabs, getCodeLabRuns, getUsers, getIndexStatus, updateIndexStatus, getExercises, getExerciseAttempts, addExerciseAttempt, getBadges, getUserBadges, getAchievements, getDiagnosisByUser, getNodesByCourse, getExercisesByChapter, getExams, getExamAttempts, getQuestionsByExam, addExam, updateExam, deleteExam, addExamQuestion, addExamAttempt, updateExamAttempt, getAttemptsByExam, getNotificationsByUser, updateNotification, deleteNotification, getClasses, getClassById, getClassMembersByClass, deleteClassMember, getQuestionById, getAnswersByQuestion, addAnswer, updateAnswer } from './lib/storage';
import { getCurrentUser, login as authLogin, register as authRegister, logout as authLogout, switchRole } from './lib/auth';
import { getTheme, toggleTheme as utilToggleTheme, initTheme } from './lib/theme';
import { mockRAGSearch, mockAIAnswer } from './lib/rag-mock';
import api from './services/api';
import type { User, Course as CourseType, UserRole, KnowledgeNode } from './lib/types';

/**
 * 将章节的 Markdown 内容按 ## 标题拆分为段落
 */
function splitContentIntoSections(content: string): { title: string; content: string }[] {
  const sections: { title: string; content: string }[] = [];
  const lines = content.split('\n');
  let currentTitle = '正文';
  let currentLines: string[] = [];
  let inCodeBlock = false;

  for (const line of lines) {
    // 跳过代码块
    if (line.trim().startsWith('```')) {
      inCodeBlock = !inCodeBlock;
      currentLines.push(line);
      continue;
    }

    // ## 标题 → 新段落
    if (!inCodeBlock && /^#{2}\s*(.+)/.test(line.trim())) {
      if (currentLines.length > 0 || sections.length === 0) {
        sections.push({ title: currentTitle, content: currentLines.join('\n').trim() });
      }
      currentTitle = line.trim().replace(/^#{2}\s*/, '');
      currentLines = [];
      continue;
    }

    currentLines.push(line);
  }

  // 刷出最后一个段落
  if (currentLines.length > 0) {
    sections.push({ title: currentTitle, content: currentLines.join('\n').trim() });
  }

  // 如果没有任何段落，整个内容作为一个段落
  if (sections.length === 0 && content.trim()) {
    sections.push({ title: '正文', content: content.trim() });
  }

  return sections;
}

// QA 路由包装组件 —— 从后端 API 加载问题列表
function QARouteWrapper({
  userRole,
  courses,
  onViewQuestion,
}: {
  userRole: string;
  courses: CourseType[];
  onViewQuestion: (id: string) => void;
}) {
  const { t } = useTranslation();
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/qa/questions', { params: { size: '100' } })
      .then((res) => {
        setQuestions(
          (res.data?.data || []).map((q: any) => ({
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
          }))
        );
      })
      .catch(() => setQuestions([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <QA
      questions={questions}
      courses={courses}
      userRole={userRole as any}
      onViewQuestion={onViewQuestion}
    />
  );
}

// QA 问题详情路由包装组件 —— 从后端 API 加载问题详情和回答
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
          loadDetail();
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

// 知识图谱路由包装组件 —— 从后端 API 加载图谱数据
function KnowledgeGraphRouteWrapper({
  courseId, apiCourses, userRole, onBack, navigate,
}: {
  courseId: string; apiCourses: CourseType[]; userRole: string; onBack: () => void; navigate: (route: string) => void;
}) {
  const { t } = useTranslation();
  const [nodes, setNodes] = useState<KnowledgeNode[]>([]);
  const [edges, setEdges] = useState<{ source: string; target: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const nodeMetaRef = useRef<Map<string, { chapterId?: string; sectionId?: string }>>(new Map());

  const loadGraph = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/courses/${courseId}/knowledge-graph`);
      const data = res.data?.data;
      const rawNodes = data?.nodes || [];
      const rawEdges = data?.edges || [];
      const meta = new Map<string, { chapterId?: string; sectionId?: string }>();
      setNodes(rawNodes.map((n: any) => {
        meta.set(n.id, { chapterId: n.chapterId, sectionId: n.sectionId });
        return {
          id: n.id,
          courseId,
          chapterId: n.chapterId || '',
          name: n.name,
          type: n.type || 'concept',
          description: n.description || '',
          prerequisites: [] as string[],
          relatedExercises: [] as string[],
          masteryLevel: n.masteryLevel,
        };
      }));
      nodeMetaRef.current = meta;
      setEdges(rawEdges);
    } catch { /* ignore */ }
    setLoading(false);
  };

  const handleNodeClick = (nodeId: string) => {
    const meta = nodeMetaRef.current.get(nodeId);
    if (meta?.chapterId) {
      navigate(`/courses/${courseId}?chapter=${meta.chapterId}`);
    }
  };

  useEffect(() => { loadGraph(); }, [courseId]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await api.post(`/courses/${courseId}/generate-knowledge-graph`, {}, { timeout: 180000 });
      const msg = res.data?.message || '知识图谱生成成功';
      toast.success(msg);
      await loadGraph();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || '生成失败，请检查 AI 服务配置';
      toast.error(msg);
    }
    setGenerating(false);
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-pulse">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <KnowledgeGraphView
      courseId={courseId}
      nodes={nodes}
      edges={edges}
      userRole={userRole}
      onGenerate={handleGenerate}
      generating={generating}
      onNodeClick={handleNodeClick}
      onDataChange={loadGraph}
      onBack={onBack}
    />
  );
}

type Route =
  | '/login'
  | '/register'
  | '/dashboard'
  | '/courses'
  | `/courses/${string}`
  | `/courses/${string}/knowledge-graph`
  | `/courses/${string}/exercises`
  | '/notes'
  | '/notifications'
  | '/qa'
  | '/code-labs'
  | '/admin'
  | '/profile'
  | '/exercises'
  | '/exams'
  | `/exams/${string}`
  | `/exams/${string}/edit`
  | `/exams/${string}/grade`
  | '/proof-worlds'
  | `/proof-worlds/${string}`
  | `/proof-challenge/${string}`
  | '/proof-management'
  | '/classes'
  | `/classes/${string}`;

export default function App() {
  const { t } = useTranslation();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentRoute, setCurrentRoute] = useState<string>('/login');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [isInitialized, setIsInitialized] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // ── 从后端加载的课程数据 ──
  const [apiCourses, setApiCourses] = useState<CourseType[]>([]);
  // ── 当前课程详情（章节） ──
  const [courseDetail, setCourseDetail] = useState<any>(null);
  const [courseDetailLoading, setCourseDetailLoading] = useState(false);

  // 初始化
  useEffect(() => {
    initializeData();
    initTheme();
    setTheme(getTheme());
    
    const user = getCurrentUser();
    if (user) {
      setCurrentUser(user);
      setCurrentRoute('/dashboard');
    }
    
    setIsInitialized(true);
    
    // 开发者工具：在控制台暴露重置数据函数
    if (typeof window !== 'undefined') {
      (window as any).resetAppData = () => {
        resetAllData();
        window.location.reload();
      };
      (window as any).checkExercises = () => {
        const exercises = getExercises();
        console.log('Total exercises:', exercises.length);
        console.log('Exercise ex5:', exercises.find(ex => ex.id === 'ex5'));
      };
    }
  }, []);

  // ── 从后端加载课程 ──
  const loadApiCourses = async () => {
    try {
      const res = await api.get('/courses/', { params: { size: '100' } });
      const items = res.data?.data || [];
      setApiCourses(items.map((c: any) => ({
        id: c.id,
        title: c.title,
        description: c.description || '',
        instructor: c.teacher_name || c.teacher_id || '',
        thumbnail: c.cover_url || undefined,
        enrolledStudents: 0,
        totalChapters: c.chapter_count || 0,
        createdAt: c.created_at || new Date().toISOString(),
      } as CourseType)));
    } catch {
      // 后端不可用时回落 mock
      setApiCourses(getCourses());
    }
  };

  // ── 加载课程详情（章节） ──
  const loadCourseDetail = async (courseId: string) => {
    setCourseDetailLoading(true);
    try {
      const res = await api.get(`/courses/${courseId}`);
      setCourseDetail(res.data?.data);
    } catch {
      setCourseDetail(null);
    }
    setCourseDetailLoading(false);
  };

  // 用户登录后加载课程
  useEffect(() => {
    if (currentUser) {
      loadApiCourses();
    }
  }, [currentUser]);

  // 主题切换
  const handleThemeToggle = () => {
    const newTheme = utilToggleTheme();
    setTheme(newTheme);
  };

  // 登录
  const handleLogin = async (email: string, password: string): Promise<boolean> => {
    const user = await authLogin(email, password);
    if (user) {
      setCurrentUser(user);
      setCurrentRoute('/dashboard');
      toast.success(t('auth.loginSuccess'));
      return true;
    }
    return false;
  };

  // 注册
  const handleRegister = async (username: string, email: string, password: string): Promise<boolean> => {
    const user = await authRegister(username, email, password);
    if (user) {
      setCurrentUser(user);
      setCurrentRoute('/dashboard');
      toast.success(t('auth.registerSuccess'));
      return true;
    }
    return false;
  };

  // 登出
  const handleLogout = () => {
    authLogout();
    setCurrentUser(null);
    setCurrentRoute('/login');
    toast.success(t('auth.logoutSuccess'));
  };

  // 角色切换
  const handleRoleSwitch = async (role: 'student' | 'teacher' | 'admin') => {
    const newUser = await switchRole(role);
    if (newUser) {
      setCurrentUser(newUser);
      toast.success(`已切换到${role === 'student' ? t('auth.student') : role === 'teacher' ? t('auth.teacher') : t('auth.admin')}视图`);
    }
  };

  // 导航
  const navigate = (route: string) => {
    setCurrentRoute(route);
  };

  // 渲染页面
  const renderPage = () => {
    if (!currentUser && currentRoute !== '/login' && currentRoute !== '/register') {
      return (
        <Login
          onLogin={handleLogin}
          onNavigateToRegister={() => navigate('/register')}
        />
      );
    }

    switch (currentRoute) {
      case '/login':
        return (
          <Login
            onLogin={handleLogin}
            onNavigateToRegister={() => navigate('/register')}
          />
        );

      case '/register':
        return (
          <Register
            onRegister={handleRegister}
            onNavigateToLogin={() => navigate('/login')}
          />
        );

      case '/dashboard': {
        if (!currentUser) return null;
        const progressData = apiCourses.map((course) => {
          const progress = getUserProgress(currentUser.id, course.id);
          return {
            courseId: course.id,
            progress: progress?.progressPercentage || 0,
          };
        });
        const notes = getNotesByUser(currentUser.id);
        const questions = getQuestions().filter((q) => q.userId === currentUser.id);
        
        return (
          <Dashboard
            user={currentUser}
            enrolledCourses={apiCourses}
            progressData={progressData}
            stats={{
              totalNotes: notes.length,
              totalQuestions: questions.filter((q) => q.status === 'open').length,
              coursesCompleted: progressData.filter((p) => p.progress === 100).length,
            }}
            onNavigate={navigate}
          />
        );
      }

      case '/courses': {
        if (!currentUser) return null;
        const progressData = apiCourses.map((course) => {
          const progress = getUserProgress(currentUser.id, course.id);
          return {
            courseId: course.id,
            progress: progress?.progressPercentage || 0,
          };
        });

        return (
          <Courses
            courses={apiCourses}
            progressData={progressData}
            userRole={currentUser.role}
            onViewCourse={(courseId) => navigate(`/courses/${courseId}`)}
            onContinueCourse={(courseId) => navigate(`/courses/${courseId}`)}
            onCreateCourse={() => navigate('/courses/new/edit')}
          />
        );
      }

      case '/notes': {
        if (!currentUser) return null;
        const notes = getNotesByUser(currentUser.id);
        return (
          <Notes
            notes={notes}
            courses={apiCourses}
            onViewNote={(noteId) => toast.info(t('notes.viewDetail'))}
          />
        );
      }

      case '/notifications': {
        if (!currentUser) return null;
        const notifications = getNotificationsByUser(currentUser.id);
        
        return (
          <Notifications
            notifications={notifications}
            onMarkAsRead={(notificationId) => {
              updateNotification(notificationId, { isRead: true, readAt: new Date().toISOString() });
              // 刷新页面以更新显示
              window.location.reload();
            }}
            onMarkAllAsRead={() => {
              notifications.forEach((n) => {
                if (!n.isRead) {
                  updateNotification(n.id, { isRead: true, readAt: new Date().toISOString() });
                }
              });
              // 刷新页面以更新显示
              window.location.reload();
            }}
            onDelete={(notificationId) => {
              deleteNotification(notificationId);
              // 刷新页面以更新显示
              window.location.reload();
            }}
            onNavigate={navigate}
          />
        );
      }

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

      case '/code-labs': {
        if (!currentUser) return null;
        const labs = getCodeLabs();
        const runs = getCodeLabRuns().filter((run) => run.userId === currentUser.id);
        
        return (
          <CodeLabs
            labs={labs}
            runs={runs}
            userRole={currentUser.role}
            onViewLab={(labId) => {}}
            onCreateLab={() => navigate('/code-labs/new/edit')}
          />
        );
      }

      case '/admin': {
        if (!currentUser || currentUser.role !== 'admin') {
          toast.error(t('admin.noPermission'));
          navigate('/dashboard');
          return null;
        }
        
        const users = getUsers();
        const courses = apiCourses;
        const indexStatus = getIndexStatus();
        
        return (
          <Admin
            users={users}
            courses={courses}
            indexStatus={indexStatus}
            onNavigate={navigate}
            onRefreshIndex={(type) => {
              const status = indexStatus.find((s) => s.type === type);
              if (status) {
                updateIndexStatus(status.id, {
                  status: 'indexing',
                });
                toast.info(`正在重建${type === 'notes' ? '笔记' : t('qa.contextLecture')}索引...`);
                
                // 模拟索引过程
                setTimeout(() => {
                  updateIndexStatus(status.id, {
                    status: 'ready',
                    lastIndexed: new Date().toISOString(),
                  });
                  toast.success('索引重建完成');
                }, 2000);
              }
            }}
          />
        );
      }

      case '/profile': {
        if (!currentUser) return null;
        const badges = getBadges();
        const userBadges = getUserBadges().filter((ub) => ub.userId === currentUser.id);
        const achievements = getAchievements().filter((ach) => ach.userId === currentUser.id);
        const diagnosis = getDiagnosisByUser(currentUser.id);
        
        return (
          <UserProfile
            user={currentUser}
            badges={badges}
            userBadges={userBadges}
            achievements={achievements}
            cognitiveDiagnosis={diagnosis}
          />
        );
      }

      case '/exercises': {
        if (!currentUser) return null;
        const exercises = getExercises();
        const attempts = getExerciseAttempts().filter((att) => att.userId === currentUser.id);
        
        return (
          <Exercises
            exercises={exercises}
            attempts={attempts}
            onSubmitAnswer={(exerciseId, answer) => {
              const exercise = getExercises().find((ex) => ex.id === exerciseId);
              if (!exercise) return;
              
              const isCorrect = answer.trim() === exercise.correctAnswer;
              const score = isCorrect ? exercise.points : Math.floor(exercise.points * 0.5);
              
              const attempt = {
                id: `att${Date.now()}`,
                exerciseId,
                userId: currentUser.id,
                answer: answer,
                isCorrect,
                score,
                timeSpent: 0,
                createdAt: new Date().toISOString(),
              };
              
              addExerciseAttempt(attempt);
            }}
          />
        );
      }

      default: {
        // 问题详情页面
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
        
        // 代码实训编辑器（必须在其他code-labs路由之前检查）
        if (currentRoute.startsWith('/code-labs/') && currentRoute.endsWith('/edit')) {
          if (!currentUser || (currentUser.role !== 'teacher' && currentUser.role !== 'admin')) {
            toast.error('无权编辑代码实训');
            navigate('/code-labs');
            return null;
          }
          
          const labId = currentRoute.split('/')[2];
          const labs = getCodeLabs();
          const labData = labId !== 'new' ? labs.find((l) => l.id === labId) : undefined;
          const courses = apiCourses;
          
          return (
            <CodeLabEditor
              labId={labId !== 'new' ? labId : undefined}
              labData={labData}
              courses={courses}
              onBack={() => navigate('/code-labs')}
              onSave={(labDataToSave) => {
                if (labId === 'new') {
                  toast.success('代码实训创建成功');
                } else {
                  toast.success('代码实训更新成功');
                }
                navigate('/code-labs');
              }}
            />
          );
        }
        
        // 课程编辑器（必须在课程详情页之前检查）
        if (currentRoute.startsWith('/courses/') && currentRoute.endsWith('/edit')) {
          if (!currentUser || (currentUser.role !== 'teacher' && currentUser.role !== 'admin')) {
            toast.error('无权编辑课程');
            navigate('/courses');
            return null;
          }
          
          const courseId = currentRoute.split('/')[2];
          
          return (
            <CourseEditor
              courseId={courseId !== 'new' ? courseId : undefined}
              onBack={() => navigate('/courses')}
              onSave={async (courseData, chapters) => {
                try {
                  const payload = {
                    title: courseData.title,
                    description: courseData.description,
                    cover_url: courseData.thumbnail,
                    status: courseData.status || 'draft',
                  };
                  let savedCourseId = courseId;
                  if (courseId === 'new') {
                    const res = await api.post('/courses/', payload);
                    savedCourseId = res.data?.data?.id;
                    console.log('[save] created course:', savedCourseId, 'chapters:', chapters?.length);
                    if (!savedCourseId) throw new Error('no id returned');
                    toast.success('课程创建成功');
                  } else {
                    await api.put(`/courses/${courseId}`, payload);
                    console.log('[save] updated course:', courseId, 'chapters:', chapters?.length);
                    toast.success('课程更新成功');
                  }
                  // 保存章节（含内容）
                  if (savedCourseId && chapters?.length) {
                    for (let i = 0; i < chapters.length; i++) {
                      const ch = chapters[i];
                      const chPayload = {
                        title: ch.title || `第${i + 1}章`,
                        sort_order: ch.order || i,
                      };
                      let chapterId = ch.id;
                      try {
                        const isRealId = ch.id && ch.id.includes('-') && /^[a-f0-9-]{36}$/.test(ch.id);
                        if (isRealId) {
                          await api.put(`/courses/chapters/${ch.id}`, chPayload);
                          chapterId = ch.id;
                        } else {
                          const chRes = await api.post(`/courses/${savedCourseId}/chapters`, chPayload);
                          chapterId = chRes.data?.data?.id;
                        }
                      } catch (chErr: any) {
                        console.error('[save] chapter failed:', chPayload.title, chErr?.response?.data || chErr);
                        continue;
                      }

                      // 保存章节内容为段落——按 ## 标题拆分为 section
                      if (chapterId && ch.content) {
                        const sections = splitContentIntoSections(ch.content);
                        for (let si = 0; si < sections.length; si++) {
                          try {
                            const existingId = ch.id?.includes('-') ? undefined : undefined;
                            await api.post(`/courses/chapters/${chapterId}/sections`, {
                              title: sections[si].title,
                              content: { text: sections[si].content },
                              content_type: 'markdown',
                              sort_order: si,
                            });
                          } catch (secErr: any) {
                            console.error('[save] section failed:', sections[si].title, secErr?.response?.data || secErr);
                          }
                        }
                      }
                    }
                  }
                } catch (err: any) {
                  console.error('[save] error:', err?.response?.data || err);
                  toast.error(err?.response?.data?.message || t('common.error'));
                }
                await loadApiCourses();
                navigate('/courses');
              }}
            />
          );
        }
        
        // 知识图谱页面（必须在课程详情页之前检查）
        if (currentRoute.endsWith('/knowledge-graph')) {
          if (!currentUser) return null;
          const courseId = currentRoute.split('/')[2];
          return (
            <KnowledgeGraphRouteWrapper
              courseId={courseId}
              apiCourses={apiCourses}
              userRole={currentUser.role}
              navigate={(route) => navigate(route)}
              onBack={() => navigate(`/courses/${courseId}`)}
            />
          );
        }

        // 课程习题页面
        if (currentRoute.endsWith('/exercises')) {
          if (!currentUser) return null;
          const courseId = currentRoute.split('/')[2];
          const course = apiCourses.find((c) => c.id === courseId);
          
          if (!course) {
            toast.error(t('courses.courseNotFound'));
            navigate('/courses');
            return null;
          }
          
          const exercises = getExercises().filter((ex) => ex.courseId === courseId);
          const attempts = getExerciseAttempts().filter((att) => att.userId === currentUser.id);
          
          return (
            <div className="space-y-6">
              <Button variant="ghost" onClick={() => navigate(`/courses/${courseId}`)}>
                ← 返回课程
              </Button>
              <Exercises
                exercises={exercises}
                attempts={attempts}
                courseId={courseId}
                onSubmitAnswer={(exerciseId, answer) => {
                  const exercise = getExercises().find((ex) => ex.id === exerciseId);
                  if (!exercise) return;
                  
                  const isCorrect = answer.trim() === exercise.correctAnswer;
                  const score = isCorrect ? exercise.points : Math.floor(exercise.points * 0.5);
                  
                  const attempt = {
                    id: `att${Date.now()}`,
                    exerciseId,
                    userId: currentUser.id,
                    answer: answer,
                    isCorrect,
                    score,
                    timeSpent: 0,
                    createdAt: new Date().toISOString(),
                  };
                  
                  addExerciseAttempt(attempt);
                }}
              />
            </div>
          );
        }

        // 处理课程详情页（通用 catch-all，必须在 knowledge-graph/exercises 之后）
        if (currentRoute.startsWith('/courses/')) {
          if (!currentUser) return null;
          const rawPath = currentRoute.replace('/courses/', '');
          const [courseId, queryStr] = rawPath.includes('?') ? rawPath.split('?') : [rawPath, ''];
          const params = new URLSearchParams(queryStr);
          const initialChapterId = params.get('chapter') || undefined;
          return (
            <CourseDetailView
              courseId={courseId}
              currentUser={currentUser}
              apiCourses={apiCourses}
              loadCourseDetail={loadCourseDetail}
              courseDetail={courseDetail}
              courseDetailLoading={courseDetailLoading}
              initialChapterId={initialChapterId}
              navigate={navigate}
              t={t}
            />
          );
        }

        // 试卷系统路由
        if (currentRoute === '/exams') {
          if (!currentUser) return null;
          
          const exams = getExams();
          const attempts = getExamAttempts();
          
          return (
            <ExamList
              exams={exams}
              attempts={attempts}
              userRole={currentUser.role}
              userId={currentUser.id}
              onCreateExam={() => navigate('/exams/new/edit')}
              onEditExam={(examId) => navigate(`/exams/${examId}/edit`)}
              onViewExam={(examId) => navigate(`/exams/${examId}`)}
              onGradeExam={(examId) => navigate(`/exams/${examId}/grade`)}
              onDeleteExam={(examId) => {
                deleteExam(examId);
                toast.success('试卷已删除');
              }}
            />
          );
        }

        // 试卷编辑器
        if (currentRoute.endsWith('/edit') && currentRoute.startsWith('/exams/')) {
          if (!currentUser || (currentUser.role !== 'teacher' && currentUser.role !== 'admin')) {
            toast.error('无权编辑试卷');
            navigate('/exams');
            return null;
          }
          
          const examId = currentRoute.split('/')[2];
          const exercises = getExercises();
          
          return (
            <ExamEditor
              examId={examId !== 'new' ? examId : undefined}
              exercises={exercises}
              onBack={() => navigate('/exams')}
              onSave={(examData, questions) => {
                if (examId === 'new') {
                  const newExam = {
                    id: `exam${Date.now()}`,
                    creatorId: currentUser.id,
                    creatorName: currentUser.username,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                    ...examData,
                  };
                  addExam(newExam);
                  questions.forEach((q) => addExamQuestion(q));
                  toast.success('试卷创建成功');
                } else {
                  updateExam(examId, {
                    ...examData,
                    updatedAt: new Date().toISOString(),
                  });
                  toast.success('试卷更新成功');
                }
                navigate('/exams');
              }}
            />
          );
        }

        // 试卷详情/答题/批改
        if (currentRoute.startsWith('/exams/')) {
          if (!currentUser) return null;
          
          const segments = currentRoute.split('/');
          const examId = segments[2];
          const isGradeMode = segments[3] === 'grade';
          
          const exams = getExams();
          const exam = exams.find((e) => e.id === examId);
          
          if (!exam) {
            toast.error('试卷不存在');
            navigate('/exams');
            return null;
          }
          
          const questions = getQuestionsByExam(examId);
          const exercises = getExercises();
          const attempts = getAttemptsByExam(examId);
          const userAttempt = attempts.find((a) => a.userId === currentUser.id);
          
          return (
            <ExamDetail
              exam={exam}
              questions={questions}
              exercises={exercises}
              attempt={userAttempt}
              allAttempts={isGradeMode ? attempts : undefined}
              userRole={currentUser.role}
              userId={currentUser.id}
              onBack={() => navigate('/exams')}
              onSubmit={(answers) => {
                if (userAttempt) {
                  updateExamAttempt(userAttempt.id, {
                    status: 'submitted',
                    submitTime: new Date().toISOString(),
                    answers,
                  });
                } else {
                  const newAttempt = {
                    id: `attempt${Date.now()}`,
                    examId,
                    userId: currentUser.id,
                    userName: currentUser.username,
                    startTime: new Date().toISOString(),
                    submitTime: new Date().toISOString(),
                    duration: 0,
                    status: 'submitted' as const,
                    answers,
                  };
                  addExamAttempt(newAttempt);
                }
                toast.success(t('exams.examSubmitted'));
                navigate('/exams');
              }}
              onGrade={(attemptId, questionId, score, feedback) => {
                // 实现批改逻辑
                toast.success(t('exams.gradeSaved'));
              }}
              onExport={(format) => {
                toast.info(`导出为${format === 'data' ? 'Excel' : 'PDF'}（原型占位）`);
              }}
            />
          );
        }
        
        // 证明世界路由
        if (currentRoute === '/proof-worlds') {
          return <ProofWorlds onNavigate={navigate} />;
        }
        
        if (currentRoute.startsWith('/proof-worlds/')) {
          const worldId = currentRoute.split('/')[2];
          return <ProofWorldDetail worldId={worldId} onNavigate={navigate} />;
        }
        
        if (currentRoute.startsWith('/proof-challenge/')) {
          const challengeId = currentRoute.split('/')[2];
          return <ProofChallengeDetail challengeId={challengeId} onNavigate={navigate} />;
        }
        
        if (currentRoute === '/proof-management') {
          if (currentUser.role === 'student') {
            toast.error('无权访问此页面');
            navigate('/dashboard');
            return null;
          }
          return <ProofManagement />;
        }
        
        // 班级管理路由
        if (currentRoute === '/classes') {
          if (!currentUser || (currentUser.role !== 'teacher' && currentUser.role !== 'admin')) {
            toast.error('无权访问此页面');
            navigate('/dashboard');
            return null;
          }
          return (
            <ClassManagement
              userRole={currentUser.role}
              userId={currentUser.id}
              onViewClass={(classId) => navigate(`/classes/${classId}`)}
              onCreateClass={() => navigate('/classes/new/edit')}
            />
          );
        }

        // 班级编辑器
        if (currentRoute.endsWith('/edit') && currentRoute.startsWith('/classes/')) {
          if (!currentUser || (currentUser.role !== 'teacher' && currentUser.role !== 'admin')) {
            toast.error('无权编辑班级');
            navigate('/classes');
            return null;
          }
          const classId = currentRoute.split('/')[2];
          return (
            <ClassEditor
              classId={classId !== 'new' ? classId : undefined}
              onBack={() => navigate('/classes')}
              onSave={() => navigate('/classes')}
            />
          );
        }

        if (currentRoute.startsWith('/classes/')) {
          if (!currentUser || (currentUser.role !== 'teacher' && currentUser.role !== 'admin')) {
            toast.error('无权访问此页面');
            navigate('/dashboard');
            return null;
          }
          const classId = currentRoute.split('/')[2];
          return (
            <ClassDetail
              classId={classId}
              onBack={() => navigate('/classes')}
            />
          );
        }
        
        return null;
      }
    }
  };

  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse">{t("common.loading")}</div>
      </div>
    );
  }

  // 如果未登录，显示登录/注册页面
  if (!currentUser) {
    return (
      <>
        {renderPage()}
        <Toaster />
      </>
    );
  }

  // 已登录，显示完整布局
  return (
    <div className="min-h-screen bg-background">
      <Navbar
        user={currentUser}
        theme={theme}
        onThemeToggle={handleThemeToggle}
        onRoleSwitch={handleRoleSwitch}
        onLogout={handleLogout}
        onSearch={(query) => toast.info(`搜索：${query}（原型占位）`)}
        onNavigateToProfile={() => navigate('/profile')}
        onNavigateToNotifications={() => navigate('/notifications')}
        unreadNotificationCount={getNotificationsByUser(currentUser.id).filter(n => !n.isRead).length}
        onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)}
      />
      
      <div className="flex">
        <Sidebar
          currentPath={currentRoute}
          userRole={currentUser.role}
          onNavigate={navigate}
          mobileOpen={mobileMenuOpen}
          onMobileClose={() => setMobileMenuOpen(false)}
        />
        
        <main className="flex-1 lg:ml-64 mt-16 p-4 md:p-6 lg:p-8">
          <div className="container max-w-[1200px] mx-auto">
            {renderPage()}
          </div>
        </main>
      </div>
      
      <Toaster />
    </div>
  );
}