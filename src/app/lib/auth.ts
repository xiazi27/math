/**
 * 认证与角色管理
 * 优先调用后端 API，失败时降级到 mock
 */
import api from '../services/api';
import type { User } from './types';
import { getUsers, addUser } from './storage';

// — localStorage helpers —
export function getCurrentUser(): User | null {
  const userStr = localStorage.getItem('currentUser');
  return userStr ? JSON.parse(userStr) : null;
}

export function setCurrentUser(user: User | null): void {
  if (user) {
    localStorage.setItem('currentUser', JSON.stringify(user));
    // token 由 login() 单独写入，这里不再覆盖
  } else {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
  }
}

// — 真实 API 登录 —
export async function login(email: string, password: string): Promise<User | null> {
  try {
    const res = await api.post('/auth/login', { email, password });
    if (res.data?.code === 0 && res.data?.data) {
      const d = res.data.data;
      localStorage.setItem('access_token', d.access_token);
      localStorage.setItem('refresh_token', d.refresh_token);
      const user: User = {
        id: d.user.id,
        username: d.user.name,
        email: d.user.email,
        role: d.user.role,
        createdAt: new Date().toISOString(),
      };
      setCurrentUser(user);
      return user;
    }
  } catch (_) {
    // 后端不可用，降级到 mock
    return mockLogin(email, password);
  }
  return null;
}

// — 真实 API 注册 —
export async function register(username: string, email: string, password: string): Promise<User | null> {
  try {
    const res = await api.post('/auth/register', { name: username, email, password });
    if (res.data?.code === 0) {
      // 注册成功后自动登录
      return await login(email, password);
    }
    return null;
  } catch (_) {
    // 降级到 mock
    return mockRegister(username, email, password);
  }
}

// — 登出 —
export function logout(): void {
  setCurrentUser(null);
}

// — 角色切换（演示用 — 自动重新登录拿到对应角色的 token） —
const DEMO_ACCOUNTS: Record<string, string> = {
  student: 'zhangsan@example.com',
  teacher: 'li@example.com',
  admin: 'wang@example.com',
};

export async function switchRole(role: 'student' | 'teacher' | 'admin'): Promise<User | null> {
  const email = DEMO_ACCOUNTS[role];
  if (email) {
    // 重新登录拿到新 token
    return await login(email, 'password');
  }
  return null;
}

// ======= Mock 降级 =======

function mockLogin(email: string, password: string): User | null {
  const users = getUsers();
  const user = users.find((u) => u.email === email);
  if (user && password === 'password') {
    setCurrentUser(user);
    return user;
  }
  return null;
}

function mockRegister(username: string, email: string, password: string): User | null {
  const users = getUsers();
  if (users.some((u) => u.email === email)) return null;
  const newUser: User = {
    id: `u${Date.now()}`,
    username,
    email,
    role: 'student',
    createdAt: new Date().toISOString(),
  };
  addUser(newUser);
  setCurrentUser(newUser);
  return newUser;
}
