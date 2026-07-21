// 问题详情页面 - 查看问题和答案

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, MessageCircle, ThumbsUp, ThumbsDown, Pin, CheckCircle2, Send, Sparkles, User } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Textarea } from '../components/ui/textarea';
import { Separator } from '../components/ui/separator';
import { Avatar, AvatarFallback } from '../components/ui/avatar';
import type { Question, Answer, Course, UserRole } from '../lib/types';

interface QuestionDetailProps {
  question: Question;
  answers: Answer[];
  course: Course;
  userRole: UserRole;
  userId: string;
  onBack: () => void;
  onAddAnswer: (content: string) => void;
  onTogglePin: () => void;
  onResolveQuestion: () => void;
  onVote: (answerId: string, voteType: 'up' | 'down') => void;
}

export function QuestionDetail({
  question,
  answers,
  course,
  userRole,
  userId,
  onBack,
  onAddAnswer,
  onTogglePin,
  onResolveQuestion,
  onVote,
}: QuestionDetailProps) {
  const { t } = useTranslation();
  const [answerContent, setAnswerContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffInMs = now.getTime() - date.getTime();
    const diffInMinutes = Math.floor(diffInMs / 60000);
    const diffInHours = Math.floor(diffInMs / 3600000);
    const diffInDays = Math.floor(diffInMs / 86400000);

    if (diffInMinutes < 60) {
      return t('common.minutesAgo', { count: diffInMinutes });
    } else if (diffInHours < 24) {
      return t('common.hoursAgo', { count: diffInHours });
    } else if (diffInDays < 7) {
      return t('common.daysAgo', { count: diffInDays });
    } else {
      return date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    }
  };

  const handleSubmitAnswer = async () => {
    if (!answerContent.trim()) return;

    setIsSubmitting(true);
    try {
      await onAddAnswer(answerContent.trim());
      setAnswerContent('');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 对答案排序：教师答案在前，然后按点赞数
  const sortedAnswers = [...answers].sort((a, b) => {
    if (a.isTeacher && !b.isTeacher) return -1;
    if (!a.isTeacher && b.isTeacher) return 1;
    return (b.upvotes - b.downvotes) - (a.upvotes - a.downvotes);
  });

  const isQuestionOwner = question.userId === userId;
  const canManageQuestion = userRole === 'teacher' || userRole === 'admin' || isQuestionOwner;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Button variant="ghost" onClick={onBack} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t('qa.backToQA')}
        </Button>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-start gap-3 mb-2">
              {question.isPinned && (
                <Pin className="h-5 w-5 text-primary flex-shrink-0 mt-1" />
              )}
              <h1 className="text-3xl break-words">{question.title}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <Badge variant="outline" className="gap-1">
                {question.type === 'ai' ? (
                  <>
                    <Sparkles className="h-3 w-3" />
                    {t('qa.aiTab')}
                  </>
                ) : (
                  <>
                    <User className="h-3 w-3" />
                    {t('qa.teacherTab')}
                  </>
                )}
              </Badge>
              <span>{course.title}</span>
              <span>•</span>
              <span>{formatDate(question.createdAt)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge
              variant={
                question.status === 'resolved'
                  ? 'default'
                  : question.status === 'answered'
                  ? 'secondary'
                  : 'outline'
              }
              className="gap-1"
            >
              {question.status === 'resolved' && (
                <CheckCircle2 className="h-3 w-3" />
              )}
              {question.status === 'resolved'
                ? t('qa.status.resolved')
                : question.status === 'answered'
                ? t('qa.status.answered')
                : t('qa.status.open')}
            </Badge>

            {canManageQuestion && question.status !== 'resolved' && (
              <>
                {(userRole === 'teacher' || userRole === 'admin') && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onTogglePin}
                  >
                    {question.isPinned ? t('qa.unpin') : t('qa.pin')}
                  </Button>
                )}

                {answers.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onResolveQuestion}
                  >
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    {t('qa.resolve')}
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* 问题内容 */}
      <Card>
        <CardContent className="pt-6">
          <div className="prose prose-sm max-w-none">
            <p className="whitespace-pre-wrap">{question.content}</p>
          </div>
        </CardContent>
      </Card>

      {/* 答案列表 */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl flex items-center gap-2">
            <MessageCircle className="h-5 w-5" />
            {t('qa.answerCount', { count: answers.length })}
          </h2>
        </div>

        {sortedAnswers.length > 0 ? (
          <div className="space-y-4">
            {sortedAnswers.map((answer) => (
              <Card key={answer.id} className={answer.isTeacher ? 'border-primary/50' : ''}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>
                          {answer.isTeacher ? t('common.teacherAbbr') : t('common.studentAbbr')}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">
                            {answer.isTeacher ? t('qa.teacherDisplayName') : t('qa.studentDisplayName')}
                          </span>
                          {answer.isTeacher && (
                            <Badge variant="default" className="text-xs">
                              {t('auth.teacher')}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(answer.createdAt)}
                        </p>
                      </div>
                    </div>

                    {/* 投票按钮 */}
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onVote(answer.id, 'up')}
                        className="gap-1"
                      >
                        <ThumbsUp className="h-4 w-4" />
                        <span className="text-xs">{answer.upvotes}</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onVote(answer.id, 'down')}
                        className="gap-1"
                      >
                        <ThumbsDown className="h-4 w-4" />
                        <span className="text-xs">{answer.downvotes}</span>
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="prose prose-sm max-w-none">
                    <p className="whitespace-pre-wrap">{answer.content}</p>
                  </div>

                  {/* RAG来源（如果有） */}
                  {answer.sources && answer.sources.length > 0 && (
                    <>
                      <Separator className="my-4" />
                      <div className="text-sm">
                        <p className="text-muted-foreground mb-2">{t('qa.sources')}:</p>
                        <div className="space-y-2">
                          {answer.sources.map((source) => (
                            <div
                              key={source.id}
                              className="rounded-lg border p-3 bg-muted/30"
                            >
                              <div className="flex items-center gap-2 mb-1">
                                <Badge variant="outline" className="text-xs">
                                  {source.type === 'note' ? t('common.note') : t('qa.contextLecture')}
                                </Badge>
                                <span className="text-xs font-medium">
                                  {source.title}
                                </span>
                              </div>
                              <p className="text-xs text-muted-foreground line-clamp-2">
                                {source.excerpt}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8 text-muted-foreground">
                <MessageCircle className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>{t('qa.noAnswersHint')}</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* 回答输入框 */}
      {question.status !== 'resolved' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {userRole === 'teacher' || userRole === 'admin' ? t('qa.addTeacherAnswer') : t('qa.addAnswer')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder={
                userRole === 'teacher' || userRole === 'admin'
                  ? t('qa.teacherAnswerPlaceholder')
                  : t('qa.studentAnswerPlaceholder')
              }
              rows={6}
              value={answerContent}
              onChange={(e) => setAnswerContent(e.target.value)}
            />
            <div className="flex justify-end">
              <Button
                onClick={handleSubmitAnswer}
                disabled={!answerContent.trim() || isSubmitting}
              >
                <Send className="mr-2 h-4 w-4" />
                {isSubmitting ? t('common.submitting') : t('qa.submitAnswer')}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
