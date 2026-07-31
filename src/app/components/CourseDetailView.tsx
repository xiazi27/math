/**
 * 课程详情页面包装器 — 从 API 加载章节数据，支持笔记/AI问答/章节进度
 */
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { CourseDetail } from '../pages/CourseDetail';
import { EmptyState } from './EmptyState';
import { BookOpen } from 'lucide-react';
import {
  getChaptersByCourse, getUserProgress, getQuestions,
  updateProgress, addNote, addQuestion,
} from '../lib/storage';
import { mockRAGSearch, mockAIAnswer } from '../lib/rag-mock';
import api from '../services/api';
import type { User, Course as CourseType, Chapter } from '../lib/types';

interface CourseDetailViewProps {
  courseId: string;
  currentUser: User;
  apiCourses: CourseType[];
  loadCourseDetail: (id: string) => Promise<void>;
  courseDetail: any;
  courseDetailLoading: boolean;
  initialChapterId?: string;
  navigate: (route: string) => void;
  t: any;
}

export function CourseDetailView({
  courseId,
  currentUser,
  apiCourses,
  loadCourseDetail,
  courseDetail,
  courseDetailLoading,
  initialChapterId,
  navigate,
  t,
}: CourseDetailViewProps) {
  const [loaded, setLoaded] = useState(false);
  const [currentChapterId, setCurrentChapterId] = useState<string | undefined>(undefined);
  const [classId, setClassId] = useState<string | undefined>(undefined);

  // 路由切换时加载详情
  useEffect(() => {
    setLoaded(false);
    loadCourseDetail(courseId).then(() => {
      setLoaded(true);
      if (initialChapterId) setCurrentChapterId(initialChapterId);
    });
  }, [courseId, initialChapterId]);

  // 加载学生班级 ID
  useEffect(() => {
    api.get('/classes/mine', { params: { course_id: courseId } }).then(res => {
      if (res.data?.data?.id) {
        setClassId(res.data.data.id);
      }
    }).catch(() => {});
  }, [courseId]);

  const course = apiCourses.find((c) => c.id === courseId);

  if (!course && apiCourses.length > 0) {
    toast.error(t('courses.courseNotFound'));
    navigate('/courses');
    return null;
  }

  if (!loaded || courseDetailLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">{t('common.loading')}</div>
      </div>
    );
  }

  // 从 API 数据构建章节列表
  const apiChapters: Chapter[] = (courseDetail?.chapters || []).map((ch: any) => ({
    id: ch.id,
    courseId: ch.course_id || courseId,
    title: ch.title,
    order: ch.sort_order || 0,
    content: ch.sections?.length > 0
      ? ch.sections.map((s: any) => {
          // s.content 可能是 JSON {text:"..."} 也可能是纯字符串
          const text = typeof s.content === 'object' ? s.content?.text || '' : (s.content || '');
          return `## ${s.title || ''}\n\n${text}`;
        }).join('\n\n')
      : '',
    estimatedMinutes: 30,
  }));

  // Fallback
  const chapters = apiChapters.length > 0 ? apiChapters : getChaptersByCourse(courseId);
  const progress = getUserProgress(currentUser.id, courseId);
  const questions = getQuestions().filter((q) => q.courseId === courseId);

  // Find first section ID for the current chapter (used by QuestionDrawer)
  const currentChapterSections = currentChapterId
    ? (courseDetail?.chapters || []).find((ch: any) => ch.id === currentChapterId)?.sections
    : null;
  const firstSectionId = currentChapterSections?.length > 0 ? currentChapterSections[0].id : undefined;

  return (
    <CourseDetail
      course={course || {
        id: courseId,
        title: courseDetail?.title || t('common.loading'),
        description: courseDetail?.description || '',
        instructor: '',
        enrolledStudents: 0,
        totalChapters: apiChapters.length,
        createdAt: new Date().toISOString(),
      }}
      chapters={chapters}
      completedChapters={progress?.completedChapters || []}
      currentChapterId={currentChapterId}
      progress={progress?.progressPercentage || 0}
      questions={questions}
      sectionId={firstSectionId}
      classId={classId}
      onBack={() => navigate('/courses')}
      onSelectChapter={(chapterId) => {
        setCurrentChapterId(chapterId);
        updateProgress(currentUser.id, courseId, {
          lastAccessedChapter: chapterId,
        });
      }}
      onCompleteChapter={(chapterId) => {
        const currentProgress = progress || {
          userId: currentUser.id,
          courseId,
          completedChapters: [],
          progressPercentage: 0,
        };

        const newCompletedChapters = currentProgress.completedChapters.includes(chapterId)
          ? currentProgress.completedChapters
          : [...currentProgress.completedChapters, chapterId];

        const newPercentage = Math.round((newCompletedChapters.length / chapters.length) * 100);

        updateProgress(currentUser.id, courseId, {
          completedChapters: newCompletedChapters,
          progressPercentage: newPercentage,
        });
      }}
      onAddNote={(chapterId, excerpt) => {
        const note = {
          id: `n${Date.now()}`,
          userId: currentUser.id,
          courseId,
          chapterId,
          content: '添加您的笔记内容...',
          tags: ['笔记'],
          excerpt,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        addNote(note);
      }}
      onAskAI={async (question, options) => {
        const sources = await mockRAGSearch(question, {
          ...options,
          userId: currentUser.id,
        });
        await mockAIAnswer(question, sources);

        const firstChapterId = chapters[0]?.id;
        if (!firstChapterId) return;
        const newQuestion = {
          id: `q${Date.now()}`,
          userId: currentUser.id,
          courseId,
          chapterId: progress?.lastAccessedChapter || firstChapterId,
          title: question.substring(0, 50),
          content: question,
          type: 'ai' as const,
          status: 'answered' as const,
          isPinned: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        addQuestion(newQuestion);
      }}
      onAskTeacher={(question) => {
        const firstChapterId = chapters[0]?.id;
        if (!firstChapterId) return;
        const newQuestion = {
          id: `q${Date.now()}`,
          userId: currentUser.id,
          courseId,
          chapterId: progress?.lastAccessedChapter || firstChapterId,
          title: question.substring(0, 50),
          content: question,
          type: 'teacher' as const,
          status: 'open' as const,
          isPinned: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        addQuestion(newQuestion);
        toast.success(t('qa.questionSubmitted'));
      }}
      onNavigateToKnowledgeGraph={() => navigate(`/courses/${courseId}/knowledge-graph`)}
      onNavigateToExercises={() => navigate(`/courses/${courseId}/exercises`)}
    />
  );
}
