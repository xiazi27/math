// 课程卡片组件

import { useState } from 'react';
import { BookOpen, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import type { Course } from '../lib/types';

interface CourseCardProps {
  course: Course;
  progress?: number;
  onView: (courseId: string) => void;
  onContinue?: (courseId: string) => void;
}

export function CourseCard({ course, progress, onView, onContinue }: CourseCardProps) {
  const { t } = useTranslation();
  const [imgError, setImgError] = useState(false);

  return (
    <Card className="group overflow-hidden hover:shadow-lg transition-all duration-300 flex flex-col">
      {/* 封面图 */}
      <div className="relative h-40 bg-gradient-to-br from-primary/10 via-primary/5 to-accent/10 overflow-hidden">
        {course.thumbnail && !imgError ? (
          <img
            src={course.thumbnail}
            alt={course.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BookOpen className="h-12 w-12 text-muted-foreground/30" />
          </div>
        )}
        {/* 进度指示器（封面图上方） */}
        {progress !== undefined && progress > 0 && progress < 100 && (
          <div className="absolute bottom-0 inset-x-0 h-1 bg-black/10">
            <div
              className="h-full bg-primary transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
        {progress === 100 && (
          <Badge className="absolute top-2 right-2 bg-green-600 hover:bg-green-600 text-white border-0 text-[10px]">
            已完成
          </Badge>
        )}
      </div>

      {/* 内容区 */}
      <CardContent className="flex-1 flex flex-col p-4 pt-3">
        {/* 标题 */}
        <h3 className="font-semibold text-base leading-snug line-clamp-1 mb-1">
          {course.title}
        </h3>

        {/* 描述 */}
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 mb-3 min-h-[2.5em]">
          {course.description || '暂无描述'}
        </p>

        {/* 元信息 */}
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground/70 mb-3">
          <div className="flex items-center gap-1">
            <BookOpen className="h-3 w-3" />
            <span>{course.totalChapters} 章节</span>
          </div>
          <div className="w-0.5 h-3 bg-border" />
          <div className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            <span>{course.totalChapters * 45} 分钟</span>
          </div>
        </div>

        {/* 进度条 */}
        {progress !== undefined && progress > 0 && (
          <div className="mb-3 space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-muted-foreground">{t("dashboard.progress")}</span>
              <span className="font-medium tabular-nums">{progress}%</span>
            </div>
            <Progress value={progress} className="h-1" />
          </div>
        )}

        {/* 按钮 */}
        <div className="mt-auto flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 h-8 text-xs"
            onClick={() => onView(course.id)}
          >
            查看详情
          </Button>
          <Button
            variant="default"
            size="sm"
            className="flex-1 h-8 text-xs"
            onClick={() => progress && progress > 0 ? onContinue?.(course.id) : onView(course.id)}
          >
            {progress && progress > 0 ? '继续学习' : '开始学习'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
