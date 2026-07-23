/**
 * 管理员 API 调用封装
 */
import api from './api';

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  lang: string;
  avatar_url: string | null;
  bio: string | null;
  created_at: string | null;
}

export interface UserListResult {
  users: AdminUser[];
  pagination: { page: number; size: number; total: number };
}

export async function fetchUsers(
  page = 1,
  size = 20,
  role = '',
  search = ''
): Promise<UserListResult> {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (role) params.set('role', role);
  if (search) params.set('search', search);
  const res = await api.get(`/admin/users?${params}`);
  return { users: res.data.data, pagination: res.data.pagination };
}

export async function fetchUserDetail(userId: string): Promise<AdminUser> {
  const res = await api.get(`/admin/users/${userId}`);
  return res.data.data;
}

export async function changeUserRole(userId: string, role: string): Promise<void> {
  await api.put(`/admin/users/${userId}/role`, { role });
}

export async function deleteUser(userId: string): Promise<void> {
  await api.delete(`/admin/users/${userId}`);
}

export async function fetchStats(): Promise<{
  total_users: number;
  students: number;
  teachers: number;
  admins: number;
}> {
  const res = await api.get('/admin/stats');
  return res.data.data;
}

// ── 课程管理 ──

export interface AdminCourse {
  id: string;
  title: string;
  description: string;
  teacher_id: string;
  teacher_name: string;
  cover_url: string | null;
  status: 'draft' | 'published' | 'archived';
  chapter_count: number;
  created_at: string | null;
  updated_at: string | null;
}

export interface CourseListResult {
  courses: AdminCourse[];
  pagination: { page: number; size: number; total: number };
}

export async function fetchAdminCourses(
  page = 1,
  size = 20,
  status = '',
  search = ''
): Promise<CourseListResult> {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (status) params.set('status', status);
  if (search) params.set('search', search);
  const res = await api.get(`/admin/courses?${params}`);
  return { courses: res.data.data, pagination: res.data.pagination };
}

export async function deleteCourse(courseId: string): Promise<void> {
  await api.delete(`/courses/${courseId}`);
}

export async function updateCourseStatus(courseId: string, status: string): Promise<void> {
  await api.put(`/courses/${courseId}`, { status });
}
