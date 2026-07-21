// 课程卡片组件

import { useTranslation } from 'react-i18next';
import { BookOpen, Users, Clock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import type { Course } from '../lib/types';

interface CourseCardProps {
  course: Course;
  progress?: number;
  onView: (courseId: string) => void;
  onContinue?: (courseId: string) => void;
}

export function CourseCard({ course, progress, onView, onContinue }: CourseCardProps) {
  const { t } = useTranslation();

  return (
    <Card className="hover:shadow-lg transition-shadow flex flex-col">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="line-clamp-1">{course.title}</CardTitle>
            <CardDescription className="mt-1 line-clamp-2">
              {course.description}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-end">
        <div className="space-y-4">
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              <span>{course.enrolledStudents} {t('courseCard.people')}</span>
            </div>
            <div className="flex items-center gap-1">
              <BookOpen className="h-4 w-4" />
              <span>{course.totalChapters} {t('courseCard.chapters')}</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              <span>{course.instructor}</span>
            </div>
          </div>

          {progress !== undefined && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{t('dashboard.progress')}</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          )}

          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => onView(course.id)}
            >
              {t('courseCard.viewDetail')}
            </Button>
            {progress !== undefined && progress > 0 && onContinue && (
              <Button
                variant="default"
                className="flex-1"
                onClick={() => onContinue(course.id)}
              >
                {t('dashboard.continueLearning')}
              </Button>
            )}
            {progress === 0 && (
              <Button
                variant="default"
                className="flex-1"
                onClick={() => onView(course.id)}
              >
                {t('courses.startLearning')}
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
