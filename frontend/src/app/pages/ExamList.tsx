// 试卷列表页面 - 教师和学生查看试卷

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FileText,
  Plus,
  Download,
  FileDown,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { EmptyState } from '../components/EmptyState';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '../components/ui/dialog';
import { Checkbox } from '../components/ui/checkbox';
import { ExamCard } from '../components/exam/ExamCard';
import type { Exam, ExamAttempt, UserRole } from '../lib/types';

interface ExamListProps {
  exams: Exam[];
  attempts: ExamAttempt[];
  userRole: UserRole;
  userId?: string;
  onCreateExam?: () => void;
  onEditExam?: (examId: string) => void;
  onViewExam: (examId: string) => void;
  onGradeExam?: (examId: string) => void;
  onDeleteExam?: (examId: string) => void;
  courseId?: string; // 可选，用于筛选特定课程的试卷
}

export function ExamList({
  exams,
  attempts,
  userRole,
  userId = 'u1',
  onCreateExam,
  onEditExam,
  onViewExam,
  onGradeExam,
  onDeleteExam,
  courseId,
}: ExamListProps) {
  const { t } = useTranslation();
  const [selectedExams, setSelectedExams] = useState<string[]>([]);
  const [showExportDialog, setShowExportDialog] = useState(false);

  // 过滤试卷
  let filteredExams = exams;
  if (courseId) {
    filteredExams = filteredExams.filter((exam) => exam.courseId === courseId);
  }

  // 根据角色过滤
  const publishedExams = filteredExams.filter((exam) => exam.status === 'published');
  const draftExams = filteredExams.filter((exam) => exam.status === 'draft');
  const archivedExams = filteredExams.filter((exam) => exam.status === 'archived');

  // 学生只看到已发布的试卷
  const visibleExams = userRole === 'student' ? publishedExams : filteredExams;



  const handleSelectExam = (examId: string) => {
    setSelectedExams((prev) =>
      prev.includes(examId) ? prev.filter((id) => id !== examId) : [...prev, examId]
    );
  };

  const handleSelectAll = () => {
    if (selectedExams.length === visibleExams.length) {
      setSelectedExams([]);
    } else {
      setSelectedExams(visibleExams.map((e) => e.id));
    }
  };

  const handleExportSelected = (format: 'data' | 'pdf') => {
    console.log(`导出 ${selectedExams.length} 份试卷为 ${format}`);
    // 实际应用中这里会触发下载
    setShowExportDialog(false);
    setSelectedExams([]);
  };



  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl mb-2">
            {userRole === 'student' ? t('exams.title') : t('exams.management')}
          </h1>
          <p className="text-muted-foreground">
            {userRole === 'student'
              ? t('exams.studentViewDesc')
              : t('exams.managementDesc')}
          </p>
        </div>
        <div className="flex gap-2 self-start">
          {userRole !== 'student' && selectedExams.length > 0 && (
            <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Download className="mr-2 h-4 w-4" />
                  {t('exams.export')} ({selectedExams.length})
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t('exams.batchExportTitle')}</DialogTitle>
                  <DialogDescription>
                    {t('exams.batchExportDesc', { count: selectedExams.length })}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-3 py-4">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => handleExportSelected('data')}
                  >
                    <FileDown className="mr-2 h-4 w-4" />
                    {t('exams.exportExcel')}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => handleExportSelected('pdf')}
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    {t('exams.exportPDFBtn')}
                  </Button>
                </div>
                <DialogFooter>
                  <Button variant="ghost" onClick={() => setShowExportDialog(false)}>
                    {t('common.cancel')}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
          {userRole !== 'student' && (
            <Button onClick={onCreateExam}>
              <Plus className="mr-2 h-4 w-4" />
              {t('exams.createExam')}
            </Button>
          )}
        </div>
      </div>

      {/* 教师视图：使用Tab分类 */}
      {userRole !== 'student' ? (
        <Tabs defaultValue="all">
          <div className="flex items-center justify-between mb-4">
            <TabsList>
              <TabsTrigger value="all">{t('exams.all')} ({filteredExams.length})</TabsTrigger>
              <TabsTrigger value="published">{t('exams.published')} ({publishedExams.length})</TabsTrigger>
              <TabsTrigger value="draft">{t('exams.draftTab')} ({draftExams.length})</TabsTrigger>
              <TabsTrigger value="archived">{t('exams.archived')} ({archivedExams.length})</TabsTrigger>
            </TabsList>
            {visibleExams.length > 0 && (
              <div
                className="flex items-center gap-2 px-4 py-2 cursor-pointer hover:bg-accent rounded-md transition-colors"
                onClick={handleSelectAll}
              >
                <Checkbox checked={selectedExams.length === visibleExams.length} />
                <span className="text-sm">{t('exams.selectAll')}</span>
              </div>
            )}
          </div>

          <TabsContent value="all">
            {filteredExams.length === 0 ? (
              <EmptyState icon={FileText} title={t('exams.noExams')} description={t('exams.noExamsDesc')} />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredExams.map((exam) => (
                  <ExamCard
                    key={exam.id}
                    exam={exam}
                    attempts={attempts}
                    userRole={userRole}
                    userId={userId}
                    isSelected={selectedExams.includes(exam.id)}
                    onSelect={handleSelectExam}
                    onEdit={onEditExam}
                    onGrade={onGradeExam}
                    onDelete={onDeleteExam}
                    onView={onViewExam}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="published">
            {publishedExams.length === 0 ? (
              <EmptyState icon={FileText} title={t('exams.noPublishedExam')} description={t('exams.noPublishedExamDesc')} />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {publishedExams.map((exam) => (
                  <ExamCard
                    key={exam.id}
                    exam={exam}
                    attempts={attempts}
                    userRole={userRole}
                    userId={userId}
                    isSelected={selectedExams.includes(exam.id)}
                    onSelect={handleSelectExam}
                    onEdit={onEditExam}
                    onGrade={onGradeExam}
                    onDelete={onDeleteExam}
                    onView={onViewExam}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="draft">
            {draftExams.length === 0 ? (
              <EmptyState icon={FileText} title={t('exams.noDraft')} description={t('exams.noDraftDesc')} />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {draftExams.map((exam) => (
                  <ExamCard
                    key={exam.id}
                    exam={exam}
                    attempts={attempts}
                    userRole={userRole}
                    userId={userId}
                    isSelected={selectedExams.includes(exam.id)}
                    onSelect={handleSelectExam}
                    onEdit={onEditExam}
                    onGrade={onGradeExam}
                    onDelete={onDeleteExam}
                    onView={onViewExam}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="archived">
            {archivedExams.length === 0 ? (
              <EmptyState
                icon={FileText}
                title={t('exams.noArchivedExam')}
                description={t('exams.noArchivedDesc')}
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {archivedExams.map((exam) => (
                  <ExamCard
                    key={exam.id}
                    exam={exam}
                    attempts={attempts}
                    userRole={userRole}
                    userId={userId}
                    isSelected={selectedExams.includes(exam.id)}
                    onSelect={handleSelectExam}
                    onEdit={onEditExam}
                    onGrade={onGradeExam}
                    onDelete={onDeleteExam}
                    onView={onViewExam}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      ) : (
        /* 学生视图：简单列表 */
        <div>
          {publishedExams.length === 0 ? (
            <EmptyState
              icon={FileText}
              title={t('exams.noAvailableExam')}
              description={t('exams.noAvailableDesc')}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {publishedExams.map((exam) => (
                <ExamCard
                  key={exam.id}
                  exam={exam}
                  attempts={attempts}
                  userRole={userRole}
                  userId={userId}
                  onView={onViewExam}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
