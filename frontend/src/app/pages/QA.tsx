// 问答中心页面

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MessageCircleQuestion, Pin, CheckCircle2, Clock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { EmptyState } from '../components/EmptyState';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import type { Question, Course, UserRole } from '../lib/types';

interface QAProps {
  questions: Question[];
  courses: Course[];
  userRole: UserRole;
  onViewQuestion: (questionId: string) => void;
}

export function QA({ questions, courses, userRole, onViewQuestion }: QAProps) {
  const { t } = useTranslation();
  const [selectedCourse, setSelectedCourse] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  const filteredQuestions = questions.filter((q) => {
    const matchesCourse = selectedCourse === 'all' || q.courseId === selectedCourse;
    const matchesStatus = selectedStatus === 'all' || q.status === selectedStatus;
    return matchesCourse && matchesStatus;
  });

  const aiQuestions = filteredQuestions.filter((q) => q.type === 'ai');
  const teacherQuestions = filteredQuestions.filter((q) => q.type === 'teacher');

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const QuestionList = ({ questions }: { questions: Question[] }) => {
    if (questions.length === 0) {
      return (
        <EmptyState
          icon={MessageCircleQuestion}
          title={t('qa.noQuestions')}
          description={t('qa.noQuestionsHint')}
        />
      );
    }

    return (
      <div className="space-y-3">
        {questions.map((question) => {
          const course = courses.find((c) => c.id === question.courseId);
          return (
            <Card
              key={question.id}
              className="cursor-pointer hover:shadow-md transition-all"
              onClick={() => onViewQuestion(question.id)}
            >
              <CardHeader className="pb-3">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      {question.isPinned && (
                        <Pin className="h-4 w-4 text-primary" />
                      )}
                      <CardTitle className="text-base break-words">{question.title}</CardTitle>
                    </div>
                    <CardDescription className="line-clamp-2">
                      {question.content}
                    </CardDescription>
                  </div>
                  <Badge
                    variant={
                      question.status === 'resolved'
                        ? 'default'
                        : question.status === 'answered'
                        ? 'secondary'
                        : 'outline'
                    }
                  >
                    {question.status === 'resolved' && (
                      <CheckCircle2 className="mr-1 h-3 w-3" />
                    )}
                    {question.status === 'open' && (
                      <Clock className="mr-1 h-3 w-3" />
                    )}
                    {question.status === 'resolved'
                      ? t('qa.status.resolved')
                      : question.status === 'answered'
                      ? t('qa.status.answered')
                      : t('qa.status.open')}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs text-muted-foreground">
                  <span className="truncate">{course?.title}</span>
                  <span className="whitespace-nowrap">{formatDate(question.createdAt)}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2">{t('qa.title')}</h1>
        <p className="text-muted-foreground">
          {userRole === 'teacher' ? t('qa.manageStudentQuestions') : t('qa.viewYourQuestions')}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <Select value={selectedCourse} onValueChange={setSelectedCourse}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder={t('courses.selectCourse')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('courses.allCourses')}</SelectItem>
            {courses.map((course) => (
              <SelectItem key={course.id} value={course.id}>
                {course.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={selectedStatus} onValueChange={setSelectedStatus}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder={t('qa.questionStatus')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('qa.allStatuses')}</SelectItem>
            <SelectItem value="open">{t('qa.status.open')}</SelectItem>
            <SelectItem value="answered">{t('qa.status.answered')}</SelectItem>
            <SelectItem value="resolved">{t('qa.status.resolved')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Tabs defaultValue="teacher" className="space-y-4">
        <TabsList>
          <TabsTrigger value="teacher">
            {t('qa.teacherTab')} ({teacherQuestions.length})
          </TabsTrigger>
          <TabsTrigger value="ai">
            {t('qa.aiTab')} ({aiQuestions.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="teacher">
          <QuestionList questions={teacherQuestions} />
        </TabsContent>

        <TabsContent value="ai">
          <QuestionList questions={aiQuestions} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
