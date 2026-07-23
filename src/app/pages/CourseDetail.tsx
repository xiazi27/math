// 课程详情页面

import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import 'katex/dist/katex.min.css';
import {
  ArrowLeft, ChevronLeft, ChevronRight, BookmarkPlus,
  Network, FileText, BookOpen, CheckCircle2, Circle,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import { Separator } from '../components/ui/separator';
import { cn } from '../components/ui/utils';
import { toast } from 'sonner';
import type { Course, Chapter, Question } from '../lib/types';

interface CourseDetailProps {
  course: Course;
  chapters: Chapter[];
  completedChapters: string[];
  currentChapterId?: string;
  progress: number;
  questions: Question[];
  onBack: () => void;
  onSelectChapter: (chapterId: string) => void;
  onCompleteChapter: (chapterId: string) => void;
  onAddNote: (chapterId: string, excerpt: string) => void;
  onAskAI: (question: string, options: { useNotes: boolean; useDocs: boolean }) => Promise<void>;
  onAskTeacher: (question: string) => void;
  onNavigateToKnowledgeGraph?: () => void;
  onNavigateToExercises?: () => void;
}

export function CourseDetail({
  course,
  chapters,
  completedChapters,
  currentChapterId,
  progress,
  questions,
  onBack,
  onSelectChapter,
  onCompleteChapter,
  onAddNote,
  onAskAI,
  onAskTeacher,
  onNavigateToKnowledgeGraph,
  onNavigateToExercises,
}: CourseDetailProps) {
  const { t } = useTranslation();
  const currentIdx = chapters.findIndex((ch) => ch.id === currentChapterId);
  const viewingChapter = currentIdx >= 0 ? chapters[currentIdx] : null;

  const handleSelectChapter = (chapterId: string) => {
    onSelectChapter(chapterId);
  };

  const handlePrevChapter = () => {
    if (currentIdx > 0) handleSelectChapter(chapters[currentIdx - 1].id);
  };

  const handleNextChapter = () => {
    if (currentIdx < chapters.length - 1) handleSelectChapter(chapters[currentIdx + 1].id);
  };

  const handleCompleteChapter = () => {
    if (!viewingChapter) return;
    onCompleteChapter(viewingChapter.id);
    toast.success(t('courses.chapterCompleted'));
  };

  const handleAddNote = () => {
    if (!viewingChapter) return;
    onAddNote(viewingChapter.id, viewingChapter.content.substring(0, 200));
    toast.success(t('courses.noteAdded'));
  };

  // 渲染 Markdown 内容（含 LaTeX 数学公式）
  const renderContent = (content: string) => {
    if (!content || !content.trim()) {
      return (
        <div className="text-center py-12 text-muted-foreground">
          <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">此章节暂无内容，请前往编辑课程添加内容</p>
        </div>
      );
    }

    // 预处理：Quarto 代码块语法（```{python} → ```python）
    const processed = content.replace(/```\{(\w+)\}/g, '```$1');

    return (
      <div className="prose dark:prose-invert max-w-none text-sm leading-relaxed
        prose-headings:text-foreground prose-p:text-foreground/85
        prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-sm
        prose-pre:bg-muted prose-pre:border
        prose-img:rounded-lg prose-img:shadow-md
        prose-a:text-primary prose-a:underline
        prose-table:border prose-th:bg-muted prose-th:px-3 prose-th:py-2 prose-td:px-3 prose-td:py-2
        prose-blockquote:border-l-primary prose-blockquote:bg-muted/50 prose-blockquote:py-1 prose-blockquote:px-4
      ">
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[rehypeKatex]}
          components={{
            // 代码块不转义 LaTeX
            code({ className, children, ...props }: any) {
              const isInline = !className;
              if (isInline) {
                return (
                  <code className="bg-muted px-1 py-0.5 rounded text-sm" {...props}>
                    {children}
                  </code>
                );
              }
              return (
                <code className={className} {...props}>
                  {children}
                </code>
              );
            },
          }}
        >
          {processed}
        </ReactMarkdown>
      </div>
    );
  };

  const lastChapterTitle = useMemo(() => {
    if (chapters.length === 0) return null;
    return chapters[chapters.length - 1].title;
  }, [chapters]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* 顶部导航 + 课程标题 */}
      <div>
        <Button variant="ghost" size="sm" onClick={onBack} className="mb-3 -ml-2">
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          {t("courses.backToCourses")}
        </Button>

        <Card className="overflow-hidden">
          <div className="bg-gradient-to-r from-primary/5 to-transparent p-6">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div className="flex-1">
                <h1 className="text-2xl font-bold tracking-tight">{course.title}</h1>
                {course.description && (
                  <p className="mt-1.5 text-muted-foreground text-sm leading-relaxed">
                    {course.description}
                  </p>
                )}
              </div>
            </div>

            {/* 统计行 */}
            <div className="flex flex-wrap items-center gap-4 mt-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5" />
                <span>{chapters.length} 个章节</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
                <span>{completedChapters.length} 个已完成</span>
              </div>
              {viewingChapter && (
                <>
                  <div className="w-1 h-1 rounded-full bg-border" />
                  <span>当前：{viewingChapter.title}</span>
                </>
              )}
            </div>

            {/* 进度条 */}
            <div className="mt-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{t("courses.overallProgress")}</span>
                <span className="font-medium tabular-nums">{progress}%</span>
              </div>
              <Progress value={progress} className="h-1.5" />
            </div>
          </div>
        </Card>
      </div>

      {/* 主体：章节列表 + 内容阅读器 */}
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* 左侧：章节列表 */}
        <Card className="h-fit lg:sticky lg:top-20">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{t("courses.chapters")}</CardTitle>
            <CardDescription className="text-xs">共 {chapters.length} 章</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1 max-h-[calc(100vh-16rem)] overflow-y-auto">
            {chapters.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">暂无章节</p>
            ) : (
              chapters.map((chapter) => {
                const isCompleted = completedChapters.includes(chapter.id);
                const isCurrent = currentChapterId === chapter.id;
                return (
                  <div
                    key={chapter.id}
                    onClick={() => handleSelectChapter(chapter.id)}
                    className={cn(
                      'group flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-colors',
                      isCurrent
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'hover:bg-muted',
                      isCompleted && !isCurrent && 'text-muted-foreground'
                    )}
                  >
                    <div className="flex-shrink-0">
                      {isCompleted ? (
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                      ) : (
                        <Circle className={cn('h-4 w-4', isCurrent ? 'text-primary' : 'text-muted-foreground/40')} />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm truncate">{chapter.title}</p>
                    </div>
                    {isCurrent && (
                      <Badge variant="outline" className="text-[10px] h-4 px-1.5">当前</Badge>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* 右侧：内容区 */}
        <div className="min-w-0">
          {!viewingChapter ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <BookOpen className="h-16 w-16 text-muted-foreground/20 mb-4" />
                <h3 className="text-lg font-medium text-muted-foreground mb-1">
                  选择章节开始学习
                </h3>
                <p className="text-sm text-muted-foreground/60 max-w-sm">
                  从左侧章节列表中选择一个章节，开始您的学习之旅
                </p>
                {onNavigateToKnowledgeGraph && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={onNavigateToKnowledgeGraph}
                  >
                    <Network className="mr-2 h-4 w-4" />
                    查看知识图谱
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {/* 章节内容卡片 */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <CardTitle className="text-lg">{viewingChapter.title}</CardTitle>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <Button variant="outline" size="sm" onClick={handleAddNote}>
                        <BookmarkPlus className="h-3.5 w-3.5 sm:mr-1.5" />
                        <span className="hidden sm:inline text-xs">{t("courses.addNote")}</span>
                      </Button>
                      {!completedChapters.includes(viewingChapter.id) && (
                        <Button variant="default" size="sm" onClick={handleCompleteChapter}>
                          完成
                        </Button>
                      )}
                      {completedChapters.includes(viewingChapter.id) && (
                        <Badge variant="outline" className="text-green-600 border-green-600">
                          <CheckCircle2 className="h-3 w-3 mr-1" />已完成
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {renderContent(viewingChapter.content)}
                </CardContent>
              </Card>

              {/* 章节导航 */}
              <div className="flex items-center justify-between">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePrevChapter}
                  disabled={currentIdx <= 0}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  上一章
                </Button>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {currentIdx + 1} / {chapters.length}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNextChapter}
                  disabled={currentIdx >= chapters.length - 1}
                >
                  下一章
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>

              {/* 底部操作 */}
              <Separator />
              <div className="flex flex-wrap gap-2">
                {onNavigateToKnowledgeGraph && (
                  <Button variant="ghost" size="sm" onClick={onNavigateToKnowledgeGraph}>
                    <Network className="h-4 w-4 mr-1.5" />
                    知识图谱
                  </Button>
                )}
                {onNavigateToExercises && (
                  <Button variant="ghost" size="sm" onClick={onNavigateToExercises}>
                    <FileText className="h-4 w-4 mr-1.5" />
                    章节习题
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
