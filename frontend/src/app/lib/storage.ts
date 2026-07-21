// localStorage 封装与数据管理

import type {
  User,
  Course,
  Chapter,
  Note,
  Question,
  Answer,
  Progress,
  CodeLab,
  CodeLabRun,
  IndexStatus,
  Exercise,
  ExerciseAttempt,
  Badge,
  UserBadge,
  Achievement,
  CognitiveDiagnosis,
  KnowledgeNode,
  Exam,
  ExamQuestion,
  ExamAttempt,
  ExamGrading,
  Notification,
  Class,
  ClassMember,
} from './types';

import {
  mockUsers,
  mockCourses,
  mockChapters,
  mockNotes,
  mockQuestions,
  mockAnswers,
  mockProgress,
  mockCodeLabs,
  mockCodeLabRuns,
  mockIndexStatus,
  mockExercises,
  mockExerciseAttempts,
  mockBadges,
  mockUserBadges,
  mockAchievements,
  mockCognitiveDiagnosis,
  mockKnowledgeNodes,
  mockExams,
  mockExamQuestions,
  mockExamAttempts,
  mockExamGradings,
  mockNotifications,
  mockClasses,
  mockClassMembers,
} from './mock-data';

// 初始化数据
export function initializeData() {
  // 数据版本号 - 当mock数据更新时，增加此版本号以强制重新加载
  const MOCK_DATA_VERSION = '1.2'; // 增加版本号以包含新的代码实训运行记录
  const currentVersion = localStorage.getItem('mockDataVersion');
  
  // 如果版本不匹配，清除旧数据并重新初始化
  if (currentVersion !== MOCK_DATA_VERSION) {
    localStorage.clear();
    localStorage.setItem('mockDataVersion', MOCK_DATA_VERSION);
  }
  
  if (!localStorage.getItem('users')) {
    localStorage.setItem('users', JSON.stringify(mockUsers));
  }
  if (!localStorage.getItem('courses')) {
    localStorage.setItem('courses', JSON.stringify(mockCourses));
  }
  if (!localStorage.getItem('chapters')) {
    localStorage.setItem('chapters', JSON.stringify(mockChapters));
  }
  if (!localStorage.getItem('notes')) {
    localStorage.setItem('notes', JSON.stringify(mockNotes));
  }
  if (!localStorage.getItem('questions')) {
    localStorage.setItem('questions', JSON.stringify(mockQuestions));
  }
  if (!localStorage.getItem('answers')) {
    localStorage.setItem('answers', JSON.stringify(mockAnswers));
  }
  if (!localStorage.getItem('progress')) {
    localStorage.setItem('progress', JSON.stringify(mockProgress));
  }
  if (!localStorage.getItem('codeLabs')) {
    localStorage.setItem('codeLabs', JSON.stringify(mockCodeLabs));
  }
  if (!localStorage.getItem('codeLabRuns')) {
    localStorage.setItem('codeLabRuns', JSON.stringify(mockCodeLabRuns));
  }
  if (!localStorage.getItem('indexStatus')) {
    localStorage.setItem('indexStatus', JSON.stringify(mockIndexStatus));
  }
  if (!localStorage.getItem('exercises')) {
    localStorage.setItem('exercises', JSON.stringify(mockExercises));
  }
  if (!localStorage.getItem('exerciseAttempts')) {
    localStorage.setItem('exerciseAttempts', JSON.stringify(mockExerciseAttempts));
  }
  if (!localStorage.getItem('badges')) {
    localStorage.setItem('badges', JSON.stringify(mockBadges));
  }
  if (!localStorage.getItem('userBadges')) {
    localStorage.setItem('userBadges', JSON.stringify(mockUserBadges));
  }
  if (!localStorage.getItem('achievements')) {
    localStorage.setItem('achievements', JSON.stringify(mockAchievements));
  }
  if (!localStorage.getItem('cognitiveDiagnosis')) {
    localStorage.setItem('cognitiveDiagnosis', JSON.stringify(mockCognitiveDiagnosis));
  }
  if (!localStorage.getItem('exams')) {
    localStorage.setItem('exams', JSON.stringify(mockExams));
  }
  if (!localStorage.getItem('examQuestions')) {
    localStorage.setItem('examQuestions', JSON.stringify(mockExamQuestions));
  }
  if (!localStorage.getItem('examAttempts')) {
    localStorage.setItem('examAttempts', JSON.stringify(mockExamAttempts));
  }
  if (!localStorage.getItem('examGradings')) {
    localStorage.setItem('examGradings', JSON.stringify(mockExamGradings));
  }
  if (!localStorage.getItem('knowledgeNodes')) {
    localStorage.setItem('knowledgeNodes', JSON.stringify(mockKnowledgeNodes));
  }
  if (!localStorage.getItem('notifications')) {
    localStorage.setItem('notifications', JSON.stringify(mockNotifications));
  }
  if (!localStorage.getItem('classes')) {
    localStorage.setItem('classes', JSON.stringify(mockClasses));
  }
  if (!localStorage.getItem('classMembers')) {
    localStorage.setItem('classMembers', JSON.stringify(mockClassMembers));
  }
}

// 重置所有数据（开发调试用）
export function resetAllData() {
  localStorage.clear();
  initializeData();
}

// 泛型存储函数
function getItems<T>(key: string): T[] {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

function setItems<T>(key: string, items: T[]): void {
  localStorage.setItem(key, JSON.stringify(items));
}

// Users
export const getUsers = () => getItems<User>('users');
export const getUserById = (id: string) => getUsers().find((u) => u.id === id);
export const addUser = (user: User) => {
  const users = getUsers();
  users.push(user);
  setItems('users', users);
};

// Courses
export const getCourses = () => getItems<Course>('courses');
export const getCourseById = (id: string) => getCourses().find((c) => c.id === id);
export const addCourse = (course: Course) => {
  const courses = getCourses();
  courses.push(course);
  setItems('courses', courses);
};
export const updateCourse = (id: string, updates: Partial<Course>) => {
  const courses = getCourses();
  const index = courses.findIndex((c) => c.id === id);
  if (index !== -1) {
    courses[index] = { ...courses[index], ...updates };
    setItems('courses', courses);
  }
};

// Chapters
export const getChapters = () => getItems<Chapter>('chapters');
export const getChaptersByCourse = (courseId: string) =>
  getChapters().filter((ch) => ch.courseId === courseId).sort((a, b) => a.order - b.order);
export const getChapterById = (id: string) => getChapters().find((ch) => ch.id === id);

// Notes
export const getNotes = () => getItems<Note>('notes');
export const getNotesByUser = (userId: string) =>
  getNotes().filter((n) => n.userId === userId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
export const addNote = (note: Note) => {
  const notes = getNotes();
  notes.push(note);
  setItems('notes', notes);
};
export const updateNote = (id: string, updates: Partial<Note>) => {
  const notes = getNotes();
  const index = notes.findIndex((n) => n.id === id);
  if (index !== -1) {
    notes[index] = { ...notes[index], ...updates, updatedAt: new Date().toISOString() };
    setItems('notes', notes);
  }
};
export const deleteNote = (id: string) => {
  const notes = getNotes().filter((n) => n.id !== id);
  setItems('notes', notes);
};

// Questions
export const getQuestions = () => getItems<Question>('questions');
export const getQuestionsByUser = (userId: string) =>
  getQuestions().filter((q) => q.userId === userId);
export const getQuestionsByCourse = (courseId: string) =>
  getQuestions().filter((q) => q.courseId === courseId);
export const getQuestionById = (id: string) => getQuestions().find((q) => q.id === id);
export const addQuestion = (question: Question) => {
  const questions = getQuestions();
  questions.push(question);
  setItems('questions', questions);
};
export const updateQuestion = (id: string, updates: Partial<Question>) => {
  const questions = getQuestions();
  const index = questions.findIndex((q) => q.id === id);
  if (index !== -1) {
    questions[index] = { ...questions[index], ...updates, updatedAt: new Date().toISOString() };
    setItems('questions', questions);
  }
};

// Answers
export const getAnswers = () => getItems<Answer>('answers');
export const getAnswersByQuestion = (questionId: string) =>
  getAnswers().filter((a) => a.questionId === questionId).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
export const addAnswer = (answer: Answer) => {
  const answers = getAnswers();
  answers.push(answer);
  setItems('answers', answers);
};
export const updateAnswer = (id: string, updates: Partial<Answer>) => {
  const answers = getAnswers();
  const index = answers.findIndex((a) => a.id === id);
  if (index !== -1) {
    answers[index] = { ...answers[index], ...updates };
    setItems('answers', answers);
  }
};

// Progress
export const getProgress = () => getItems<Progress>('progress');
export const getUserProgress = (userId: string, courseId: string) =>
  getProgress().find((p) => p.userId === userId && p.courseId === courseId);
export const updateProgress = (userId: string, courseId: string, updates: Partial<Progress>) => {
  const progressList = getProgress();
  const index = progressList.findIndex((p) => p.userId === userId && p.courseId === courseId);
  if (index !== -1) {
    progressList[index] = { ...progressList[index], ...updates };
  } else {
    progressList.push({ userId, courseId, completedChapters: [], progressPercentage: 0, ...updates });
  }
  setItems('progress', progressList);
};

// Code Labs
export const getCodeLabs = () => getItems<CodeLab>('codeLabs');
export const getCodeLabsByCourse = (courseId: string) =>
  getCodeLabs().filter((lab) => lab.courseId === courseId);
export const getCodeLabById = (id: string) => getCodeLabs().find((lab) => lab.id === id);
export const addCodeLab = (lab: CodeLab) => {
  const labs = getCodeLabs();
  labs.push(lab);
  setItems('codeLabs', labs);
};

// Code Lab Runs
export const getCodeLabRuns = () => getItems<CodeLabRun>('codeLabRuns');
export const getRunsByLab = (labId: string) =>
  getCodeLabRuns().filter((run) => run.labId === labId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
export const addCodeLabRun = (run: CodeLabRun) => {
  const runs = getCodeLabRuns();
  runs.push(run);
  setItems('codeLabRuns', runs);
};

// Index Status
export const getIndexStatus = () => getItems<IndexStatus>('indexStatus');
export const updateIndexStatus = (id: string, updates: Partial<IndexStatus>) => {
  const statuses = getIndexStatus();
  const index = statuses.findIndex((s) => s.id === id);
  if (index !== -1) {
    statuses[index] = { ...statuses[index], ...updates };
    setItems('indexStatus', statuses);
  }
};

// Exercises
export const getExercises = () => getItems<Exercise>('exercises');
export const getExercisesByCourse = (courseId: string) =>
  getExercises().filter((ex) => ex.courseId === courseId);
export const getExercisesByChapter = (chapterId: string) =>
  getExercises().filter((ex) => ex.chapterId === chapterId);
export const getExerciseById = (id: string) => getExercises().find((ex) => ex.id === id);
export const addExercise = (exercise: Exercise) => {
  const exercises = getExercises();
  exercises.push(exercise);
  setItems('exercises', exercises);
};

// Exercise Attempts
export const getExerciseAttempts = () => getItems<ExerciseAttempt>('exerciseAttempts');
export const getAttemptsByUser = (userId: string) =>
  getExerciseAttempts().filter((att) => att.userId === userId);
export const getAttemptsByExercise = (exerciseId: string) =>
  getExerciseAttempts().filter((att) => att.exerciseId === exerciseId);
export const addExerciseAttempt = (attempt: ExerciseAttempt) => {
  const attempts = getExerciseAttempts();
  attempts.push(attempt);
  setItems('exerciseAttempts', attempts);
};

// Badges
export const getBadges = () => getItems<Badge>('badges');
export const getBadgeById = (id: string) => getBadges().find((b) => b.id === id);

// User Badges
export const getUserBadges = () => getItems<UserBadge>('userBadges');
export const getUserBadgesByUser = (userId: string) =>
  getUserBadges().filter((ub) => ub.userId === userId);
export const addUserBadge = (userBadge: UserBadge) => {
  const userBadges = getUserBadges();
  userBadges.push(userBadge);
  setItems('userBadges', userBadges);
};

// Achievements
export const getAchievements = () => getItems<Achievement>('achievements');
export const getAchievementsByUser = (userId: string) =>
  getAchievements().filter((ach) => ach.userId === userId).sort((a, b) => new Date(b.earnedAt).getTime() - new Date(a.earnedAt).getTime());
export const addAchievement = (achievement: Achievement) => {
  const achievements = getAchievements();
  achievements.push(achievement);
  setItems('achievements', achievements);
};

// Cognitive Diagnosis
export const getCognitiveDiagnosis = () => getItems<CognitiveDiagnosis>('cognitiveDiagnosis');
export const getDiagnosisByUser = (userId: string, courseId?: string) => {
  const diagnosis = getCognitiveDiagnosis().filter((d) => d.userId === userId);
  return courseId ? diagnosis.filter((d) => d.courseId === courseId) : diagnosis;
};
export const updateDiagnosis = (userId: string, courseId: string, updates: Partial<CognitiveDiagnosis>) => {
  const diagnosisList = getCognitiveDiagnosis();
  const index = diagnosisList.findIndex((d) => d.userId === userId && d.courseId === courseId);
  if (index !== -1) {
    diagnosisList[index] = { ...diagnosisList[index], ...updates };
  } else {
    diagnosisList.push({
      userId,
      courseId,
      knowledgePoints: {},
      overallMastery: 0,
      weakPoints: [],
      strongPoints: [],
      updatedAt: new Date().toISOString(),
      ...updates
    });
  }
  setItems('cognitiveDiagnosis', diagnosisList);
};

// Knowledge Nodes
export const getKnowledgeNodes = () => getItems<KnowledgeNode>('knowledgeNodes');
export const getNodesByCourse = (courseId: string) =>
  getKnowledgeNodes().filter((node) => node.courseId === courseId);
export const getNodesByChapter = (chapterId: string) =>
  getKnowledgeNodes().filter((node) => node.chapterId === chapterId);
export const getNodeById = (id: string) => getKnowledgeNodes().find((node) => node.id === id);

// 试卷相关
export const getExams = () => getItems<Exam>('exams');
export const getExamById = (id: string) => getExams().find((exam) => exam.id === id);
export const getExamsByCourse = (courseId: string) =>
  getExams().filter((exam) => exam.courseId === courseId);
export const getPublishedExams = (courseId?: string) => {
  let exams = getExams().filter((exam) => exam.status === 'published');
  if (courseId) {
    exams = exams.filter((exam) => exam.courseId === courseId);
  }
  return exams;
};

export const addExam = (exam: Exam) => {
  const exams = getExams();
  exams.push(exam);
  setItems('exams', exams);
};

export const updateExam = (id: string, updates: Partial<Exam>) => {
  const exams = getExams();
  const index = exams.findIndex((e) => e.id === id);
  if (index !== -1) {
    exams[index] = { ...exams[index], ...updates, updatedAt: new Date().toISOString() };
    setItems('exams', exams);
  }
};

export const deleteExam = (id: string) => {
  const exams = getExams().filter((e) => e.id !== id);
  setItems('exams', exams);
};

// 试卷题目
export const getExamQuestions = () => getItems<ExamQuestion>('examQuestions');
export const getQuestionsByExam = (examId: string) =>
  getExamQuestions().filter((q) => q.examId === examId);

export const addExamQuestion = (question: ExamQuestion) => {
  const questions = getExamQuestions();
  questions.push(question);
  setItems('examQuestions', questions);
};

export const updateExamQuestion = (id: string, updates: Partial<ExamQuestion>) => {
  const questions = getExamQuestions();
  const index = questions.findIndex((q) => q.id === id);
  if (index !== -1) {
    questions[index] = { ...questions[index], ...updates };
    setItems('examQuestions', questions);
  }
};

export const deleteExamQuestion = (id: string) => {
  const questions = getExamQuestions().filter((q) => q.id !== id);
  setItems('examQuestions', questions);
};

// 考试记录
export const getExamAttempts = () => getItems<ExamAttempt>('examAttempts');
export const getAttemptById = (id: string) => getExamAttempts().find((a) => a.id === id);
export const getAttemptsByExam = (examId: string) =>
  getExamAttempts().filter((a) => a.examId === examId);
export const getExamAttemptsByUser = (userId: string) =>
  getExamAttempts().filter((a) => a.userId === userId);
export const getUserAttemptForExam = (userId: string, examId: string) =>
  getExamAttempts().find((a) => a.userId === userId && a.examId === examId);

export const addExamAttempt = (attempt: ExamAttempt) => {
  const attempts = getExamAttempts();
  attempts.push(attempt);
  setItems('examAttempts', attempts);
};

export const updateExamAttempt = (id: string, updates: Partial<ExamAttempt>) => {
  const attempts = getExamAttempts();
  const index = attempts.findIndex((a) => a.id === id);
  if (index !== -1) {
    attempts[index] = { ...attempts[index], ...updates };
    setItems('examAttempts', attempts);
  }
};

// 批改记录
export const getExamGradings = () => getItems<ExamGrading>('examGradings');
export const getGradingsByAttempt = (attemptId: string) =>
  getExamGradings().filter((g) => g.attemptId === attemptId);

export const addExamGrading = (grading: ExamGrading) => {
  const gradings = getExamGradings();
  gradings.push(grading);
  setItems('examGradings', gradings);
};

// 通知
export const getNotifications = () => getItems<Notification>('notifications');
export const getNotificationsByUser = (userId: string) =>
  getNotifications().filter((n) => n.userId === userId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
export const addNotification = (notification: Notification) => {
  const notifications = getNotifications();
  notifications.push(notification);
  setItems('notifications', notifications);
};

export const updateNotification = (id: string, updates: Partial<Notification>) => {
  const notifications = getNotifications();
  const index = notifications.findIndex((n) => n.id === id);
  if (index !== -1) {
    notifications[index] = { ...notifications[index], ...updates };
    setItems('notifications', notifications);
  }
};

export const deleteNotification = (id: string) => {
  const notifications = getNotifications().filter((n) => n.id !== id);
  setItems('notifications', notifications);
};

// 班级
export const getClasses = () => getItems<Class>('classes');
export const getClassById = (id: string) => getClasses().find((c) => c.id === id);
export const addClass = (classObj: Class) => {
  const classes = getClasses();
  classes.push(classObj);
  setItems('classes', classes);
};
export const updateClass = (id: string, updates: Partial<Class>) => {
  const classes = getClasses();
  const index = classes.findIndex((c) => c.id === id);
  if (index !== -1) {
    classes[index] = { ...classes[index], ...updates };
    setItems('classes', classes);
  }
};

// 班级成员
export const getClassMembers = () => getItems<ClassMember>('classMembers');
export const getClassMembersByClass = (classId: string) =>
  getClassMembers().filter((cm) => cm.classId === classId);
export const getClassMemberById = (id: string) => getClassMembers().find((cm) => cm.id === id);
export const addClassMember = (member: ClassMember) => {
  const members = getClassMembers();
  members.push(member);
  setItems('classMembers', members);
};
export const updateClassMember = (id: string, updates: Partial<ClassMember>) => {
  const members = getClassMembers();
  const index = members.findIndex((cm) => cm.id === id);
  if (index !== -1) {
    members[index] = { ...members[index], ...updates };
    setItems('classMembers', members);
  }
};
export const deleteClassMember = (id: string) => {
  const members = getClassMembers().filter((cm) => cm.id !== id);
  setItems('classMembers', members);
};