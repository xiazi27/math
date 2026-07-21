// 认证与角色管理

import type { User } from './types';
import { getUsers, addUser } from './storage';

// 获取当前登录用户
export function getCurrentUser(): User | null {
  const userStr = localStorage.getItem('currentUser');
  return userStr ? JSON.parse(userStr) : null;
}

// 设置当前用户
export function setCurrentUser(user: User | null): void {
  if (user) {
    localStorage.setItem('currentUser', JSON.stringify(user));
  } else {
    localStorage.removeItem('currentUser');
  }
}

// 登录
export function login(email: string, password: string): User | null {
  // Mock 登录：密码默认为 "password"
  const users = getUsers();
  const user = users.find((u) => u.email === email);
  
  if (user && password === 'password') {
    setCurrentUser(user);
    return user;
  }
  
  return null;
}

// 注册
export function register(username: string, email: string, password: string): User | null {
  const users = getUsers();
  
  // 检查邮箱是否已存在
  if (users.some((u) => u.email === email)) {
    return null;
  }
  
  const newUser: User = {
    id: `u${Date.now()}`,
    username,
    email,
    role: 'student', // 默认角色为学生
    createdAt: new Date().toISOString(),
  };
  
  addUser(newUser);
  setCurrentUser(newUser);
  return newUser;
}

// 登出
export function logout(): void {
  setCurrentUser(null);
}

// 切换角色（仅用于原型演示）
export function switchRole(role: 'student' | 'teacher' | 'admin'): void {
  const user = getCurrentUser();
  if (user) {
    const updatedUser = { ...user, role };
    setCurrentUser(updatedUser);
  }
}
