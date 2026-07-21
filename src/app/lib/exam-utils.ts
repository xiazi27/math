// 试卷系统工具函数

import type { Exam, ExamAttempt, ExamQuestion, Exercise } from './types';

// 格式化日期时间
export const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// 格式化时间（秒转分:秒）
export const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// 获取试卷统计信息
export const getExamStats = (examId: string, attempts: ExamAttempt[]) => {
  const examAttempts = attempts.filter((a) => a.examId === examId);
  const total = examAttempts.length;
  const graded = examAttempts.filter((a) => a.status === 'graded').length;
  const submitted = examAttempts.filter((a) => a.status === 'submitted').length;
  const inProgress = examAttempts.filter((a) => a.status === 'in-progress').length;
  const avgScore =
    graded > 0
      ? Math.round(
          examAttempts
            .filter((a) => a.score !== undefined)
            .reduce((sum, a) => sum + (a.score || 0), 0) / graded
        )
      : 0;

  return { total, graded, submitted, inProgress, avgScore };
};

// 获取用户的答卷记录
export const getUserAttempt = (examId: string, userId: string, attempts: ExamAttempt[]): ExamAttempt | undefined => {
  return attempts.find((a) => a.examId === examId && a.userId === userId);
};

// 获取题型标签
export const getTypeLabel = (type: string): string => {
  const labels = { 
    choice: '选择题', 
    fill: '填空题', 
    proof: '证明题', 
    code: '编程题' 
  };
  return labels[type as keyof typeof labels] || type;
};

// 获取难度标签
export const getDifficultyLabel = (difficulty: string): string => {
  const labels = { 
    easy: '简单', 
    medium: '中等', 
    hard: '困难' 
  };
  return labels[difficulty as keyof typeof labels] || difficulty;
};

// 获取状态标签
export const getStatusLabel = (status: string): string => {
  const labels = {
    draft: '草稿',
    published: '已发布',
    archived: '已归档',
    'in-progress': '答题中',
    submitted: '已提交',
    graded: '已批改',
  };
  return labels[status as keyof typeof labels] || status;
};

// 关联习题详情到试卷题目
export const attachExercisesToQuestions = (
  questions: ExamQuestion[], 
  exercises: Exercise[]
): (ExamQuestion & { exercise: Exercise })[] => {
  return questions
    .map((q) => ({
      ...q,
      exercise: exercises.find((ex) => ex.id === q.exerciseId)!,
    }))
    .filter((q) => q.exercise) // 过滤掉没有关联习题的题目
    .sort((a, b) => a.order - b.order);
};

// 计算总分
export const calculateTotalPoints = (questions: Array<{ points: number }>): number => {
  return questions.reduce((sum, q) => sum + q.points, 0);
};

// 判断是否需要人工批改
export const needsManualGrading = (exerciseType: string): boolean => {
  return exerciseType === 'proof' || exerciseType === 'code';
};

// 过滤习题
export interface ExerciseFilter {
  searchTerm?: string;
  difficulty?: string;
  type?: string;
  excludeIds?: string[];
}

export const filterExercises = (
  exercises: Exercise[], 
  filter: ExerciseFilter
): Exercise[] => {
  return exercises.filter((ex) => {
    const matchSearch = !filter.searchTerm || 
      ex.title.toLowerCase().includes(filter.searchTerm.toLowerCase()) ||
      ex.content.toLowerCase().includes(filter.searchTerm.toLowerCase());
    
    const matchDifficulty = !filter.difficulty || 
      filter.difficulty === 'all' || 
      ex.difficulty === filter.difficulty;
    
    const matchType = !filter.type || 
      filter.type === 'all' || 
      ex.type === filter.type;
    
    const notExcluded = !filter.excludeIds || 
      !filter.excludeIds.includes(ex.id);
    
    return matchSearch && matchDifficulty && matchType && notExcluded;
  });
};
