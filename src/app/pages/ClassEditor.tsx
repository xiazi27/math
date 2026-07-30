// 班级编辑器 - API 持久化 + CSV 导入学生

import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Save, Upload, Download, Check } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select';
import { Separator } from '../components/ui/separator';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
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
}

interface CourseBasic {
  id: string;
  title: string;
}

interface ClassEditorProps {
  classId?: string;
  onBack: () => void;
  onSave: () => void;
}

export function ClassEditor({ classId, onBack, onSave }: ClassEditorProps) {
  const { t } = useTranslation();
  const isEditMode = !!classId;
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [courseId, setCourseId] = useState('');
  const [semester, setSemester] = useState('');
  const [courses, setCourses] = useState<CourseBasic[]>([]);
  // 教师选择
  const [allTeachers, setAllTeachers] = useState<{id: string; name: string; email: string}[]>([]);
  const [authorizedTeachers, setAuthorizedTeachers] = useState<{id: string; name: string; email: string}[]>([]);
  const [selectedTeacherIds, setSelectedTeacherIds] = useState<string[]>([]);

  // ── CSV 导入 ──
  const [importResult, setImportResult] = useState<{
    total: number; imported: number; created_users: number; skipped: number; invalid: number; columns_detected?: string; debug_samples?: string[];
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // 加载可选课程列表
  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/courses/', { params: { size: '200' } });
        const items = res.data?.data || [];
        console.log('[ClassEditor] loaded courses:', items.length);
        setCourses(items);
      } catch (e) {
        console.error('[ClassEditor] load courses failed:', e);
      }
    })();
  }, []);

  // 加载所有教师
  useEffect(() => {
    api.get('/users/teachers').then(res => {
      setAllTeachers(res.data?.data || []);
    }).catch(() => {});
  }, []);

  // 课程变化时加载授权教师
  useEffect(() => {
    if (!courseId) { setAuthorizedTeachers([]); return; }
    api.get(`/courses/${courseId}/teachers`).then(res => {
      setAuthorizedTeachers(res.data?.data || []);
    }).catch(() => {});
  }, [courseId]);

  // 加载已有班级数据
  useEffect(() => {
    if (!classId) return;
    (async () => {
      try {
        const res = await api.get(`/classes/${classId}`);
        const c = res.data?.data;
        if (c) {
          setName(c.name || '');
          setDescription(c.description || '');
          setCourseId(c.course_id || '');
          setSemester(c.semester || '');
          setSelectedTeacherIds(c.teacher_ids || []);
        }
      } catch { /* ignore */ }
    })();
  }, [classId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { toast.error('请输入班级名称'); return; }

    setSaving(true);
    try {
      const payload = { name, description, course_id: courseId || null, semester, teacher_ids: selectedTeacherIds };
      console.log('[ClassEditor] saving:', isEditMode ? 'update' : 'create', payload, 'courseId state:', courseId);
      if (isEditMode) {
        await api.put(`/classes/${classId}`, payload);
        toast.success('班级更新成功');
      } else {
        const res = await api.post('/classes/', payload);
        const newId = res.data?.data?.id;
        toast.success('班级创建成功');
        if (newId) {
          // 创建后如有 CSV 则导入
          // 用 window 存储新 id，在文件选择回调中使用
          (window as any).__newClassId = newId;
        }
      }
      onSave();
    } catch {
      toast.error('保存失败');
    }
    setSaving(false);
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

  // CSV 导入
  const handleCSVImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const targetId = classId || (window as any).__newClassId;
    if (!targetId) {
      toast.error('请先保存班级再导入学生');
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post(`/classes/${targetId}/import`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const d = res.data?.data;
      setImportResult(d);
      toast.success(res.data?.message || `成功导入 ${d?.imported || 0} 人`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || '导入失败');
    }
    if (fileRef.current) fileRef.current.value = '';
    delete (window as any).__newClassId;
  };

  const semesterOptions = ['2025春季', '2025秋季', '2026春季', '2026秋季', '2027春季', '2027秋季'];

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" onClick={onBack} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />返回
        </Button>
        <h1 className="text-3xl mb-2">
          {isEditMode ? t('classes.editClass') : t('classes.createClass')}
        </h1>
        <p className="text-muted-foreground">
          {isEditMode ? '修改班级信息并管理学生' : '创建新班级并导入学生名单'}
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>基本信息</CardTitle>
            <CardDescription>设置班级的基本信息</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">班级名称 <span className="text-destructive">*</span></Label>
              <Input id="name" placeholder="例如：线性代数A班" value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="desc">班级描述</Label>
              <Textarea id="desc" placeholder="简要描述班级的定位和特点" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label>关联课程</Label>
              <Select value={courseId || 'none'} onValueChange={(v) => setCourseId(v === 'none' ? '' : v)}>
                <SelectTrigger><SelectValue placeholder="选择课程" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">不关联课程</SelectItem>
                  {courses.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="semester">学期</Label>
              <Select value={semester} onValueChange={setSemester}>
                <SelectTrigger id="semester"><SelectValue placeholder="选择学期" /></SelectTrigger>
                <SelectContent>
                  {semesterOptions.map((sem) => (
                    <SelectItem key={sem} value={sem}>{sem}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>班级教师</Label>
              {courseId && authorizedTeachers.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {authorizedTeachers.map(t => {
                    const selected = selectedTeacherIds.includes(t.id);
                    return (
                      <Badge
                        key={t.id}
                        variant={selected ? 'default' : 'outline'}
                        className="cursor-pointer"
                        onClick={() => {
                          setSelectedTeacherIds(prev =>
                            selected ? prev.filter(id => id !== t.id) : [...prev, t.id]
                          );
                        }}
                      >
                        {t.name}
                        {selected && <Check className="ml-1 h-3 w-3" />}
                      </Badge>
                    );
                  })}
                </div>
              ) : courseId ? (
                <p className="text-xs text-muted-foreground">该课程暂无授权教师，请先联系管理员在课程中授权教师</p>
              ) : (
                <p className="text-xs text-muted-foreground">请先选择关联课程</p>
              )}
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="submit" disabled={saving}>
                <Save className="mr-2 h-4 w-4" />
                {saving ? '保存中...' : (isEditMode ? '保存修改' : t('classes.createClass'))}
              </Button>
              <Button type="button" variant="outline" onClick={onBack}>取消</Button>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* 学生导入 */}
      {(isEditMode) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">学生管理</CardTitle>
            <CardDescription>批量导入学生名单或下载模板</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" onClick={handleExportTemplate}>
                <Download className="mr-2 h-4 w-4" />下载 CSV 模板
              </Button>
              <Button variant="outline" onClick={() => fileRef.current?.click()}>
                <Upload className="mr-2 h-4 w-4" />导入学生名单
              </Button>
              <input ref={fileRef} type="file" accept=".csv,.xlsx" className="hidden" onChange={handleCSVImport} />
            </div>

            {importResult && (
              <div className="p-4 rounded-lg bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-900">
                <div className="flex items-center gap-2 mb-2">
                  <Check className="h-4 w-4 text-green-600" />
                  <span className="font-medium text-sm text-green-800 dark:text-green-200">导入完成</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <span>总计: {importResult.total} 条</span>
                  <span>成功导入: {importResult.imported} 人</span>
                  <span>新建账号: {importResult.created_users} 个</span>
                  {importResult.skipped > 0 && <span>跳过(重复): {importResult.skipped} 人</span>}
                  {importResult.invalid > 0 && <span className="text-red-600">无效行: {importResult.invalid}</span>}
                  {importResult.columns_detected && <span className="col-span-2 text-[10px] opacity-60">{importResult.columns_detected}</span>}
                  {importResult.debug_samples?.map((s: string, i: number) => (
                    <span key={i} className="col-span-2 text-[10px] opacity-50 font-mono">{s}</span>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
