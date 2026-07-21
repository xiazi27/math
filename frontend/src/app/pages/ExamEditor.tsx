// 组卷编辑器 - 教师创建和编辑试卷

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Plus,
  Save,
  Eye,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Switch } from '../components/ui/switch';
import { Separator } from '../components/ui/separator';
import { ExamQuestionItem } from '../components/exam/ExamQuestionItem';
import { ExerciseSelector } from '../components/exam/ExerciseSelector';
import { ExamStats } from '../components/exam/ExamStats';
import { calculateTotalPoints } from '../lib/exam-utils';
import type { Exam, Exercise, ExamQuestion } from '../lib/types';

interface ExamEditorProps {
  examId?: string; // 如果提供则为编辑模式
  exercises: Exercise[]; // 习题库
  onBack: () => void;
  onSave: (exam: Partial<Exam>, questions: ExamQuestion[]) => void;
}

export function ExamEditor({ examId, exercises, onBack, onSave }: ExamEditorProps) {
  const { t } = useTranslation();
  const isEditMode = !!examId;

  // 试卷基本信息
  const [title, setTitle] = useState(isEditMode ? '线性代数基础 - 第一次测验' : '');
  const [description, setDescription] = useState(
    isEditMode ? '涵盖向量空间、矩阵运算等内容' : ''
  );
  const [courseId, setCourseId] = useState('c1');
  const [duration, setDuration] = useState(90);
  const [passingScore, setPassingScore] = useState(60);
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [allowReview, setAllowReview] = useState(true);
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [hasTimeLimit, setHasTimeLimit] = useState(false);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');

  // 已选择的题目
  const [selectedQuestions, setSelectedQuestions] = useState<
    Array<{ exercise: Exercise; points: number; order: number }>
  >(
    isEditMode
      ? [
          { exercise: exercises[0], points: 15, order: 1 },
          { exercise: exercises[4], points: 20, order: 2 },
          { exercise: exercises[2], points: 25, order: 3 },
        ]
      : []
  );

  // 习题选择对话框
  const [showExerciseDialog, setShowExerciseDialog] = useState(false);

  // 计算总分
  const totalPoints = calculateTotalPoints(selectedQuestions);

  // 添加题目
  const handleAddExercise = (exercise: Exercise) => {
    const newQuestion = {
      exercise,
      points: 10, // 默认10分
      order: selectedQuestions.length + 1,
    };
    setSelectedQuestions([...selectedQuestions, newQuestion]);
  };

  // 删除题目
  const handleRemoveQuestion = (index: number) => {
    const newQuestions = selectedQuestions.filter((_, i) => i !== index);
    // 重新排序
    newQuestions.forEach((q, i) => {
      q.order = i + 1;
    });
    setSelectedQuestions(newQuestions);
  };

  // 更新题目分值
  const handleUpdatePoints = (index: number, points: number) => {
    const newQuestions = [...selectedQuestions];
    newQuestions[index].points = points;
    setSelectedQuestions(newQuestions);
  };

  // 移动题目顺序
  const handleMoveQuestion = (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === selectedQuestions.length - 1)
    ) {
      return;
    }

    const newQuestions = [...selectedQuestions];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    [newQuestions[index], newQuestions[targetIndex]] = [
      newQuestions[targetIndex],
      newQuestions[index],
    ];

    // 重新排序
    newQuestions.forEach((q, i) => {
      q.order = i + 1;
    });
    setSelectedQuestions(newQuestions);
  };

  // 保存试卷
  const handleSave = () => {
    const examData: Partial<Exam> = {
      title,
      description,
      courseId,
      duration,
      passingScore,
      totalPoints,
      status,
      allowReview,
      shuffleQuestions,
      shuffleOptions,
      startTime: hasTimeLimit ? startTime : undefined,
      endTime: hasTimeLimit ? endTime : undefined,
    };

    const examQuestions: ExamQuestion[] = selectedQuestions.map((q, index) => ({
      id: `eq${Date.now()}_${index}`,
      examId: examId || `exam${Date.now()}`,
      exerciseId: q.exercise.id,
      order: q.order,
      points: q.points,
    }));

    onSave(examData, examQuestions);
  };



  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={onBack}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('common.back')}
              </Button>
              <div>
                <h1 className="text-2xl">{isEditMode ? t('exams.editExam') : t('exams.createExam')}</h1>
                <p className="text-sm text-muted-foreground">
                  {isEditMode ? t('exams.editExamDescription') : t('exams.createExamDescription')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline">
                <Eye className="mr-2 h-4 w-4" />
                {t('common.preview')}
              </Button>
              <Button onClick={handleSave} disabled={selectedQuestions.length === 0}>
                <Save className="mr-2 h-4 w-4" />
                {t('common.save')}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <Tabs defaultValue="info" className="space-y-6">
          <TabsList>
            <TabsTrigger value="info">{t('exams.basicInfo')}</TabsTrigger>
            <TabsTrigger value="questions">
              {t('exams.selectQuestions', { count: selectedQuestions.length })}
            </TabsTrigger>
            <TabsTrigger value="settings">{t('exams.advancedSettings')}</TabsTrigger>
          </TabsList>

          {/* 基本信息 */}
          <TabsContent value="info">
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle>{t('exams.examInfo')}</CardTitle>
                    <CardDescription>{t('exams.examInfoDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="title">{t('exams.examTitle')} *</Label>
                      <Input
                        id="title"
                        placeholder={t('exams.examTitlePlaceholder')}
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description">{t('exams.examDescription')}</Label>
                      <Textarea
                        id="description"
                        placeholder={t('exams.examDescriptionPlaceholder')}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="min-h-[100px]"
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="duration">{t('exams.examDuration')} *</Label>
                        <Input
                          id="duration"
                          type="number"
                          value={duration}
                          onChange={(e) => setDuration(parseInt(e.target.value) || 0)}
                          min={1}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="passingScore">{t('exams.passingScoreLabel')} *</Label>
                        <Input
                          id="passingScore"
                          type="number"
                          value={passingScore}
                          onChange={(e) => setPassingScore(parseInt(e.target.value) || 0)}
                          min={0}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>{t('exams.belongsToCourse')}</Label>
                      <Select value={courseId} onValueChange={setCourseId}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="c1">{t('exams.courseLinearAlgebra')}</SelectItem>
                          <SelectItem value="c2">{t('exams.courseCalculusI')}</SelectItem>
                          <SelectItem value="c3">{t('exams.courseProbability')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-4">
                <ExamStats
                  questionCount={selectedQuestions.length}
                  totalPoints={totalPoints}
                  status={status}
                />
              </div>
            </div>
          </TabsContent>

          {/* 选择题目 */}
          <TabsContent value="questions">
            <div className="grid gap-6 lg:grid-cols-3">
              {/* 已选题目列表 */}
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>{t('exams.selectedQuestions', { count: selectedQuestions.length })}</CardTitle>
                      <Button size="sm" onClick={() => setShowExerciseDialog(true)}>
                        <Plus className="mr-2 h-4 w-4" />
                        {t('exams.addQuestion')}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {selectedQuestions.length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground">
                        <Plus className="h-12 w-12 mx-auto mb-2 opacity-50" />
                        <p>{t('exams.noQuestionsYet')}</p>
                        <p className="text-sm">{t('exams.noQuestionsHint')}</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {selectedQuestions.map((q, index) => (
                          <ExamQuestionItem
                            key={index}
                            exercise={q.exercise}
                            order={q.order}
                            points={q.points}
                            isFirst={index === 0}
                            isLast={index === selectedQuestions.length - 1}
                            onMoveUp={() => handleMoveQuestion(index, 'up')}
                            onMoveDown={() => handleMoveQuestion(index, 'down')}
                            onRemove={() => handleRemoveQuestion(index)}
                            onPointsChange={(points) => handleUpdatePoints(index, points)}
                            editable={true}
                          />
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* 侧边栏提示 */}
              <div>
                <Card>
                  <CardHeader>
                    <CardTitle>{t('exams.examTips')}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm text-muted-foreground">
                    <p>{t('exams.tip1')}</p>
                    <p>{t('exams.tip2')}</p>
                    <p>{t('exams.tip3')}</p>
                    <p>{t('exams.tip4')}</p>
                    <p>{t('exams.tip5')}</p>
                    <p>{t('exams.tip6')}</p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* 高级设置 */}
          <TabsContent value="settings">
            <Card>
              <CardHeader>
                <CardTitle>{t('exams.advancedSettings')}</CardTitle>
                <CardDescription>{t('exams.advancedSettingsDescription')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>{t('exams.publishExam')}</Label>
                    <div className="text-sm text-muted-foreground">
                      {t('exams.publishExamHint')}
                    </div>
                  </div>
                  <Switch
                    checked={status === 'published'}
                    onCheckedChange={(checked) => setStatus(checked ? 'published' : 'draft')}
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>{t('exams.allowReviewAnswers')}</Label>
                    <div className="text-sm text-muted-foreground">
                      {t('exams.allowReviewAnswersHint')}
                    </div>
                  </div>
                  <Switch checked={allowReview} onCheckedChange={setAllowReview} />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>{t('exams.shuffleQuestions')}</Label>
                    <div className="text-sm text-muted-foreground">
                      {t('exams.shuffleQuestionsHint')}
                    </div>
                  </div>
                  <Switch checked={shuffleQuestions} onCheckedChange={setShuffleQuestions} />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>{t('exams.shuffleOptions')}</Label>
                    <div className="text-sm text-muted-foreground">
                      {t('exams.shuffleOptionsHint')}
                    </div>
                  </div>
                  <Switch checked={shuffleOptions} onCheckedChange={setShuffleOptions} />
                </div>

                <Separator />

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>{t('exams.restrictTimeLimit')}</Label>
                      <div className="text-sm text-muted-foreground">
                        {t('exams.restrictTimeLimitHint')}
                      </div>
                    </div>
                    <Switch checked={hasTimeLimit} onCheckedChange={setHasTimeLimit} />
                  </div>

                  {hasTimeLimit && (
                    <div className="grid gap-4 sm:grid-cols-2 pl-0 sm:pl-6">
                      <div className="space-y-2">
                        <Label htmlFor="startTime">{t('exams.startTime')}</Label>
                        <Input
                          id="startTime"
                          type="datetime-local"
                          value={startTime}
                          onChange={(e) => setStartTime(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="endTime">{t('exams.endTime')}</Label>
                        <Input
                          id="endTime"
                          type="datetime-local"
                          value={endTime}
                          onChange={(e) => setEndTime(e.target.value)}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* 习题选择对话框 */}
      <ExerciseSelector
        open={showExerciseDialog}
        onOpenChange={setShowExerciseDialog}
        exercises={exercises}
        excludeIds={selectedQuestions.map((q) => q.exercise.id)}
        onSelect={handleAddExercise}
      />
    </div>
  );
}
