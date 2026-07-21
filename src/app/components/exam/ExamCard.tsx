// 试卷卡片组件 - 用于列表展示

import { Clock, Target, Calendar, Users, Edit, Trash2, Eye, CheckCircle2, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Checkbox } from '../ui/checkbox';
import { formatDate, getExamStats, getUserAttempt } from '../../lib/exam-utils';
import type { Exam, ExamAttempt, UserRole } from '../../lib/types';

interface ExamCardProps {
  exam: Exam;
  attempts: ExamAttempt[];
  userRole: UserRole;
  userId?: string;
  isSelected?: boolean;
  onSelect?: (examId: string) => void;
  onEdit?: (examId: string) => void;
  onGrade?: (examId: string) => void;
  onDelete?: (examId: string) => void;
  onView: (examId: string) => void;
}

export function ExamCard({
  exam,
  attempts,
  userRole,
  userId = 'u1',
  isSelected = false,
  onSelect,
  onEdit,
  onGrade,
  onDelete,
  onView,
}: ExamCardProps) {
  const { t } = useTranslation();
  const stats = getExamStats(exam.id, attempts);
  const userAttempt = getUserAttempt(exam.id, userId, attempts);
  const isTeacher = userRole === 'teacher' || userRole === 'admin';

  return (
    <Card className="hover:shadow-md transition-all flex flex-col">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              {isTeacher && onSelect && (
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={() => onSelect(exam.id)}
                  onClick={(e) => e.stopPropagation()}
                />
              )}
              <CardTitle className="text-lg truncate">{exam.title}</CardTitle>
            </div>
            <CardDescription className="line-clamp-2">{exam.description}</CardDescription>
          </div>
          <Badge
            variant={
              exam.status === 'published'
                ? 'default'
                : exam.status === 'draft'
                ? 'secondary'
                : 'outline'
            }
          >
            {exam.status === 'published' && t('exams.status.published')}
            {exam.status === 'draft' && t('common.draft')}
            {exam.status === 'archived' && t('common.archived')}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col flex-1">
        <div className="space-y-4 flex-1">
          {/* 基本信息 */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Target className="h-4 w-4" />
              <span>满分 {exam.totalPoints} 分</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>{exam.duration} 分钟</span>
            </div>
            {exam.startTime && (
              <div className="flex items-center gap-2 text-muted-foreground col-span-2">
                <Calendar className="h-4 w-4" />
                <span className="text-xs truncate">
                  {formatDate(exam.startTime)} - {formatDate(exam.endTime!)}
                </span>
              </div>
            )}
          </div>

          {/* 教师视图：统计信息 */}
          {isTeacher && (
            <div className="pt-3 border-t">
              <div className="grid grid-cols-3 gap-2 text-center text-sm">
                <div>
                  <div className="text-muted-foreground">参与人数</div>
                  <div className="text-lg">{stats.total}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">{t("exams.status.graded")}</div>
                  <div className="text-lg">{stats.graded}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">平均分</div>
                  <div className="text-lg">{stats.avgScore}</div>
                </div>
              </div>
            </div>
          )}

          {/* 学生视图：答卷状态 */}
          {userRole === 'student' && userAttempt && (
            <div className="pt-3 border-t">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {userAttempt.status === 'graded' && (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <span className="text-sm">{t("exams.status.graded")}</span>
                    </>
                  )}
                  {userAttempt.status === 'submitted' && (
                    <>
                      <Clock className="h-4 w-4 text-yellow-600" />
                      <span className="text-sm">待批改</span>
                    </>
                  )}
                  {userAttempt.status === 'in-progress' && (
                    <>
                      <XCircle className="h-4 w-4 text-blue-600" />
                      <span className="text-sm">答题中</span>
                    </>
                  )}
                </div>
                {userAttempt.score !== undefined && (
                  <div className="text-lg">
                    <span className="text-green-600">{userAttempt.score}</span>
                    <span className="text-muted-foreground text-sm">/{exam.totalPoints}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-2 pt-4 mt-auto">
          {isTeacher ? (
            <>
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => onEdit?.(exam.id)}
              >
                <Edit className="h-4 w-4 mr-1" />
                编辑
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => onGrade?.(exam.id)}
              >
                <Users className="h-4 w-4 mr-1" />
                批阅
              </Button>
              <Button variant="outline" size="sm" onClick={() => onDelete?.(exam.id)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Button className="w-full" onClick={() => onView(exam.id)}>
              <Eye className="h-4 w-4 mr-2" />
              {userAttempt
                ? userAttempt.status === 'in-progress'
                  ? '继续答题'
                  : '查看试卷'
                : t('exams.startExam')}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}