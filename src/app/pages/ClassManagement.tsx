// 班级管理页面 - 从 API 加载班级列表

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Users, BookOpen, Calendar, Search, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { EmptyState } from '../components/EmptyState';
import { toast } from 'sonner';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader,
  DialogTitle, DialogFooter,
} from '../components/ui/dialog';
import api from '../services/api';

interface ClassInfo {
  id: string;
  name: string;
  description: string;
  teacher_id: string;
  teacher_name: string;
  course_id: string | null;
  course_name: string;
  semester: string;
  student_count: number;
  created_at: string;
}

interface ClassManagementProps {
  userRole: string;
  userId: string;
  onViewClass: (classId: string) => void;
  onCreateClass?: () => void;
}

export function ClassManagement({
  userRole,
  userId,
  onViewClass,
  onCreateClass,
}: ClassManagementProps) {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<ClassInfo | null>(null);

  const loadClasses = async () => {
    setLoading(true);
    try {
      const res = await api.get('/classes/');
      setClasses(res.data?.data || []);
    } catch {
      setClasses([]);
    }
    setLoading(false);
  };

  useEffect(() => { loadClasses(); }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/classes/${deleteTarget.id}`);
      toast.success('班级已删除');
      setDeleteTarget(null);
      loadClasses();
    } catch {
      toast.error('删除失败');
    }
  };

  const filtered = classes.filter((cls) => {
    const q = searchQuery.toLowerCase();
    return (
      cls.name.toLowerCase().includes(q) ||
      (cls.description || '').toLowerCase().includes(q) ||
      (cls.course_name || '').toLowerCase().includes(q) ||
      cls.semester.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl mb-2">{t("classes.title")}</h1>
          <p className="text-muted-foreground">管理您的班级和学生信息</p>
        </div>
        {(userRole === 'teacher' || userRole === 'admin') && onCreateClass && (
          <Button onClick={onCreateClass} className="self-start w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            创建班级
          </Button>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="搜索班级名称、课程、学期..."
          className="pl-9"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="text-center py-12 text-muted-foreground">加载中...</div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title={searchQuery ? '未找到匹配的班级' : t('classes.noClasses')}
          description={searchQuery ? '请尝试其他搜索词' : '创建您的第一个班级开始管理学生'}
        />
      ) : (
        <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((cls) => (
            <Card
              key={cls.id}
              className="cursor-pointer hover:shadow-md transition-all"
              onClick={() => onViewClass(cls.id)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-lg line-clamp-1">{cls.name}</CardTitle>
                  <div className="flex items-center gap-1 shrink-0">
                    <Badge variant="secondary">{cls.semester || '未设置'}</Badge>
                    {userRole === 'admin' && (
                      <Button
                        variant="ghost" size="icon" className="h-6 w-6"
                        onClick={(e) => { e.stopPropagation(); setDeleteTarget(cls); }}
                      >
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {cls.description}
                </p>
                <div className="space-y-2">
                  {cls.course_name && (
                    <div className="flex items-center gap-2 text-sm">
                      <BookOpen className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="text-muted-foreground truncate">{cls.course_name}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm">
                    <Users className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground">{cls.student_count} 名学生</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground truncate">
                      教师：{cls.teacher_name || '未分配'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除班级</DialogTitle>
            <DialogDescription>
              确定要删除「{deleteTarget?.name}」吗？此操作不可撤销。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>取消</Button>
            <Button variant="destructive" onClick={handleDelete}>确认删除</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
