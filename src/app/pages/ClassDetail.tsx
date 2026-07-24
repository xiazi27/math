// 班级详情页面 - API 加载成员 + CSV 导入

import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft, Search, Mail, Hash, Download, Upload, UserMinus, Eye,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '../components/ui/table';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader,
  DialogTitle, DialogFooter,
} from '../components/ui/dialog';
import { EmptyState } from '../components/EmptyState';
import { toast } from 'sonner';
import api from '../services/api';

interface ClassInfo {
  id: string;
  name: string;
  description: string;
  teacher_name: string;
  course_id: string | null;
  course_name: string;
  semester: string;
  student_count: number;
  created_at: string;
}

interface Member {
  id: string;
  class_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  student_number: string;
  status: string;
  joined_at: string;
}

interface ClassDetailProps {
  classId: string;
  onBack: () => void;
}

export function ClassDetail({ classId, onBack }: ClassDetailProps) {
  const { t } = useTranslation();
  const [classInfo, setClassInfo] = useState<ClassInfo | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const [removeTarget, setRemoveTarget] = useState<Member | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/classes/${classId}`);
      const d = res.data?.data;
      if (d) {
        setClassInfo(d);
        setMembers(d.members || []);
      }
    } catch {
      toast.error('加载班级信息失败');
    }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [classId]);

  const handleRemoveMember = async () => {
    if (!removeTarget) return;
    try {
      await api.delete(`/classes/${classId}/members/${removeTarget.id}`);
      toast.success('成员已移除');
      setRemoveTarget(null);
      loadData();
    } catch {
      toast.error('移除失败');
    }
  };

  // 导出 CSV 模板
  const handleExportTemplate = () => {
    const csv = '学号,姓名,邮箱\n2024001,张三,zhangsan@example.com\n2024002,李四,lisi@example.com';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = '学生导入模板.csv';
    link.click();
  };

  // 导出当前名单
  const handleExportMembers = () => {
    const rows = members.map((m) => `${m.student_number || ''},${m.user_name},${m.user_email},${m.status}`).join('\n');
    const csv = `学号,姓名,邮箱,状态\n${rows}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${classInfo?.name || '班级'}_成员.csv`;
    link.click();
  };

  // CSV 导入
  const handleCSVImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post(`/classes/${classId}/import`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const d = res.data?.data;
      toast.success(res.data?.message || `成功导入 ${d?.imported || 0} 人`);
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || '导入失败');
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const filtered = members.filter((m) => {
    const q = searchQuery.toLowerCase();
    return (
      (m.user_name || '').toLowerCase().includes(q) ||
      (m.user_email || '').toLowerCase().includes(q) ||
      (m.student_number || '').toLowerCase().includes(q)
    );
  });

  if (loading) {
    return <div className="text-center py-12 text-muted-foreground">加载中...</div>;
  }

  if (!classInfo) {
    return <div className="text-center py-12 text-muted-foreground">班级不存在</div>;
  }

  return (
    <div className="space-y-6">
      <input ref={fileRef} type="file" accept=".csv,.xlsx" className="hidden" onChange={handleCSVImport} />

      <div>
        <Button variant="ghost" onClick={onBack} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />返回班级列表
        </Button>
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-3xl">{classInfo.name}</h1>
          <Badge variant="secondary">{classInfo.semester || '未设置'}</Badge>
        </div>
        <p className="text-muted-foreground">{classInfo.description}</p>
      </div>

      {/* 统计卡片 */}
      <div className="grid gap-4 grid-cols-3">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">学生人数</CardTitle></CardHeader>
          <CardContent>
            <div className="text-2xl">{classInfo.student_count}</div>
            <p className="text-xs text-muted-foreground">活跃: {members.filter((m) => m.status === 'active').length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">关联课程</CardTitle></CardHeader>
          <CardContent>
            <div className="text-base truncate">{classInfo.course_name || '未关联'}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">任课教师</CardTitle></CardHeader>
          <CardContent>
            <div className="text-base truncate">{classInfo.teacher_name || '未分配'}</div>
          </CardContent>
        </Card>
      </div>

      {/* 成员列表 */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle>班级成员</CardTitle>
              <CardDescription>管理学生名单</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={handleExportTemplate}>
                <Download className="mr-2 h-4 w-4" />下载模板
              </Button>
              <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <Upload className="mr-2 h-4 w-4" />批量导入
              </Button>
              <Button variant="outline" size="sm" onClick={handleExportMembers}>
                <Download className="mr-2 h-4 w-4" />导出名单
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="搜索姓名、邮箱、学号..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {filtered.length === 0 ? (
            <EmptyState icon={UserMinus} title="暂无成员" description="导入学生名单或添加成员" />
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>学号</TableHead>
                    <TableHead>姓名</TableHead>
                    <TableHead>{t("auth.email")}</TableHead>
                    <TableHead>加入时间</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Hash className="h-3 w-3 text-muted-foreground" />
                          {m.student_number || '-'}
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">{m.user_name}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Mail className="h-3 w-3 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">{m.user_email}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {m.joined_at ? new Date(m.joined_at).toLocaleDateString('zh-CN') : '-'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={m.status === 'active' ? 'default' : 'secondary'}>
                          {m.status === 'active' ? '活跃' : '非活跃'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => {
                          setRemoveTarget(m);
                        }}>
                          <UserMinus className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!removeTarget} onOpenChange={(v) => { if (!v) setRemoveTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>移除成员</DialogTitle>
            <DialogDescription>
              确定要将 {removeTarget?.user_name} 从班级中移除吗？不会删除用户账号。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRemoveTarget(null)}>取消</Button>
            <Button variant="destructive" onClick={handleRemoveMember}>确认移除</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
