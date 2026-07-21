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
      newErrors.title = '请输入任务标题';
    }

    if (!description.trim()) {
      newErrors.description = '请输入任务描述';
    }

    if (!courseId) {
      newErrors.courseId = '请选择关联课程';
    }

    if (!gitUrl.trim()) {
      newErrors.gitUrl = '请输入Git仓库地址';
    } else if (!gitUrl.match(/^https?:\/\/.+/)) {
      newErrors.gitUrl = '请输入有效的Git仓库URL';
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
          返回
        </Button>

        <div>
          <h1 className="text-3xl mb-2">
            {isEditMode ? '编辑代码实训' : '创建代码实训'}
          </h1>
          <p className="text-muted-foreground">
            {isEditMode ? '修改代码实训任务信息' : '创建一个新的代码实训任务'}
          </p>
        </div>
      </div>

      {/* 编辑表单 */}
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>基本信息</CardTitle>
            <CardDescription>设置代码实训任务的基本信息</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* 任务标题 */}
            <div className="space-y-2">
              <Label htmlFor="title">
                任务标题 <span className="text-destructive">*</span>
              </Label>
              <Input
                id="title"
                placeholder="例如：Python数据分析实训"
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
                任务描述 <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="description"
                placeholder="详细描述代码实训的目标、要求和预期成果"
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
                支持Markdown格式，可以包含代码示例和说明
              </p>
            </div>

            {/* 关联课程 */}
            <div className="space-y-2">
              <Label htmlFor="course">
                关联课程 <span className="text-destructive">*</span>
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
                  <SelectValue placeholder="选择课程" />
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
                Git仓库地址 <span className="text-destructive">*</span>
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
                学生将从此仓库克隆代码并完成实训任务
              </p>
            </div>

            {/* 发布状态 */}
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <Label htmlFor="publish">发布任务</Label>
                <p className="text-sm text-muted-foreground">
                  发布后学生可以看到并开始此任务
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
                {isEditMode ? '保存修改' : '创建任务'}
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

      {/* 使用说明 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Code className="h-4 w-4" />
            代码实训使用说明
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-3">
          <div>
            <p className="mb-2">Git仓库要求：</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>仓库应包含完整的项目结构和说明文档</li>
              <li>建议包含README.md说明任务目标和步骤</li>
              <li>可以提供测试用例帮助学生验证代码</li>
              <li>确保仓库是公开的或学生有访问权限</li>
            </ul>
          </div>
          <div>
            <p className="mb-2">学生工作流程：</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>学生点击任务后会看到仓库地址</li>
              <li>克隆仓库到本地开发环境</li>
              <li>完成代码任务并提交到自己的分支</li>
              <li>系统可以运行测试并记录完成情况</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
