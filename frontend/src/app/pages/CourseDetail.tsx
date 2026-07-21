// 课程详情页面

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ChevronLeft, ChevronRight, BookmarkPlus, Network, FileText } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { ChapterCard } from '../components/ChapterCard';
import { QAPanel } from '../components/QAPanel';
import { Progress } from '../components/ui/progress';
import { VisualComponent } from '../components/course/VisualComponent';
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
  const [viewingChapter, setViewingChapter] = useState<Chapter | null>(
    currentChapterId ? chapters.find((ch) => ch.id === currentChapterId) || null : null
  );

  const handleSelectChapter = (chapterId: string) => {
    const chapter = chapters.find((ch) => ch.id === chapterId);
    if (chapter) {
      setViewingChapter(chapter);
      onSelectChapter(chapterId);
    }
  };

  const handlePrevChapter = () => {
    if (!viewingChapter) return;
    const currentIndex = chapters.findIndex((ch) => ch.id === viewingChapter.id);
    if (currentIndex > 0) {
      handleSelectChapter(chapters[currentIndex - 1].id);
    }
  };

  const handleNextChapter = () => {
    if (!viewingChapter) return;
    const currentIndex = chapters.findIndex((ch) => ch.id === viewingChapter.id);
    if (currentIndex < chapters.length - 1) {
      handleSelectChapter(chapters[currentIndex + 1].id);
    }
  };

  const handleCompleteChapter = () => {
    if (!viewingChapter) return;
    onCompleteChapter(viewingChapter.id);
    toast.success(t('courses.chapterCompleted'));
  };

  const handleAddNote = () => {
    if (!viewingChapter) return;
    // 提取部分内容作为摘录
    const excerpt = viewingChapter.content.substring(0, 200);
    onAddNote(viewingChapter.id, excerpt);
    toast.success(t('courses.noteAdded'));
  };

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" onClick={onBack} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          <span className="hidden sm:inline">{t('courses.backToCourses')}</span>
          <span className="sm:hidden">{t('courses.back')}</span>
        </Button>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex-1">
            <h1 className="mb-2">{course.title}</h1>
            <p className="text-muted-foreground">{course.description}</p>
          </div>
        </div>
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{t('courses.overallProgress')}</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {!viewingChapter ? (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>{t('courses.chapters')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {chapters.map((chapter) => (
                    <ChapterCard
                      key={chapter.id}
                      chapter={chapter}
                      isCompleted={completedChapters.includes(chapter.id)}
                      isCurrent={currentChapterId === chapter.id}
                      onClick={handleSelectChapter}
                    />
                  ))}
                </CardContent>
              </Card>
            </>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <CardTitle className="flex-1">{viewingChapter.title}</CardTitle>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleAddNote}
                      >
                        <BookmarkPlus className="h-4 w-4 sm:mr-2" />
                        <span className="hidden sm:inline">{t('courses.addNote')}</span>
                      </Button>
                      {!completedChapters.includes(viewingChapter.id) && (
                        <Button
                          variant="default"
                          size="sm"
                          onClick={handleCompleteChapter}
                        >
                          <span className="hidden sm:inline">{t('courses.markComplete')}</span>
                          <span className="sm:hidden">{t('courses.completed')}</span>
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* 快捷操作按钮 */}
                    <div className="flex flex-wrap gap-2">
                      {onNavigateToKnowledgeGraph && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={onNavigateToKnowledgeGraph}
                        >
                          <Network className="h-4 w-4 sm:mr-2" />
                          <span className="hidden sm:inline">{t('courses.viewKnowledgeGraph')}</span>
                          <span className="sm:hidden ml-2">{t('courses.knowledgeGraph')}</span>
                        </Button>
                      )}
                      {onNavigateToExercises && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={onNavigateToExercises}
                        >
                          <FileText className="h-4 w-4 sm:mr-2" />
                          <span className="hidden sm:inline">{t('courses.chapterExercises')}</span>
                          <span className="sm:hidden ml-2">{t('courses.exercisesShort')}</span>
                        </Button>
                      )}
                    </div>

                    {/* 章节内容 */}
                    <div className="prose dark:prose-invert max-w-none">
                      <div
                        dangerouslySetInnerHTML={{
                          __html: viewingChapter.content
                            .replace(/\$\$(.*?)\$\$/gs, '<code class="math-block">$1</code>')
                            .replace(/\$(.*?)\$/g, '<code class="math-inline">$1</code>')
                            .replace(/\n/g, '<br/>'),
                        }}
                      />
                    </div>

                    {/* 可视化组件 */}
                    {viewingChapter.visualizations && viewingChapter.visualizations.length > 0 && (
                      <div className="mt-6 space-y-4 border-t pt-6">
                        <h3 className="text-lg font-semibold text-muted-foreground">
                          {t('courses.visualization')}
                        </h3>
                        {viewingChapter.visualizations.map((viz) => (
                          <VisualComponent key={viz.id} component={viz} />
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <div className="flex items-center justify-between gap-2">
                <Button
                  variant="outline"
                  onClick={handlePrevChapter}
                  disabled={chapters.findIndex((ch) => ch.id === viewingChapter.id) === 0}
                >
                  <ChevronLeft className="h-4 w-4 sm:mr-2" />
                  <span className="hidden sm:inline">{t('courses.prevChapter')}</span>
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setViewingChapter(null)}
                  className="hidden sm:flex"
                >
                  {t('courses.backToChapterList')}
                </Button>
                <Button
                  variant="outline"
                  onClick={handleNextChapter}
                  disabled={
                    chapters.findIndex((ch) => ch.id === viewingChapter.id) ===
                    chapters.length - 1
                  }
                >
                  <span className="hidden sm:inline">{t('courses.nextChapter')}</span>
                  <ChevronRight className="h-4 w-4 sm:ml-2" />
                </Button>
              </div>
            </>
          )}
        </div>

        <div className="lg:col-span-1">
          {viewingChapter && (
            <QAPanel
              chapterId={viewingChapter.id}
              questions={questions}
              onAskAI={onAskAI}
              onAskTeacher={onAskTeacher}
            />
          )}
        </div>
      </div>
    </div>
  );
}
