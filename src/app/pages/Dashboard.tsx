// 仪表盘页面

import { BookOpen, StickyNote, MessageCircleQuestion, TrendingUp, Users, Code } from 'lucide-react';
import { useTranslation } from 'react-i18next';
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
          <h1 className="text-3xl mb-2">欢迎回来，{user.username}</h1>
          <p className="text-muted-foreground">继续您的学习之旅</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">{t("dashboard.enrolledCourses")}</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">{enrolledCourses.length}</div>
              <p className="text-xs text-muted-foreground">
                {stats.coursesCompleted} 门已完成
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">{t("qa.contextNotes")}</CardTitle>
              <StickyNote className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">{stats.totalNotes}</div>
              <p className="text-xs text-muted-foreground">
                累计记录
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">我的提问</CardTitle>
              <MessageCircleQuestion className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">{stats.totalQuestions}</div>
              <p className="text-xs text-muted-foreground">
                待解决问题
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">{t("dashboard.progress")}</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">
                {Math.round(
                  progressData.reduce((sum, p) => sum + p.progress, 0) / progressData.length || 0
                )}%
              </div>
              <p className="text-xs text-muted-foreground">
                平均完成度
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{t("courses.continueLearning")}</CardTitle>
              <CardDescription>从上次的进度继续</CardDescription>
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
              <CardTitle>快速访问</CardTitle>
              <CardDescription>常用功能入口</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2">
              <button
                onClick={() => onNavigate('/courses')}
                className="flex items-center gap-3 rounded-lg border p-3 text-left hover:bg-accent transition-colors"
              >
                <BookOpen className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm">{t("dashboard.browseCourses")}</p>
                  <p className="text-xs text-muted-foreground">查看所有可用课程</p>
                </div>
              </button>
              <button
                onClick={() => onNavigate('/notes')}
                className="flex items-center gap-3 rounded-lg border p-3 text-left hover:bg-accent transition-colors"
              >
                <StickyNote className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm">{t("qa.contextNotes")}</p>
                  <p className="text-xs text-muted-foreground">管理学习笔记</p>
                </div>
              </button>
              <button
                onClick={() => onNavigate('/code-labs')}
                className="flex items-center gap-3 rounded-lg border p-3 text-left hover:bg-accent transition-colors"
              >
                <Code className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm">{t("codeLabs.title")}</p>
                  <p className="text-xs text-muted-foreground">动手编程练习</p>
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
          <h1 className="text-3xl mb-2">教师工作台</h1>
          <p className="text-muted-foreground">管理课程与学生互动</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">{t("dashboard.enrolledCourses")}</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">{enrolledCourses.length}</div>
              <p className="text-xs text-muted-foreground">正在授课</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">学生总数</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">
                {enrolledCourses.reduce((sum, c) => sum + c.enrolledStudents, 0)}
              </div>
              <p className="text-xs text-muted-foreground">跨所有课程</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">待回答问题</CardTitle>
              <MessageCircleQuestion className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">{stats.totalQuestions}</div>
              <p className="text-xs text-muted-foreground">需要关注</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">{t("codeLabs.title")}</CardTitle>
              <Code className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">5</div>
              <p className="text-xs text-muted-foreground">已发布任务</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>快速操作</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 md:grid-cols-2">
            <button
              onClick={() => onNavigate('/courses')}
              className="flex items-center gap-3 rounded-lg border p-3 text-left hover:bg-accent transition-colors"
            >
              <BookOpen className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm">管理课程</p>
                <p className="text-xs text-muted-foreground">编辑课程内容</p>
              </div>
            </button>
            <button
              onClick={() => onNavigate('/qa')}
              className="flex items-center gap-3 rounded-lg border p-3 text-left hover:bg-accent transition-colors"
            >
              <MessageCircleQuestion className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm">回答问题</p>
                <p className="text-xs text-muted-foreground">查看学生提问</p>
              </div>
            </button>
            <button
              onClick={() => onNavigate('/code-labs')}
              className="flex items-center gap-3 rounded-lg border p-3 text-left hover:bg-accent transition-colors"
            >
              <Code className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm">{t("codeLabs.title")}</p>
                <p className="text-xs text-muted-foreground">管理编程任务</p>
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
        <h1 className="text-3xl mb-2">{t("admin.title")}</h1>
        <p className="text-muted-foreground">系统管理与监控</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">用户总数</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">457</div>
            <p className="text-xs text-muted-foreground">+12 本月新增</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">课程总数</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{enrolledCourses.length}</div>
            <p className="text-xs text-muted-foreground">3 门草稿</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">索引状态</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl text-green-600">正常</div>
            <p className="text-xs text-muted-foreground">180 个文档</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">系统负载</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">23%</div>
            <p className="text-xs text-muted-foreground">运行良好</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>管理操作</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 md:grid-cols-2">
          <button
            onClick={() => onNavigate('/admin')}
            className="flex items-center gap-3 rounded-lg border p-3 text-left hover:bg-accent transition-colors"
          >
            <Users className="h-5 w-5 text-primary" />
            <div>
              <p className="text-sm">{t("admin.userManagement")}</p>
              <p className="text-xs text-muted-foreground">管理用户与权限</p>
            </div>
          </button>
          <button
            onClick={() => onNavigate('/admin')}
            className="flex items-center gap-3 rounded-lg border p-3 text-left hover:bg-accent transition-colors"
          >
            <BookOpen className="h-5 w-5 text-primary" />
            <div>
              <p className="text-sm">{t("admin.courseManagement")}</p>
              <p className="text-xs text-muted-foreground">审核与编辑课程</p>
            </div>
          </button>
          <button
            onClick={() => onNavigate('/admin')}
            className="flex items-center gap-3 rounded-lg border p-3 text-left hover:bg-accent transition-colors"
          >
            <TrendingUp className="h-5 w-5 text-primary" />
            <div>
              <p className="text-sm">检索源管理</p>
              <p className="text-xs text-muted-foreground">向量索引状态</p>
            </div>
          </button>
        </CardContent>
      </Card>
    </div>
  );
}
