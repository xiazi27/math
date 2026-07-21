// 试卷详情/答题/阅卷页面 - 多功能合一

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Clock,
  Send,
  Save,
  CheckCircle,
  XCircle,
  Bot,
  User,
  FileText,
  Download,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Input } from '../components/ui/input';
import { Progress } from '../components/ui/progress';
import { Separator } from '../components/ui/separator';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { toast } from 'sonner';
import type { Exam, Exercise, ExamQuestion, ExamAttempt, UserRole } from '../lib/types';

interface ExamDetailProps {
  exam: Exam;
  questions: ExamQuestion[];
  exercises: Exercise[];
  attempt?: ExamAttempt; // 学生的答卷记录
  allAttempts?: ExamAttempt[]; // 教师查看所有学生答卷
  userRole: UserRole;
  userId?: string;
  onBack: () => void;
  onSubmit?: (answers: any[]) => void;
  onGrade?: (attemptId: string, questionId: string, score: number, feedback: string) => void;
  onExport?: (format: 'data' | 'pdf') => void;
}

export function ExamDetail({
  exam,
  questions,
  exercises,
  attempt,
  allAttempts = [],
  userRole,
  userId = 'u1',
  onBack,
  onSubmit,
  onGrade,
  onExport,
}: ExamDetailProps) {
  const { t } = useTranslation();
  const isStudent = userRole === 'student';
  const isTeacher = userRole === 'teacher' || userRole === 'admin';

  // 学生答题状态
  const [answers, setAnswers] = useState<{ [key: string]: string | string[] }>(
    attempt?.answers?.reduce((acc, ans) => {
      acc[ans.questionId] = ans.answer;
      return acc;
    }, {} as { [key: string]: string | string[] }) || {}
  );
  const [timeRemaining, setTimeRemaining] = useState(exam.duration * 60); // 秒

  // Mock export helpers
  const handleExportCSV = () => {
    if (!allAttempts || allAttempts.length === 0) {
      toast.info('暂无提交记录可导出');
      return;
    }
    const BOM = '﻿';
    const header = '学生姓名,得分,总分,用时(分钟),状态,提交时间\n';
    const rows = allAttempts.map((a) =>
      `${a.userName || '-'},${a.score ?? '-'},${exam.totalPoints},${Math.round((a.duration || 0) / 60)},${a.status},${a.submitTime || '-'}`
    ).join('\n');
    const blob = new Blob([BOM + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${exam.title}-成绩单.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('成绩数据导出成功');
  };

  const handleExportPDF = () => {
    if (!allAttempts || allAttempts.length === 0) {
      toast.info('暂无提交记录可导出');
      return;
    }
    let html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + exam.title + '</title>';
    html += '<style>body{font-family:sans-serif;padding:20px} h1{color:#333} table{border-collapse:collapse;width:100%} th,td{border:1px solid #ddd;padding:10px;text-align:left} th{background:#f5f5f5}</style></head><body>';
    html += '<h1>' + exam.title + ' - ' + allAttempts.length + '人参与</h1>';
    html += '<table><tr><th>{t("auth.student")}</th><th>得分</th><th>{t("exams.totalPoints")}</th><th>用时(分钟)</th><th>状态</th><th>提交时间</th></tr>';
    allAttempts.forEach((a) => {
      html += '<tr><td>' + (a.userName || '-') + '</td><td>' + (a.score ?? '-') + '</td><td>' + exam.totalPoints + '</td><td>' + Math.round((a.duration || 0) / 60) + '</td><td>' + a.status + '</td><td>' + (a.submitTime || '-') + '</td></tr>';
    });
    html += '</table></body></html>';
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
      setTimeout(() => printWindow.print(), 500);
      toast.success('PDF导出已打开打印对话框');
    }
  };

  // 教师批改状态
  const [selectedAttempt, setSelectedAttempt] = useState<ExamAttempt | null>(
    allAttempts[0] || null
  );
  const [gradingScores, setGradingScores] = useState<{ [key: string]: number }>({});
  const [gradingFeedback, setGradingFeedback] = useState<{ [key: string]: string }>({});

  // 关联习题详情
  const questionsWithExercises = questions
    .map((q) => {
      const exercise = exercises.find((ex) => ex.id === q.exerciseId);
      if (!exercise) {
        console.warn(`Exercise not found for question ${q.id}, exerciseId: ${q.exerciseId}`);
        return null;
      }
      return {
        ...q,
        exercise,
      };
    })
    .filter((q): q is NonNullable<typeof q> => q !== null)
    .sort((a, b) => a.order - b.order);

  const handleAnswerChange = (questionId: string, answer: string | string[]) => {
    setAnswers({ ...answers, [questionId]: answer });
  };

  const handleSubmit = () => {
    const formattedAnswers = Object.entries(answers).map(([qId, ans]) => ({
      questionId: qId,
      answer: ans,
    }));
    onSubmit?.(formattedAnswers);
  };

  const handleGradeQuestion = (questionId: string) => {
    const score = gradingScores[questionId] || 0;
    const feedback = gradingFeedback[questionId] || '';
    if (selectedAttempt) {
      onGrade?.(selectedAttempt.id, questionId, score, feedback);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTypeLabel = (type: string) => {
    const labels = { choice: t('exercises.type.choice'), fill: t('exercises.type.fill'), proof: t('exercises.type.proof'), code: t('exercises.type.code') };
    return labels[type as keyof typeof labels] || type;
  };

  // 学生答题视图
  if (isStudent && (!attempt || attempt.status === 'in-progress')) {
    return (
      <div className="min-h-screen bg-background pb-20">
        {/* Fixed Header */}
        <div className="sticky top-0 z-10 border-b bg-card">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button variant="ghost" onClick={onBack}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  返回
                </Button>
                <div>
                  <h1 className="text-xl">{exam.title}</h1>
                  <p className="text-sm text-muted-foreground">
                    共 {questions.length} 题 · 满分 {exam.totalPoints} 分
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-yellow-600">
                  <Clock className="h-5 w-5" />
                  <span className="text-lg">{formatTime(timeRemaining)}</span>
                </div>
                <Button variant="outline" onClick={handleSubmit}>
                  <Save className="mr-2 h-4 w-4" />
                  保存草稿
                </Button>
                <Button onClick={handleSubmit}>
                  <Send className="mr-2 h-4 w-4" />
                  提交
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Questions */}
        <div className="container mx-auto px-4 py-6 max-w-4xl">
          <div className="space-y-6">
            {questionsWithExercises.map((q, index) => (
              <Card key={q.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-lg">
                      第 {index + 1} 题 ({q.points} 分)
                    </CardTitle>
                    <Badge variant="outline">{getTypeLabel(q.exercise.type)}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="prose prose-sm max-w-none">
                    <p>{q.exercise.content}</p>
                  </div>

                  {/* 选择题 */}
                  {q.exercise.type === 'choice' && q.exercise.options && (
                    <RadioGroup
                      value={answers[q.id] as string}
                      onValueChange={(value) => handleAnswerChange(q.id, value)}
                    >
                      {q.exercise.options.map((option, i) => (
                        <div key={i} className="flex items-center space-x-2">
                          <RadioGroupItem value={option} id={`${q.id}-${i}`} />
                          <Label htmlFor={`${q.id}-${i}`} className="cursor-pointer">
                            {option}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  )}

                  {/* 填空题 */}
                  {q.exercise.type === 'fill' && (
                    <Input
                      placeholder="请输入答案"
                      value={(answers[q.id] as string) || ''}
                      onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    />
                  )}

                  {/* 证明题和编程题 */}
                  {(q.exercise.type === 'proof' || q.exercise.type === 'code') && (
                    <Textarea
                      placeholder={
                        q.exercise.type === 'proof' ? '请输入证明过程...' : '请输入代码...'
                      }
                      value={(answers[q.id] as string) || ''}
                      onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                      className="min-h-[200px] font-mono text-sm"
                    />
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 学生查看成绩视图
  if (isStudent && attempt && (attempt.status === 'submitted' || attempt.status === 'graded')) {
    return (
      <div className="min-h-screen bg-background">
        <div className="border-b bg-card">
          <div className="container mx-auto px-4 py-4">
            <Button variant="ghost" onClick={onBack} className="mb-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              返回
            </Button>
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-2xl mb-2">{exam.title}</h1>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span>共 {questions.length} 题</span>
                  <span>满分 {exam.totalPoints} 分</span>
                  <Badge
                    variant={attempt.status === 'graded' ? 'default' : 'secondary'}
                  >
                    {attempt.status === 'graded' ? t('exams.status.graded') : '待批改'}
                  </Badge>
                </div>
              </div>
              {attempt.status === 'graded' && attempt.score !== undefined && (
                <div className="text-right">
                  <div className="text-sm text-muted-foreground mb-1">总得分</div>
                  <div className="text-4xl">
                    <span className="text-green-600">{attempt.score}</span>
                    <span className="text-xl text-muted-foreground">/{exam.totalPoints}</span>
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">
                    {attempt.score >= exam.passingScore ? '及格' : '不及格'}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-6 max-w-4xl">
          {attempt.status === 'submitted' ? (
            <Alert>
              <Clock className="h-4 w-4" />
              <AlertDescription>
                试卷已提交，正在批改中，请耐心等待...
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-6">
              {questionsWithExercises.map((q, index) => {
                const answer = attempt.answers?.find((a) => a.questionId === q.id);
                return (
                  <Card key={q.id}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <CardTitle className="text-lg">
                          第 {index + 1} 题 ({q.points} 分)
                        </CardTitle>
                        {answer && (
                          <div className="flex items-center gap-2">
                            {answer.isCorrect ? (
                              <CheckCircle className="h-5 w-5 text-green-600" />
                            ) : (
                              <XCircle className="h-5 w-5 text-red-600" />
                            )}
                            <span className="text-lg">
                              {answer.score}/{q.points}
                            </span>
                          </div>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <div className="text-sm text-muted-foreground mb-1">{t("exams.questions")}</div>
                        <div className="prose prose-sm">{q.exercise.content}</div>
                      </div>

                      <div>
                        <div className="text-sm text-muted-foreground mb-1">你的答案</div>
                        <div className="p-3 rounded-lg bg-muted">
                          {Array.isArray(answer?.answer)
                            ? answer.answer.join(', ')
                            : answer?.answer}
                        </div>
                      </div>

                      {exam.allowReview && (
                        <div>
                          <div className="text-sm text-muted-foreground mb-1">正确答案</div>
                          <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800">
                            {Array.isArray(q.exercise.correctAnswer)
                              ? q.exercise.correctAnswer.join(', ')
                              : q.exercise.correctAnswer}
                          </div>
                        </div>
                      )}

                      {answer?.feedback && (
                        <div>
                          <div className="text-sm text-muted-foreground mb-1 flex items-center gap-2">
                            {answer.gradingType === 'ai' ? (
                              <>
                                <Bot className="h-4 w-4" />
                                AI批改反馈
                              </>
                            ) : (
                              <>
                                <User className="h-4 w-4" />
                                教师批改反馈
                              </>
                            )}
                          </div>
                          <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800">
                            {answer.feedback}
                          </div>
                        </div>
                      )}

                      {exam.allowReview && q.exercise.explanation && (
                        <div>
                          <div className="text-sm text-muted-foreground mb-1">{t("exercises.explanation")}</div>
                          <div className="p-3 rounded-lg bg-accent">
                            {q.exercise.explanation}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 教师批改视图
  if (isTeacher) {
    return (
      <div className="min-h-screen bg-background">
        <div className="border-b bg-card">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <Button variant="ghost" onClick={onBack}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  返回
                </Button>
                <div>
                  <h1 className="text-2xl">{exam.title}</h1>
                  <p className="text-sm text-muted-foreground">
                    {allAttempts.length} 人参与 · {allAttempts.filter((a) => a.status === 'graded').length} 人已批改
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleExportCSV}>
                  <Download className="mr-2 h-4 w-4" />
                  导出数据
                </Button>
                <Button variant="outline" onClick={handleExportPDF}>
                  <FileText className="mr-2 h-4 w-4" />
                  导出PDF
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-6">
          <Tabs defaultValue="students">
            <TabsList>
              <TabsTrigger value="students">学生答卷</TabsTrigger>
              <TabsTrigger value="statistics">统计分析</TabsTrigger>
            </TabsList>

            <TabsContent value="students">
              <div className="grid gap-6 lg:grid-cols-4">
                {/* 学生列表 */}
                <Card className="lg:col-span-1">
                  <CardHeader>
                    <CardTitle>学生列表</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {allAttempts.map((att) => (
                        <button
                          key={att.id}
                          className={`w-full text-left p-3 rounded-lg border transition-colors ${
                            selectedAttempt?.id === att.id
                              ? 'border-primary bg-accent'
                              : 'hover:bg-accent'
                          }`}
                          onClick={() => setSelectedAttempt(att)}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm">{att.userName}</span>
                            {att.status === 'graded' && (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {att.score !== undefined ? `${att.score}分` : '待批改'}
                          </div>
                        </button>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* 批改区域 */}
                <div className="lg:col-span-3">
                  {!selectedAttempt ? (
                    <Card>
                      <CardContent className="flex items-center justify-center h-96">
                        <div className="text-center text-muted-foreground">
                          <User className="h-12 w-12 mx-auto mb-2 opacity-50" />
                          <p>选择一个学生开始批改</p>
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="space-y-4">
                      <Card>
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <CardTitle>{selectedAttempt.userName} 的答卷</CardTitle>
                            <div className="text-right">
                              <div className="text-sm text-muted-foreground">当前得分</div>
                              <div className="text-2xl">
                                {selectedAttempt.score || 0}/{exam.totalPoints}
                              </div>
                            </div>
                          </div>
                        </CardHeader>
                      </Card>

                      {questionsWithExercises.map((q, index) => {
                        const answer = selectedAttempt.answers?.find((a) => a.questionId === q.id);
                        const needManualGrading =
                          q.exercise.type === 'proof' || q.exercise.type === 'code';

                        return (
                          <Card key={q.id}>
                            <CardHeader>
                              <div className="flex items-start justify-between">
                                <CardTitle className="text-lg">
                                  第 {index + 1} 题 ({q.points} 分)
                                </CardTitle>
                                {answer && (
                                  <Badge
                                    variant={
                                      answer.gradingType === 'auto'
                                        ? 'default'
                                        : answer.gradingType === 'ai'
                                        ? 'secondary'
                                        : 'outline'
                                    }
                                  >
                                    {answer.gradingType === 'auto' && '自动批改'}
                                    {answer.gradingType === 'ai' && 'AI批改'}
                                    {answer.gradingType === 'manual' && '人工批改'}
                                    {!answer.gradingType && '待批改'}
                                  </Badge>
                                )}
                              </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                              <div>
                                <div className="text-sm text-muted-foreground mb-1">{t("exams.questions")}</div>
                                <div className="prose prose-sm">{q.exercise.content}</div>
                              </div>

                              <div>
                                <div className="text-sm text-muted-foreground mb-1">学生答案</div>
                                <div className="p-3 rounded-lg bg-muted whitespace-pre-wrap">
                                  {Array.isArray(answer?.answer)
                                    ? answer.answer.join(', ')
                                    : answer?.answer || '未作答'}
                                </div>
                              </div>

                              <div>
                                <div className="text-sm text-muted-foreground mb-1">标准答案</div>
                                <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800">
                                  {Array.isArray(q.exercise.correctAnswer)
                                    ? q.exercise.correctAnswer.join(', ')
                                    : q.exercise.correctAnswer}
                                </div>
                              </div>

                              {needManualGrading && (
                                <div className="space-y-3 p-4 border rounded-lg bg-accent/50">
                                  <div className="grid gap-3 sm:grid-cols-2">
                                    <div>
                                      <Label htmlFor={`score-${q.id}`}>评分 (满分 {q.points})</Label>
                                      <Input
                                        id={`score-${q.id}`}
                                        type="number"
                                        max={q.points}
                                        min={0}
                                        value={gradingScores[q.id] || answer?.manualScore || 0}
                                        onChange={(e) =>
                                          setGradingScores({
                                            ...gradingScores,
                                            [q.id]: parseInt(e.target.value) || 0,
                                          })
                                        }
                                      />
                                    </div>
                                  </div>
                                  <div>
                                    <Label htmlFor={`feedback-${q.id}`}>批改反馈</Label>
                                    <Textarea
                                      id={`feedback-${q.id}`}
                                      placeholder="给学生的批改意见..."
                                      value={gradingFeedback[q.id] || answer?.feedback || ''}
                                      onChange={(e) =>
                                        setGradingFeedback({
                                          ...gradingFeedback,
                                          [q.id]: e.target.value,
                                        })
                                      }
                                      className="min-h-[100px]"
                                    />
                                  </div>
                                  <Button onClick={() => handleGradeQuestion(q.id)}>
                                    <Save className="mr-2 h-4 w-4" />
                                    保存批改
                                  </Button>
                                </div>
                              )}

                              {answer?.score !== undefined && (
                                <div className="flex items-center justify-between p-3 rounded-lg bg-blue-50 dark:bg-blue-950">
                                  <span className="text-sm">该题得分</span>
                                  <span className="text-lg">{answer.score}/{q.points}</span>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="statistics">
              <Card>
                <CardHeader>
                  <CardTitle>成绩统计</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t("auth.student")}</TableHead>
                          <TableHead>得分</TableHead>
                          <TableHead>用时</TableHead>
                          <TableHead>状态</TableHead>
                          <TableHead>提交时间</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {allAttempts.map((att) => (
                          <TableRow key={att.id}>
                            <TableCell>{att.userName}</TableCell>
                            <TableCell>
                              {att.score !== undefined ? (
                                <span className={att.score >= exam.passingScore ? 'text-green-600' : 'text-red-600'}>
                                  {att.score}/{exam.totalPoints}
                                </span>
                              ) : (
                                '-'
                              )}
                            </TableCell>
                            <TableCell>{Math.round(att.duration / 60)} 分钟</TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  att.status === 'graded'
                                    ? 'default'
                                    : att.status === 'submitted'
                                    ? 'secondary'
                                    : 'outline'
                                }
                              >
                                {att.status === 'graded' && t('exams.status.graded')}
                                {att.status === 'submitted' && t('exams.status.submitted')}
                                {att.status === 'in-progress' && '答题中'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {att.submitTime
                                ? new Date(att.submitTime).toLocaleString('zh-CN')
                                : '-'}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    );
  }

  return null;
}
