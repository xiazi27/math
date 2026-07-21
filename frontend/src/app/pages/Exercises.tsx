// 习题系统页面

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Target, Clock, CheckCircle, XCircle, Book, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Progress } from '../components/ui/progress';
import { toast } from 'sonner';
import type { Exercise, ExerciseAttempt } from '../lib/types';

interface ExercisesProps {
  exercises: Exercise[];
  attempts: ExerciseAttempt[];
  courseId?: string;
  chapterId?: string;
  onSubmitAnswer: (exerciseId: string, answer: string | string[]) => void;
}

export function Exercises({
  exercises,
  attempts,
  courseId,
  chapterId,
  onSubmitAnswer,
}: ExercisesProps) {
  const { t } = useTranslation();
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [currentAnswer, setCurrentAnswer] = useState<string>('');
  const [showExplanation, setShowExplanation] = useState(false);
  const [filter, setFilter] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');

  // 过滤习题
  let filteredExercises = exercises;
  if (courseId) {
    filteredExercises = filteredExercises.filter((ex) => ex.courseId === courseId);
  }
  if (chapterId) {
    filteredExercises = filteredExercises.filter((ex) => ex.chapterId === chapterId);
  }
  if (filter !== 'all') {
    filteredExercises = filteredExercises.filter((ex) => ex.difficulty === filter);
  }

  // 获取习题的尝试记录
  const getExerciseAttempt = (exerciseId: string) => {
    return attempts.find((att) => att.exerciseId === exerciseId);
  };

  // 计算统计数据
  const stats = {
    total: filteredExercises.length,
    completed: filteredExercises.filter((ex) => getExerciseAttempt(ex.id)).length,
    correct: filteredExercises.filter((ex) => getExerciseAttempt(ex.id)?.isCorrect).length,
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy':
        return 'bg-green-500';
      case 'medium':
        return 'bg-amber-500';
      case 'hard':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getDifficultyLabel = (difficulty: string) => {
    switch (difficulty) {
      case 'easy':
        return t('exercises.easy');
      case 'medium':
        return t('exercises.medium');
      case 'hard':
        return t('exercises.hard');
      default:
        return difficulty;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'choice':
        return t('exercises.type.choice');
      case 'fill':
        return t('exercises.type.fill');
      case 'proof':
        return t('exercises.type.proof');
      case 'code':
        return t('exercises.type.code');
      default:
        return type;
    }
  };

  const handleSubmit = () => {
    if (!selectedExercise || !currentAnswer.trim()) {
      toast.error(t('exercises.pleaseAnswer'));
      return;
    }

    onSubmitAnswer(selectedExercise.id, currentAnswer);
    setShowExplanation(true);

    // 判断答案是否正确
    const isCorrect = currentAnswer.trim() === selectedExercise.correctAnswer;
    if (isCorrect) {
      toast.success(t('exercises.correctToast'));
    } else {
      toast.error(t('exercises.wrongAnswer'));
    }
  };

  const handleNextExercise = () => {
    setShowExplanation(false);
    setCurrentAnswer('');

    // 自动选择下一题
    if (selectedExercise) {
      const currentIndex = filteredExercises.findIndex((ex) => ex.id === selectedExercise.id);
      if (currentIndex < filteredExercises.length - 1) {
        setSelectedExercise(filteredExercises[currentIndex + 1]);
      } else {
        setSelectedExercise(null);
        toast.success(t('exercises.allCompleted'));
      }
    }
  };

  if (selectedExercise) {
    const attempt = getExerciseAttempt(selectedExercise.id);

    return (
      <div className="space-y-6">
        <div>
          <Button variant="ghost" onClick={() => {
            setSelectedExercise(null);
            setCurrentAnswer('');
            setShowExplanation(false);
          }}>
            {t('exercises.backToList')}
          </Button>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3">
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <Badge variant="secondary">{getTypeLabel(selectedExercise.type)}</Badge>
                  <Badge className={getDifficultyColor(selectedExercise.difficulty)}>
                    {getDifficultyLabel(selectedExercise.difficulty)}
                  </Badge>
                  <Badge variant="outline">{t('exercises.points', { points: selectedExercise.points })}</Badge>
                </div>
                <CardTitle className="break-words">{selectedExercise.title}</CardTitle>
                <CardDescription>{selectedExercise.description}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* 题目内容 */}
            <div className="p-4 rounded-lg bg-muted">
              <div
                className="prose dark:prose-invert max-w-none"
                dangerouslySetInnerHTML={{
                  __html: selectedExercise.content
                    .replace(/\$\$(.*?)\$\$/gs, '<code class="math-block">$1</code>')
                    .replace(/\$(.*?)\$/g, '<code class="math-inline">$1</code>')
                    .replace(/\n/g, '<br/>'),
                }}
              />
            </div>

            {/* 答题区 */}
            {!showExplanation && (
              <div className="space-y-4">
                {selectedExercise.type === 'choice' && selectedExercise.options && (
                  <RadioGroup value={currentAnswer} onValueChange={setCurrentAnswer}>
                    <div className="space-y-3">
                      {selectedExercise.options.map((option, index) => (
                        <div key={index} className="flex items-center space-x-2">
                          <RadioGroupItem value={option} id={`option-${index}`} />
                          <Label htmlFor={`option-${index}`} className="flex-1 cursor-pointer">
                            {option}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </RadioGroup>
                )}

                {(selectedExercise.type === 'fill' ||
                  selectedExercise.type === 'proof' ||
                  selectedExercise.type === 'code') && (
                  <Textarea
                    value={currentAnswer}
                    onChange={(e) => setCurrentAnswer(e.target.value)}
                    placeholder={t('exercises.inputPlaceholder')}
                    rows={selectedExercise.type === 'proof' || selectedExercise.type === 'code' ? 10 : 3}
                    className={selectedExercise.type === 'code' ? 'font-mono' : ''}
                  />
                )}

                <Button onClick={handleSubmit} className="w-full">
                  {t('exercises.submit')}
                </Button>
              </div>
            )}

            {/* 答案解析 */}
            {showExplanation && (
              <div className="space-y-4">
                <Alert>
                  <AlertDescription>
                    <div className="space-y-3">
                      <div>
                        <h4 className="mb-2">{t('exercises.yourAnswer')}</h4>
                        <p className="text-sm bg-muted p-3 rounded">{currentAnswer}</p>
                      </div>
                      <div>
                        <h4 className="mb-2">{t('exercises.correctAnswer')}</h4>
                        <p className="text-sm bg-muted p-3 rounded">
                          {selectedExercise.correctAnswer}
                        </p>
                      </div>
                      <div>
                        <h4 className="mb-2">{t('exercises.explanation')}</h4>
                        <p className="text-sm">{selectedExercise.explanation}</p>
                      </div>
                    </div>
                  </AlertDescription>
                </Alert>

                <Button onClick={handleNextExercise} className="w-full">
                  {t('exercises.nextQuestion')} <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            )}

            {/* 已完成提示 */}
            {attempt && !showExplanation && (
              <Alert>
                <AlertDescription className="flex items-center gap-2">
                  {attempt.isCorrect ? (
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-600" />
                  )}
                  <span>
                    {t('exercises.previouslyAttempted', {
                      status: attempt.isCorrect
                        ? t('exercises.correctlyCompleted')
                        : t('exercises.attemptedBefore')
                    })}
                    {attempt.isCorrect && t('exercises.earnedScore', { score: attempt.score })}
                  </span>
                </AlertDescription>
              </Alert>
            )}

            {/* 标签 */}
            <div className="flex flex-wrap gap-2">
              {selectedExercise.tags.map((tag) => (
                <Badge key={tag} variant="outline">
                  {tag}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2">{t('exercises.title')}</h1>
        <p className="text-muted-foreground">{t('exercises.description')}</p>
      </div>

      {/* 统计卡片 */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-primary/10">
                <Book className="h-6 w-6 text-primary" />
              </div>
              <div>
                <div className="text-2xl">{stats.total}</div>
                <div className="text-sm text-muted-foreground">{t('exercises.totalCount')}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-blue-500/10">
                <Target className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <div className="text-2xl">{stats.completed}</div>
                <div className="text-sm text-muted-foreground">{t('exercises.completedCount')}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-green-500/10">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <div className="text-2xl">{stats.correct}</div>
                <div className="text-sm text-muted-foreground">{t('exercises.correctCount')}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 进度条 */}
      {stats.total > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>{t('exercises.progress')}</span>
                <span>{Math.round((stats.completed / stats.total) * 100)}%</span>
              </div>
              <Progress value={(stats.completed / stats.total) * 100} />
            </div>
          </CardContent>
        </Card>
      )}

      {/* 难度筛选 */}
      <Tabs value={filter} onValueChange={(v) => setFilter(v as any)}>
        <TabsList>
          <TabsTrigger value="all">{t('exercises.all')}</TabsTrigger>
          <TabsTrigger value="easy">{t('exercises.easy')}</TabsTrigger>
          <TabsTrigger value="medium">{t('exercises.medium')}</TabsTrigger>
          <TabsTrigger value="hard">{t('exercises.hard')}</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* 习题列表 */}
      <div className="space-y-3">
        {filteredExercises.map((exercise) => {
          const attempt = getExerciseAttempt(exercise.id);
          return (
            <Card
              key={exercise.id}
              className="cursor-pointer hover:shadow-md transition-all"
              onClick={() => setSelectedExercise(exercise)}
            >
              <CardContent className="pt-6">
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  <div className="flex-1 space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">{getTypeLabel(exercise.type)}</Badge>
                      <Badge className={getDifficultyColor(exercise.difficulty)}>
                        {getDifficultyLabel(exercise.difficulty)}
                      </Badge>
                      <Badge variant="outline">{t('exercises.points', { points: exercise.points })}</Badge>
                      {attempt && (
                        <Badge variant={attempt.isCorrect ? 'default' : 'destructive'}>
                          {attempt.isCorrect ? t('exercises.completedBadge') : t('exercises.retryBadge')}
                        </Badge>
                      )}
                    </div>
                    <h3 className="break-words">{exercise.title}</h3>
                    <p className="text-sm text-muted-foreground">{exercise.description}</p>
                    <div className="flex flex-wrap gap-2">
                      {exercise.tags.map((tag) => (
                        <Badge key={tag} variant="outline">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  {attempt && (
                    <div className="flex items-center gap-2">
                      {attempt.isCorrect ? (
                        <CheckCircle className="h-6 w-6 text-green-600" />
                      ) : (
                        <XCircle className="h-6 w-6 text-red-600" />
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}

        {filteredExercises.length === 0 && (
          <Card>
            <CardContent className="text-center py-12">
              <Target className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">{t('exercises.noExercises')}</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
