// 代码实训编辑器 - 创建/编辑代码实训任务

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Save, GitBranch, Code } from 'lucide-react';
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
import { Switch } from '../components/ui/switch';
import type { CodeLab, Course } from '../lib/types';

interface CodeLabEditorProps {
  labId?: string; // 如果提供则为编辑模式，否则为创建模式
  labData?: CodeLab; // 编辑模式下的实训数据
  courses: Course[]; // 可选择的课程列表
  onBack: () => void;
  onSave: (labData: Partial<CodeLab>) => void;
}

export function CodeLabEditor({
  labId,
  labData,
  courses,
  onBack,
  onSave,
}: CodeLabEditorProps) {
  const { t } = useTranslation();
  const isEditMode = !!labId;

  // 表单状态
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [courseId, setCourseId] = useState('');
  const [gitUrl, setGitUrl] = useState('');
  const [isPublished, setIsPublished] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // 初始化表单数据（编辑模式）
  useEffect(() => {
    if (isEditMode && labData) {
      setTitle(labData.title);
      setDescription(labData.description);
      setCourseId(labData.courseId);
      setGitUrl(labData.gitUrl);
      setIsPublished(labData.status === 'published');
    }
  }, [isEditMode, labData]);

  // 表单验证
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!title.trim()) {
      newErrors.title = t('codeLabEditor.titleRequired');
    }

    if (!description.trim()) {
      newErrors.description = t('codeLabEditor.descriptionRequired');
    }

    if (!courseId) {
      newErrors.courseId = t('codeLabEditor.courseRequired');
    }

    if (!gitUrl.trim()) {
      newErrors.gitUrl = t('codeLabEditor.gitUrlRequired');
    } else if (!gitUrl.match(/^https?:\/\/.+/)) {
      newErrors.gitUrl = t('codeLabEditor.gitUrlInvalid');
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

    const labDataToSave: Partial<CodeLab> = {
      title: title.trim(),
      description: description.trim(),
      courseId,
      gitUrl: gitUrl.trim(),
      status: isPublished ? 'published' : 'draft',
    };

    // 创建模式下添加额外字段
    if (!isEditMode) {
      labDataToSave.id = `lab${Date.now()}`;
      labDataToSave.createdAt = new Date().toISOString();
    }

    onSave(labDataToSave);
  };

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
            {isEditMode ? t('codeLabs.editLab') : t('codeLabs.createLab')}
          </h1>
          <p className="text-muted-foreground">
            {isEditMode ? t('codeLabEditor.editDescription') : t('codeLabEditor.createDescription')}
          </p>
        </div>
      </div>

      {/* 编辑表单 */}
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>{t('codeLabEditor.basicInfo')}</CardTitle>
            <CardDescription>{t('codeLabEditor.basicInfoDescription')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* 任务标题 */}
            <div className="space-y-2">
              <Label htmlFor="title">
                {t('codeLabEditor.labTitle')} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="title"
                placeholder={t('codeLabEditor.titlePlaceholder')}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errors.title) {
                    setErrors({ ...errors, title: '' });
                  }
                }}
                className={errors.title ? 'border-destructive' : ''}
              />
              {errors.title && (
                <p className="text-sm text-destructive">{errors.title}</p>
              )}
            </div>

            {/* 任务描述 */}
            <div className="space-y-2">
              <Label htmlFor="description">
                {t('codeLabEditor.labDescription')} <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="description"
                placeholder={t('codeLabEditor.descriptionPlaceholder')}
                rows={6}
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
              <p className="text-sm text-muted-foreground">
                {t('codeLabEditor.markdownHint')}
              </p>
            </div>

            {/* 关联课程 */}
            <div className="space-y-2">
              <Label htmlFor="course">
                {t('codeLabEditor.relatedCourse')} <span className="text-destructive">*</span>
              </Label>
              <Select
                value={courseId}
                onValueChange={(value) => {
                  setCourseId(value);
                  if (errors.courseId) {
                    setErrors({ ...errors, courseId: '' });
                  }
                }}
              >
                <SelectTrigger
                  id="course"
                  className={errors.courseId ? 'border-destructive' : ''}
                >
                  <SelectValue placeholder={t('codeLabEditor.selectCourse')} />
                </SelectTrigger>
                <SelectContent>
                  {courses.map((course) => (
                    <SelectItem key={course.id} value={course.id}>
                      {course.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.courseId && (
                <p className="text-sm text-destructive">{errors.courseId}</p>
              )}
            </div>

            {/* Git仓库地址 */}
            <div className="space-y-2">
              <Label htmlFor="gitUrl">
                {t('codeLabEditor.gitRepoUrl')} <span className="text-destructive">*</span>
              </Label>
              <div className="flex gap-2">
                <div className="flex-1">
                  <Input
                    id="gitUrl"
                    placeholder="https://github.com/username/repo.git"
                    value={gitUrl}
                    onChange={(e) => {
                      setGitUrl(e.target.value);
                      if (errors.gitUrl) {
                        setErrors({ ...errors, gitUrl: '' });
                      }
                    }}
                    className={errors.gitUrl ? 'border-destructive' : ''}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    if (gitUrl) {
                      window.open(gitUrl, '_blank');
                    }
                  }}
                  disabled={!gitUrl}
                >
                  <GitBranch className="h-4 w-4" />
                </Button>
              </div>
              {errors.gitUrl && (
                <p className="text-sm text-destructive">{errors.gitUrl}</p>
              )}
              <p className="text-sm text-muted-foreground">
                {t('codeLabEditor.gitRepoHint')}
              </p>
            </div>

            {/* 发布状态 */}
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <Label htmlFor="publish">{t('codeLabEditor.publishLab')}</Label>
                <p className="text-sm text-muted-foreground">
                  {t('codeLabEditor.publishLabDescription')}
                </p>
              </div>
              <Switch
                id="publish"
                checked={isPublished}
                onCheckedChange={setIsPublished}
              />
            </div>

            {/* 提交按钮 */}
            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <Button type="submit" className="flex-1 sm:flex-initial">
                <Save className="mr-2 h-4 w-4" />
                {isEditMode ? t('codeLabEditor.saveChanges') : t('codeLabEditor.createLab')}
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

      {/* 使用说明 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Code className="h-4 w-4" />
            {t('codeLabEditor.usageGuide')}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-3">
          <div>
            <p className="mb-2">{t('codeLabEditor.gitRequirements')}</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('codeLabEditor.gitReq1')}</li>
              <li>{t('codeLabEditor.gitReq2')}</li>
              <li>{t('codeLabEditor.gitReq3')}</li>
              <li>{t('codeLabEditor.gitReq4')}</li>
            </ul>
          </div>
          <div>
            <p className="mb-2">{t('codeLabEditor.studentWorkflow')}</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('codeLabEditor.workflow1')}</li>
              <li>{t('codeLabEditor.workflow2')}</li>
              <li>{t('codeLabEditor.workflow3')}</li>
              <li>{t('codeLabEditor.workflow4')}</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
