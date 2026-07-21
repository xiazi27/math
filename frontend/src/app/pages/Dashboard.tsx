// 仪表盘页面

import { useTranslation } from 'react-i18next';
import { BookOpen, StickyNote, MessageCircleQuestion, TrendingUp, Users, Code } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import type { User, Course } from '../lib/types';

interface DashboardProps {
  user: User;
  enrolledCourses: Course[];
  progressData: Array<{ courseId: string; progress: number }>;
  stats: {
    totalNotes: number;
    totalQuestions: number;
    coursesCompleted: number;
  };
  onNavigate: (path: string) => void;
}

export function Dashboard({ user, enrolledCourses, progressData, stats, onNavigate }: DashboardProps) {
  const { t } = useTranslation();

  const roleLabels = {
    student: t('auth.student'),
    teacher: t('auth.teacher'),
    admin: t('auth.admin'),
  };

  // 学生视图
  if (user.role === 'student') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl mb-2">{t('dashboard.welcome')}，{user.username}</h1>
          <p className="text-muted-foreground">{t('dashboard.continueLearning')}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">{t('dashboard.enrolledCourses')}</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">{enrolledCourses.length}</div>
              <p className="text-xs text-muted-foreground">
                {stats.coursesCompleted} {t('dashboard.coursesCompleted')}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">{t('nav.notes')}</CardTitle>
              <StickyNote className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">{stats.totalNotes}</div>
              <p className="text-xs text-muted-foreground">
                {t('dashboard.totalNotes')}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">{t('qa.myQuestions')}</CardTitle>
              <MessageCircleQuestion className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">{stats.totalQuestions}</div>
              <p className="text-xs text-muted-foreground">
                {t('dashboard.totalQuestions')}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">{t('dashboard.progress')}</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">
                {Math.round(
                  progressData.reduce((sum, p) => sum + p.progress, 0) / progressData.length || 0
                )}%
              </div>
              <p className="text-xs text-muted-foreground">
                {t('dashboard.averageCompletion')}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{t('dashboard.continueLearning')}</CardTitle>
              <CardDescription>{t('dashboard.continueFromLast')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {enrolledCourses.slice(0, 3).map((course) => {
                const progress = progressData.find((p) => p.courseId === course.id)?.progress || 0;
                return (
                  <div
                    key={course.id}
                    className="space-y-2 cursor-pointer rounded-lg border p-3 hover:bg-accent transition-colors"
                    onClick={() => onNavigate(`/courses/${course.id}`)}
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm">{course.title}</h4>
                      <span className="text-sm text-muted-foreground">{progress}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('dashboard.quickAccess')}</CardTitle>
              <CardDescription>{t('dashboard.commonFeatures')}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2">
              <button
                onClick={() => onNavigate('/courses')}
                className="flex items-center gap-3 rounded-lg border p-3 text-left hover:bg-accent transition-colors"
              >
                <BookOpen className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm">{t('dashboard.browseCourses')}</p>
                  <p className="text-xs text-muted-foreground">{t('dashboard.viewAllCourses')}</p>
                </div>
              </button>
              <button
                onClick={() => onNavigate('/notes')}
                className="flex items-center gap-3 rounded-lg border p-3 text-left hover:bg-accent transition-colors"
              >
                <StickyNote className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm">{t('nav.notes')}</p>
                  <p className="text-xs text-muted-foreground">{t('dashboard.manageNotes')}</p>
                </div>
              </button>
              <button
                onClick={() => onNavigate('/code-labs')}
                className="flex items-center gap-3 rounded-lg border p-3 text-left hover:bg-accent transition-colors"
              >
                <Code className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm">{t('nav.codeLabs')}</p>
                  <p className="text-xs text-muted-foreground">{t('dashboard.codePractice')}</p>
                </div>
              </button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // 教师视图
  if (user.role === 'teacher') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl mb-2">{t('dashboard.teacherWorkspace')}</h1>
          <p className="text-muted-foreground">{t('dashboard.manageCourseInteraction')}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">{t('dashboard.enrolledCourses')}</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">{enrolledCourses.length}</div>
              <p className="text-xs text-muted-foreground">{t('dashboard.currentlyTeaching')}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">{t('dashboard.totalStudents')}</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">
                {enrolledCourses.reduce((sum, c) => sum + c.enrolledStudents, 0)}
              </div>
              <p className="text-xs text-muted-foreground">{t('dashboard.acrossAllCourses')}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">{t('dashboard.pendingQuestions')}</CardTitle>
              <MessageCircleQuestion className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">{stats.totalQuestions}</div>
              <p className="text-xs text-muted-foreground">{t('dashboard.needsAttention')}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">{t('nav.codeLabs')}</CardTitle>
              <Code className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">5</div>
              <p className="text-xs text-muted-foreground">{t('dashboard.publishedTasks')}</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{t('dashboard.quickActions')}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 md:grid-cols-2">
            <button
              onClick={() => onNavigate('/courses')}
              className="flex items-center gap-3 rounded-lg border p-3 text-left hover:bg-accent transition-colors"
            >
              <BookOpen className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm">{t('dashboard.manageCourses')}</p>
                <p className="text-xs text-muted-foreground">{t('courses.editCourse')}</p>
              </div>
            </button>
            <button
              onClick={() => onNavigate('/qa')}
              className="flex items-center gap-3 rounded-lg border p-3 text-left hover:bg-accent transition-colors"
            >
              <MessageCircleQuestion className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm">{t('dashboard.answerQuestions')}</p>
                <p className="text-xs text-muted-foreground">{t('dashboard.viewStudentQuestions')}</p>
              </div>
            </button>
            <button
              onClick={() => onNavigate('/code-labs')}
              className="flex items-center gap-3 rounded-lg border p-3 text-left hover:bg-accent transition-colors"
            >
              <Code className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm">{t('nav.codeLabs')}</p>
                <p className="text-xs text-muted-foreground">{t('dashboard.manageCodeLabTasks')}</p>
              </div>
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // 管理员视图
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2">{t('admin.title')}</h1>
        <p className="text-muted-foreground">{t('dashboard.systemManagement')}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">{t('dashboard.totalUsers')}</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">457</div>
            <p className="text-xs text-muted-foreground">+12 {t('dashboard.newThisMonth')}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">{t('dashboard.totalCourses')}</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{enrolledCourses.length}</div>
            <p className="text-xs text-muted-foreground">3 {t('common.draft')}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">{t('admin.ragStatus')}</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl text-green-600">{t('dashboard.normal')}</div>
            <p className="text-xs text-muted-foreground">180 {t('dashboard.documents')}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">{t('dashboard.systemLoad')}</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">23%</div>
            <p className="text-xs text-muted-foreground">{t('dashboard.runningWell')}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('dashboard.adminOperations')}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 md:grid-cols-2">
          <button
            onClick={() => onNavigate('/admin')}
            className="flex items-center gap-3 rounded-lg border p-3 text-left hover:bg-accent transition-colors"
          >
            <Users className="h-5 w-5 text-primary" />
            <div>
              <p className="text-sm">{t('admin.userManagement')}</p>
              <p className="text-xs text-muted-foreground">{t('dashboard.manageUsersPermissions')}</p>
            </div>
          </button>
          <button
            onClick={() => onNavigate('/admin')}
            className="flex items-center gap-3 rounded-lg border p-3 text-left hover:bg-accent transition-colors"
          >
            <BookOpen className="h-5 w-5 text-primary" />
            <div>
              <p className="text-sm">{t('admin.courseManagement')}</p>
              <p className="text-xs text-muted-foreground">{t('dashboard.reviewEditCourses')}</p>
            </div>
          </button>
          <button
            onClick={() => onNavigate('/admin')}
            className="flex items-center gap-3 rounded-lg border p-3 text-left hover:bg-accent transition-colors"
          >
            <TrendingUp className="h-5 w-5 text-primary" />
            <div>
              <p className="text-sm">{t('dashboard.searchSourceManagement')}</p>
              <p className="text-xs text-muted-foreground">{t('dashboard.vectorIndexStatus')}</p>
            </div>
          </button>
        </CardContent>
      </Card>
    </div>
  );
}
