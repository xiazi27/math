// 班级编辑器 - 创建/编辑班级

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Save } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import type { Class, Course } from '../lib/types';

interface ClassEditorProps {
  classId?: string; // 如果提供则为编辑模式，否则为创建模式
  classData?: Class; // 编辑模式下的班级数据
  courses: Course[]; // 可选择的课程列表
  onBack: () => void;
  onSave: (classData: Partial<Class>) => void;
}

export function ClassEditor({
  classId,
  classData,
  courses,
  onBack,
  onSave,
}: ClassEditorProps) {
  const { t } = useTranslation();
  const isEditMode = !!classId;

  // 表单状态
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [courseId, setCourseId] = useState('');
  const [semester, setSemester] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // 初始化表单数据（编辑模式）
  useEffect(() => {
    if (isEditMode && classData) {
      setName(classData.name);
      setDescription(classData.description);
      setCourseId(classData.courseId || '');
      setSemester(classData.semester);
    }
  }, [isEditMode, classData]);

  // 表单验证
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!name.trim()) {
      newErrors.name = '请输入班级名称';
    }

    if (!description.trim()) {
      newErrors.description = '请输入班级描述';
    }

    if (!semester.trim()) {
      newErrors.semester = '请输入学期';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // 提交表单
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    const selectedCourse = courses.find((c) => c.id === courseId);

    const classDataToSave: Partial<Class> = {
      name: name.trim(),
      description: description.trim(),
      courseId: courseId || undefined,
      courseName: selectedCourse?.title || undefined,
      semester: semester.trim(),
      studentCount: classData?.studentCount || 0,
      updatedAt: new Date().toISOString(),
    };

    // 创建模式下添加额外字段
    if (!isEditMode) {
      classDataToSave.id = `class${Date.now()}`;
      classDataToSave.createdAt = new Date().toISOString();
    }

    onSave(classDataToSave);
  };

  // 学期选项（示例）
  const semesterOptions = [
    '2024春季',
    '2024秋季',
    '2025春季',
    '2025秋季',
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Button variant="ghost" onClick={onBack} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          返回
        </Button>

        <div>
          <h1 className="text-3xl mb-2">
            {isEditMode ? t('classes.editClass') : t('classes.createClass')}
          </h1>
          <p className="text-muted-foreground">
            {isEditMode ? '修改班级信息' : '创建一个新的班级来管理学生'}
          </p>
        </div>
      </div>

      {/* 编辑表单 */}
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>基本信息</CardTitle>
            <CardDescription>设置班级的基本信息</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* 班级名称 */}
            <div className="space-y-2">
              <Label htmlFor="name">
                班级名称 <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                placeholder="例如：线性代数A班"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) {
                    setErrors({ ...errors, name: '' });
                  }
                }}
                className={errors.name ? 'border-destructive' : ''}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name}</p>
              )}
            </div>

            {/* 班级描述 */}
            <div className="space-y-2">
              <Label htmlFor="description">
                班级描述 <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="description"
                placeholder="简要描述班级的定位和特点"
                rows={4}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description) {
                    setErrors({ ...errors, description: '' });
                  }
                }}
                className={errors.description ? 'border-destructive' : ''}
              />
              {errors.description && (
                <p className="text-sm text-destructive">{errors.description}</p>
              )}
            </div>

            {/* 关联课程 */}
            <div className="space-y-2">
              <Label htmlFor="course">关联课程（可选）</Label>
              <Select value={courseId || 'none'} onValueChange={(value) => setCourseId(value === 'none' ? '' : value)}>
                <SelectTrigger id="course">
                  <SelectValue placeholder="选择课程" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">不关联课程</SelectItem>
                  {courses.map((course) => (
                    <SelectItem key={course.id} value={course.id}>
                      {course.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground">
                关联课程后，班级成员可以自动访问该课程
              </p>
            </div>

            {/* 学期 */}
            <div className="space-y-2">
              <Label htmlFor="semester">
                学期 <span className="text-destructive">*</span>
              </Label>
              <Select value={semester} onValueChange={setSemester}>
                <SelectTrigger
                  id="semester"
                  className={errors.semester ? 'border-destructive' : ''}
                >
                  <SelectValue placeholder="选择学期" />
                </SelectTrigger>
                <SelectContent>
                  {semesterOptions.map((sem) => (
                    <SelectItem key={sem} value={sem}>
                      {sem}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.semester && (
                <p className="text-sm text-destructive">{errors.semester}</p>
              )}
            </div>

            {/* 提交按钮 */}
            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <Button type="submit" className="flex-1 sm:flex-initial">
                <Save className="mr-2 h-4 w-4" />
                {isEditMode ? '保存修改' : t('classes.createClass')}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={onBack}
                className="flex-1 sm:flex-initial"
              >
                取消
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* 提示信息 */}
      {isEditMode && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">注意事项</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>• 修改班级信息不会影响已加入的成员</p>
            <p>• 更改关联课程可能影响成员的课程访问权限</p>
            <p>• 学期信息仅用于归档和筛选，不影响功能</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}