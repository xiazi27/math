// 章节卡片组件

import { useTranslation } from 'react-i18next';
import { Clock, CheckCircle2, Circle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { cn } from './ui/utils';
import type { Chapter } from '../lib/types';

interface ChapterCardProps {
  chapter: Chapter;
  isCompleted: boolean;
  isCurrent: boolean;
  onClick: (chapterId: string) => void;
}

export function ChapterCard({ chapter, isCompleted, isCurrent, onClick }: ChapterCardProps) {
  const { t } = useTranslation();

  return (
    <Card
      className={cn(
        'cursor-pointer transition-all hover:shadow-md',
        isCurrent && 'ring-2 ring-primary',
        isCompleted && 'bg-accent/50'
      )}
      onClick={() => onClick(chapter.id)}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <CardTitle className="text-lg">{chapter.title}</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            {isCompleted ? (
              <CheckCircle2 className="h-5 w-5 text-green-600" />
            ) : (
              <Circle className="h-5 w-5 text-muted-foreground" />
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span>{chapter.estimatedMinutes} {t('exams.minutes')}</span>
          </div>
          {isCurrent && (
            <Badge variant="default" className="bg-primary">
              {t('chapterCard.currentChapter')}
            </Badge>
          )}
          {isCompleted && (
            <Badge variant="secondary">{t('courses.completed')}</Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
