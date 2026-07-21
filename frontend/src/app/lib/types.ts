// 核心类型定义

export type UserRole = 'student' | 'teacher' | 'admin';

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  avatar?: string;
  createdAt: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  instructor: string;
  thumbnail?: string;
  enrolledStudents: number;
  totalChapters: number;
  createdAt: string;
}

export interface Chapter {
  id: string;
  courseId: string;
  title: string;
  order: number;
  content: string; // 富文本/Markdown
  estimatedMinutes: number;
  visualizations?: VisualizationComponent[]; // 可视化组件
}

export interface Section {
  id: string;
  chapterId: string;
  title: string;
  content: string;
  order: number;
}

export interface Progress {
  userId: string;
  courseId: string;
  completedChapters: string[];
  lastAccessedChapter?: string;
  progressPercentage: number;
}

export interface Note {
  id: string;
  userId: string;
  courseId: string;
  chapterId: string;
  sectionId?: string;
  content: string;
  tags: string[];
  excerpt: string; // 原文摘录
  createdAt: string;
  updatedAt: string;
}

export interface Question {
  id: string;
  userId: string;
  courseId: string;
  chapterId: string;
  sectionId?: string;
  title: string;
  content: string;
  type: 'ai' | 'teacher';
  status: 'open' | 'answered' | 'resolved';
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Answer {
  id: string;
  questionId: string;
  userId: string;
  content: string;
  isTeacher: boolean;
  isAI: boolean;
  sources?: RAGSource[];
  upvotes: number;
  downvotes: number;
  createdAt: string;
}

export interface RAGSource {
  id: string;
  type: 'note' | 'lecture';
  title: string;
  excerpt: string;
  chapterId?: string;
  noteId?: string;
}

export interface CodeLab {
  id: string;
  courseId: string;
  title: string;
  description: string;
  gitUrl: string;
  status: 'draft' | 'published';
  createdAt: string;
}

export interface CodeLabRun {
  id: string;
  labId: string;
  userId: string;
  userName?: string; // 学生姓名（用于教师查看）
  status: 'pending' | 'running' | 'success' | 'failed';
  logs?: string;
  testsPassed?: number; // 通过的测试数
  testsTotal?: number; // 总测试数
  executionTime?: number; // 执行时间（毫秒）
  commitHash?: string; // Git提交哈希
  createdAt: string;
}

export interface IndexStatus {
  id: string;
  type: 'notes' | 'lectures';
  lastIndexed: string;
  documentCount: number;
  status: 'ready' | 'indexing' | 'error';
}

// 可视化组件类型
export interface VisualizationComponent {
  id: string;
  type: 'image' | 'python-plot' | 'js-plot' | 'interactive';
  title?: string;
  description?: string;
  imageUrl?: string; // 用于图像类型
  code?: string; // 用于代码绘图类型
  language?: 'python' | 'javascript'; // 代码语言
  libraries?: string[]; // 所需库，如 matplotlib, plotly, d3
  data?: any; // 绘图数据
  config?: any; // 配置参数
}

// 习题系统
export interface Exercise {
  id: string;
  courseId: string;
  chapterId: string;
  title: string;
  description: string;
  type: 'choice' | 'fill' | 'proof' | 'code';
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
  content: string; // 题目内容
  options?: string[]; // 选择题选项
  correctAnswer: string | string[]; // 正确答案
  explanation: string; // 答案解析
  tags: string[];
  source: 'ai-generated' | 'teacher-imported' | 'teacher-created'; // 来源
  authorId?: string; // 创建者ID
  visualizations?: VisualizationComponent[]; // 可视化组件
  createdAt: string;
}

export interface ExerciseAttempt {
  id: string;
  exerciseId: string;
  userId: string;
  answer: string | string[];
  isCorrect: boolean;
  score: number;
  timeSpent: number; // 秒
  createdAt: string;
}

// 成就系统
export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string; // 图标名称或URL
  type: 'course' | 'exercise' | 'codelab' | 'social' | 'special';
  condition: string; // 获得条件描述
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export interface UserBadge {
  userId: string;
  badgeId: string;
  earnedAt: string;
}

export interface Achievement {
  id: string;
  userId: string;
  type: 'first_course' | 'complete_chapter' | 'exercise_master' | 'code_warrior' | 'helpful_peer';
  title: string;
  description: string;
  points: number;
  earnedAt: string;
}

// 认知诊断
export interface CognitiveDiagnosis {
  userId: string;
  courseId: string;
  knowledgePoints: {
    [key: string]: { // 知识点ID
      name: string;
      mastery: number; // 0-100
      attempts: number;
      correctRate: number;
      lastAttempt: string;
    };
  };
  overallMastery: number;
  weakPoints: string[]; // 弱项知识点
  strongPoints: string[]; // 强项知识点
  updatedAt: string;
}

// 知识图谱
export interface KnowledgeNode {
  id: string;
  courseId: string;
  chapterId?: string;
  name: string;
  type: 'concept' | 'theorem' | 'method' | 'application';
  description: string;
  prerequisites: string[]; // 前置知识点ID
  relatedExercises: string[]; // 相关习题ID
  masteryLevel?: number; // 学生的掌握程度 0-100
}

// 试卷系统
export interface Exam {
  id: string;
  courseId: string;
  title: string;
  description: string;
  creatorId: string; // 创建者（教师）ID
  creatorName?: string;
  totalPoints: number; // 总分
  duration: number; // 时长（分钟）
  passingScore: number; // 及格分
  status: 'draft' | 'published' | 'archived';
  startTime?: string; // 开始时间（可选，用于定时考试）
  endTime?: string; // 结束时间
  allowReview: boolean; // 是否允许查看答案
  shuffleQuestions: boolean; // 是否打乱题序
  shuffleOptions: boolean; // 是否打乱选项
  createdAt: string;
  updatedAt: string;
}

export interface ExamQuestion {
  id: string;
  examId: string;
  exerciseId: string; // 关联的习题ID
  order: number; // 在试卷中的顺序
  points: number; // 该题在试卷中的分值
  exercise?: Exercise; // 关联的习题详情（用于显示）
}

export interface ExamAttempt {
  id: string;
  examId: string;
  userId: string;
  userName?: string;
  startTime: string;
  submitTime?: string;
  duration: number; // 实际用时（秒）
  status: 'in-progress' | 'submitted' | 'graded';
  score?: number; // 得分
  aiScore?: number; // AI批改得分
  manualScore?: number; // 人工批改得分
  gradedBy?: string; // 批改人ID
  gradedAt?: string;
  answers: ExamAnswer[];
}

export interface ExamAnswer {
  questionId: string; // ExamQuestion的ID
  exerciseId: string;
  answer: string | string[];
  isCorrect?: boolean;
  score?: number; // 该题得分
  aiScore?: number; // AI评分
  manualScore?: number; // 人工评分
  feedback?: string; // 批改反馈
  gradingType?: 'auto' | 'ai' | 'manual'; // 批改方式
}

export interface ExamGrading {
  id: string;
  attemptId: string;
  questionId: string;
  graderId: string; // 批改人ID
  graderName?: string;
  score: number;
  feedback: string;
  gradingType: 'ai' | 'manual';
  createdAt: string;
}

// Lean 证明器系统
export interface LeanProofBlock {
  id: string;
  chapterId?: string; // 可选：关联到章节
  title: string;
  description: string;
  theorem: string; // 定理陈述（Lean代码）
  initialProof?: string; // 初始证明代码
  solution?: string; // 完整解答（教师可见）
  hints: string[]; // 提示列表
  placement: 'inline' | 'sidebar'; // 放置位置
  dependencies: string[]; // 依赖的Lean库/定义
  createdAt: string;
}

// 证明世界（游戏化学习路径）
export interface ProofWorld {
  id: string;
  title: string;
  description: string;
  icon: string; // 图标名称
  difficulty: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  order: number; // 显示顺序
  prerequisites: string[]; // 前置世界ID
  totalLevels: number; // 总关卡数
  estimatedMinutes: number; // 预计完成时间
  status: 'published' | 'draft';
  createdBy: string; // 创建者ID
  createdAt: string;
}

// 证明关卡（类似NNG4的level）
export interface ProofChallenge {
  id: string;
  worldId: string;
  level: number; // 关卡编号
  title: string;
  description: string; // 关卡说明
  introduction?: string; // 引导文本
  theorem: string; // 目标定理（Lean代码）
  initialTactics?: string; // 初始策略代码
  availableTactics: string[]; // 可用策略列表
  newTactics?: string[]; // 本关新引入的策略
  solution: string; // 标准解答
  hints: ProofHint[]; // 分步提示
  dependencies: string[]; // 依赖定义
  requiredLemmas?: string[]; // 需要用到的引理
  locked: boolean; // 是否需要完成前置关卡
  createdAt: string;
}

export interface ProofHint {
  id: string;
  order: number;
  content: string;
  tacticSuggestion?: string; // 策略建议
}

// 学生的证明尝试
export interface ProofAttempt {
  id: string;
  userId: string;
  challengeId: string;
  worldId: string;
  proofCode: string; // 学生编写的证明代码
  status: 'in-progress' | 'completed' | 'verified'; // verified表示Lean编译通过
  hintsUsed: number; // 使用提示次数
  attempts: number; // 尝试次数
  timeSpent: number; // 花费时间（秒）
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// 证明世界进度
export interface ProofWorldProgress {
  userId: string;
  worldId: string;
  completedLevels: number;
  totalLevels: number;
  stars: number; // 获得星星数（可基于提示使用、尝试次数计算）
  lastPlayedLevel?: number;
  completedAt?: string;
  updatedAt: string;
}

// 通知系统
export interface Notification {
  id: string;
  userId: string;
  type: 'system' | 'course' | 'qa' | 'exam' | 'achievement' | 'codelab' | 'proof';
  title: string;
  content: string;
  link?: string; // 点击跳转的链接
  isRead: boolean;
  priority: 'low' | 'normal' | 'high';
  createdAt: string;
  readAt?: string;
}

// 班级管理系统
export interface Class {
  id: string;
  name: string;
  description: string;
  courseId?: string; // 关联课程（可选）
  courseName?: string;
  teacherId: string; // 班主任/任课教师
  teacherName?: string;
  semester: string; // 学期，如"2024秋季"
  studentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ClassMember {
  id: string;
  classId: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  studentNumber?: string; // 学号
  joinedAt: string;
  status: 'active' | 'inactive';
}