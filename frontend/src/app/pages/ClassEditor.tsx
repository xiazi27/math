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
      newErrors.name = t('classes.validation.nameRequired');
    }

    if (!description.trim()) {
      newErrors.description = t('classes.validation.descriptionRequired');
    }

    if (!semester.trim()) {
      newErrors.semester = t('classes.validation.semesterRequired');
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
          {t('common.back')}
        </Button>

        <div>
          <h1 className="text-3xl mb-2">
            {isEditMode ? t('classes.editClass') : t('classes.createClass')}
          </h1>
          <p className="text-muted-foreground">
            {isEditMode ? t('classes.editClassDescription') : t('classes.createClassDescription')}
          </p>
        </div>
      </div>

      {/* 编辑表单 */}
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>{t('classes.basicInfo')}</CardTitle>
            <CardDescription>{t('classes.basicInfoDescription')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* 班级名称 */}
            <div className="space-y-2">
              <Label htmlFor="name">
                {t('classes.className')} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                placeholder={t('classes.classNamePlaceholder')}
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
                {t('classes.classDescription')} <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="description"
                placeholder={t('classes.classDescriptionPlaceholder')}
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
              <Label htmlFor="course">{t('classes.linkCourseOptional')}</Label>
              <Select value={courseId || 'none'} onValueChange={(value) => setCourseId(value === 'none' ? '' : value)}>
                <SelectTrigger id="course">
                  <SelectValue placeholder={t('classes.selectCourse')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t('classes.noCourseLinked')}</SelectItem>
                  {courses.map((course) => (
                    <SelectItem key={course.id} value={course.id}>
                      {course.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground">
                {t('classes.linkCourseHint')}
              </p>
            </div>

            {/* 学期 */}
            <div className="space-y-2">
              <Label htmlFor="semester">
                {t('classes.semester')} <span className="text-destructive">*</span>
              </Label>
              <Select value={semester} onValueChange={setSemester}>
                <SelectTrigger
                  id="semester"
                  className={errors.semester ? 'border-destructive' : ''}
                >
                  <SelectValue placeholder={t('classes.selectSemester')} />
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
                {isEditMode ? t('classes.saveChanges') : t('classes.createClass')}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={onBack}
                className="flex-1 sm:flex-initial"
              >
                {t('common.cancel')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* 提示信息 */}
      {isEditMode && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('classes.editNotes')}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>{t('classes.editNote1')}</p>
            <p>{t('classes.editNote2')}</p>
            <p>{t('classes.editNote3')}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
