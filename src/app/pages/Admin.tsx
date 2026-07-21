/**
 * 管理后台页面 — 用户管理 / 课程管理 / 平台统计
 */
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Users, BookOpen, Database, RefreshCw, Trash2, Eye,
  Search, Shield, BarChart3, UserCog,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  fetchUsers, fetchUserDetail, changeUserRole, deleteUser, fetchStats,
  type AdminUser,
} from '../services/adminService';
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Separator } from '../components/ui/separator';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader,
  DialogTitle, DialogTrigger, DialogFooter,
} from '../components/ui/dialog';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '../components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import type { User, Course, IndexStatus } from '../lib/types';

interface AdminProps {
  users: User[];
  courses: Course[];
  indexStatus: IndexStatus[];
  onRefreshIndex: (type: 'notes' | 'lectures') => void;
}

export function Admin({ users: _mockUsers, courses: _mockCourses, indexStatus, onRefreshIndex }: AdminProps) {
  const { t } = useTranslation();

  // — 从后端加载的用户数据 —
  const [dbUsers, setDbUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [stats, setStats] = useState({ total_users: 0, students: 0, teachers: 0, admins: 0 });

  // 选中用户详情
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const result = await fetchUsers(page, 20, roleFilter, search);
      setDbUsers(result.users);
      setTotal(result.pagination.total);
    } catch {
      // 后端不可用时用 mock
      setDbUsers([]);
    }
    setLoading(false);
  };

  const loadStats = async () => {
    try {
      const s = await fetchStats();
      setStats(s);
    } catch { /* ignore */ }
  };

  useEffect(() => { loadUsers(); loadStats(); }, [page, roleFilter]);

  const handleSearch = () => { setPage(1); loadUsers(); };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await changeUserRole(userId, newRole);
      toast.success(t('admin.roleChanged'));
      loadUsers();
    } catch {
      toast.error(t('admin.roleChangeFailed'));
    }
  };

  const handleViewDetail = async (userId: string) => {
    try {
      const u = await fetchUserDetail(userId);
      setSelectedUser(u);
      setDetailOpen(true);
    } catch {
      const found = dbUsers.find((u) => u.id === userId);
      setSelectedUser(found || null);
      setDetailOpen(true);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteUser(deleteTarget.id);
      toast.success(t('admin.userDeleted'));
      setDeleteConfirmOpen(false);
      loadUsers();
      loadStats();
    } catch {
      toast.error(t('admin.deleteFailed'));
    }
  };

  const roleBadge = (role: string) => {
    const map: Record<string, 'default' | 'secondary' | 'outline'> = {
      admin: 'default', teacher: 'secondary', student: 'outline',
    };
    const labels: Record<string, string> = {
      admin: t('auth.admin'), teacher: t('auth.teacher'), student: t('auth.student'),
    };
    return <Badge variant={map[role] || 'outline'}>{labels[role] || role}</Badge>;
  };

  const formatDate = (d: string | null) => {
    if (!d) return '-';
    return new Date(d).toLocaleString('zh-CN', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2">{t('admin.title')}</h1>
        <p className="text-muted-foreground">{t('admin.panelDescription')}</p>
      </div>

      {/* 统计卡片 */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {[
          { label: t('admin.totalUsers'), value: stats.total_users, icon: Users, color: 'text-blue-600' },
          { label: t('auth.student'), value: stats.students, icon: Shield, color: 'text-green-600' },
          { label: t('auth.teacher'), value: stats.teachers, icon: UserCog, color: 'text-purple-600' },
          { label: t('auth.admin'), value: stats.admins, icon: BarChart3, color: 'text-amber-600' },
        ].map((item) => (
          <Card key={item.label}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{item.label}</p>
                  <p className="text-2xl font-bold">{item.value}</p>
                </div>
                <item.icon className={`h-8 w-8 ${item.color} opacity-60`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="users">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="users">
            <Users className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">{t('admin.userManagement')}</span>
          </TabsTrigger>
          <TabsTrigger value="courses">
            <BookOpen className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">{t('admin.courseManagement')}</span>
          </TabsTrigger>
          <TabsTrigger value="index">
            <Database className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">{t('admin.ragStatus')}</span>
          </TabsTrigger>
        </TabsList>

        {/* ========== 用户管理 ========== */}
        <TabsContent value="users" className="space-y-4 mt-4">
          {/* 搜索+筛选栏 */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder={t('admin.searchUserPlaceholder')}
                    className="pl-9"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  />
                </div>
                <Select value={roleFilter} onValueChange={(v) => { setRoleFilter(v === 'all' ? '' : v); setPage(1); }}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder={t('admin.filterByRole')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('admin.allRoles')}</SelectItem>
                    <SelectItem value="student">{t('auth.student')}</SelectItem>
                    <SelectItem value="teacher">{t('auth.teacher')}</SelectItem>
                    <SelectItem value="admin">{t('auth.admin')}</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={handleSearch}>{t('common.search')}</Button>
              </div>
            </CardContent>
          </Card>

          {/* 用户表格 */}
          <Card>
            <CardHeader>
              <CardTitle>{t('admin.userList')} ({total})</CardTitle>
              <CardDescription>{t('admin.userListDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8 text-muted-foreground">{t('common.loading')}</div>
              ) : dbUsers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">{t('admin.noUsers')}</div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t('auth.username')}</TableHead>
                        <TableHead className="hidden sm:table-cell">{t('auth.email')}</TableHead>
                        <TableHead>{t('admin.role')}</TableHead>
                        <TableHead className="hidden md:table-cell">{t('admin.registerTime')}</TableHead>
                        <TableHead>{t('admin.actions')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dbUsers.map((u) => (
                        <TableRow key={u.id}>
                          <TableCell className="font-medium">{u.name}</TableCell>
                          <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                            {u.email}
                          </TableCell>
                          <TableCell>{roleBadge(u.role)}</TableCell>
                          <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                            {formatDate(u.created_at)}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <Button variant="ghost" size="icon" onClick={() => handleViewDetail(u.id)} title={t('admin.viewDetail')}>
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Select value={u.role} onValueChange={(v) => handleRoleChange(u.id, v)}>
                                <SelectTrigger className="w-[90px] h-8 text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="student">{t('auth.student')}</SelectItem>
                                  <SelectItem value="teacher">{t('auth.teacher')}</SelectItem>
                                  <SelectItem value="admin">{t('auth.admin')}</SelectItem>
                                </SelectContent>
                              </Select>
                              <Button
                                variant="ghost" size="icon"
                                onClick={() => { setDeleteTarget(u); setDeleteConfirmOpen(true); }}
                                className="text-destructive hover:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              {/* 分页 */}
              {total > 20 && (
                <div className="flex items-center justify-between pt-4">
                  <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                    {t('common.prev')}
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    {page} / {Math.ceil(total / 20)}
                  </span>
                  <Button variant="outline" disabled={page >= Math.ceil(total / 20)} onClick={() => setPage(page + 1)}>
                    {t('common.next')}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 用户详情弹窗 */}
          <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t('admin.userDetail')}</DialogTitle>
                <DialogDescription>{t('admin.userDetailDesc')}</DialogDescription>
              </DialogHeader>
              {selectedUser && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">{t('auth.username')}</p>
                      <p className="font-medium">{selectedUser.name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">{t('auth.email')}</p>
                      <p className="font-medium">{selectedUser.email}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">{t('admin.role')}</p>
                      {roleBadge(selectedUser.role)}
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">{t('common.language')}</p>
                      <p className="font-medium">{selectedUser.lang === 'zh' ? t('common.chinese') : t('common.english')}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">{t('admin.registerTime')}</p>
                      <p className="font-medium text-sm">{formatDate(selectedUser.created_at)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">ID</p>
                      <p className="font-medium text-xs font-mono">{selectedUser.id}</p>
                    </div>
                  </div>
                  {selectedUser.bio && (
                    <div>
                      <p className="text-sm text-muted-foreground">{t('admin.bio')}</p>
                      <p className="text-sm">{selectedUser.bio}</p>
                    </div>
                  )}
                  <Separator />
                  <Button variant="outline" className="w-full" onClick={() => { setDetailOpen(false); }}>
                    {t('common.close')}
                  </Button>
                </div>
              )}
            </DialogContent>
          </Dialog>

          {/* 删除确认弹窗 */}
          <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t('admin.confirmDelete')}</DialogTitle>
                <DialogDescription>
                  {t('admin.confirmDeleteDesc', { name: deleteTarget?.name || '' })}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDeleteConfirmOpen(false)}>
                  {t('common.cancel')}
                </Button>
                <Button variant="destructive" onClick={handleDelete}>
                  {t('common.delete')}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </TabsContent>

        {/* ========== 课程管理（占位） ========== */}
        <TabsContent value="courses" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>{t('admin.courseManagement')}</CardTitle>
              <CardDescription>{t('admin.courseManagementDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-muted-foreground">
                <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-30" />
                <p>{t('admin.courseManagementComingSoon')}</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ========== RAG 索引 ========== */}
        <TabsContent value="index" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>{t('admin.ragStatus')}</CardTitle>
              <CardDescription>{t('admin.ragStatusDesc')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {indexStatus.map((status) => (
                <div key={status.id} className="flex items-center justify-between p-4 rounded-lg border">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h4 className="text-sm">
                        {status.type === 'notes' ? t('admin.notesIndex') : t('admin.lecturesIndex')}
                      </h4>
                      <Badge
                        variant={status.status === 'ready' ? 'default' : status.status === 'indexing' ? 'secondary' : 'destructive'}
                      >
                        {status.status === 'ready' && t('admin.ready')}
                        {status.status === 'indexing' && t('admin.indexing')}
                        {status.status === 'error' && t('admin.error')}
                      </Badge>
                    </div>
                    <div className="mt-2 flex items-center gap-4 text-sm text-muted-foreground">
                      <span>{t('admin.docCount')}: {status.documentCount}</span>
                      <span>{t('admin.lastIndex')}: {formatDate(status.lastIndexed)}</span>
                    </div>
                  </div>
                  <Button
                    variant="outline" size="sm"
                    onClick={() => onRefreshIndex(status.type)}
                    disabled={status.status === 'indexing'}
                  >
                    <RefreshCw className={`mr-2 h-4 w-4 ${status.status === 'indexing' ? 'animate-spin' : ''}`} />
                    {t('admin.rebuildIndex')}
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Toast 容器 */}
    </div>
  );
}
