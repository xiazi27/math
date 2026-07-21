// 路由配置和类型定义

export type AppRoute = 
  | '/login'
  | '/register'
  | '/dashboard'
  | '/courses'
  | `/courses/${string}`
  | `/courses/${string}/knowledge-graph`
  | `/courses/${string}/exercises`
  | '/notes'
  | '/qa'
  | '/code-labs'
  | '/admin'
  | '/profile'
  | '/exercises'
  | '/exams'
  | `/exams/${string}`
  | `/exams/${string}/edit`
  | `/exams/${string}/grade`
  | '/proof-worlds'
  | `/proof-worlds/${string}`
  | `/proof-challenge/${string}`
  | '/proof-management';

export interface RouteParams {
  courseId?: string;
  examId?: string;
  worldId?: string;
  challengeId?: string;
}

// 解析路由参数
export const parseRoute = (route: string): RouteParams => {
  const params: RouteParams = {};
  
  // 解析课程ID
  const courseMatch = route.match(/\/courses\/([^/]+)/);
  if (courseMatch) {
    params.courseId = courseMatch[1];
  }
  
  // 解析试卷ID
  const examMatch = route.match(/\/exams\/([^/]+)/);
  if (examMatch) {
    params.examId = examMatch[1];
  }
  
  // 解析证明世界ID
  const worldMatch = route.match(/\/proof-worlds\/([^/]+)/);
  if (worldMatch) {
    params.worldId = worldMatch[1];
  }
  
  // 解析证明挑战ID
  const challengeMatch = route.match(/\/proof-challenge\/([^/]+)/);
  if (challengeMatch) {
    params.challengeId = challengeMatch[1];
  }
  
  return params;
};

// 判断路由类型
export const getRouteType = (route: string): string => {
  if (route === '/login' || route === '/register') return 'auth';
  if (route.startsWith('/courses/') && route.includes('/knowledge-graph')) return 'knowledge-graph';
  if (route.startsWith('/courses/') && route.includes('/exercises')) return 'course-exercises';
  if (route.startsWith('/courses/')) return 'course-detail';
  if (route.startsWith('/exams/') && route.includes('/edit')) return 'exam-edit';
  if (route.startsWith('/exams/') && route.includes('/grade')) return 'exam-grade';
  if (route.startsWith('/exams/')) return 'exam-detail';
  if (route === '/proof-worlds') return 'proof-worlds';
  if (route.startsWith('/proof-worlds/')) return 'proof-world-detail';
  if (route.startsWith('/proof-challenge/')) return 'proof-challenge-detail';
  if (route === '/proof-management') return 'proof-management';
  return route.replace(/^\//, '') || 'dashboard';
};
