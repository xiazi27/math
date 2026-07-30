// 课程编辑器页面 - 创建和编辑课程

import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Plus,
  Save,
  Eye,
  Trash2,
  Upload,
  FileUp,
  Image as ImageIcon,
  Code,
  FileText,
  GripVertical,
  Check,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Switch } from '../components/ui/switch';
import { Separator } from '../components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import api from '../services/api';
import { toast } from 'sonner';
import type { Course, Chapter, VisualizationComponent } from '../lib/types';
import { parseMultipleFiles } from '../lib/document-parser';

interface CourseEditorProps {
  courseId?: string; // 如果提供则为编辑模式，否则为创建模式
  onBack: () => void;
  onSave: (course: Partial<Course>, chapters: Partial<Chapter>[]) => void;
}

export function CourseEditor({ courseId, onBack, onSave }: CourseEditorProps) {
  const { t } = useTranslation();
  const isEditMode = !!courseId;

  // ── 课程基本信息 ──
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [thumbnail, setThumbnail] = useState<string | undefined>(undefined);
  const [isPublished, setIsPublished] = useState(false);

  // ── 授权教师 ──
  const [allTeachers, setAllTeachers] = useState<{id: string; name: string; email: string}[]>([]);
  const [selectedTeacherIds, setSelectedTeacherIds] = useState<string[]>([]);

  // ── 编辑模式：从后端加载课程数据 ──
  useEffect(() => {
    if (!courseId) return;
    (async () => {
      try {
        const res = await api.get(`/courses/${courseId}`);
        const c = res.data?.data;
        if (c) {
          setTitle(c.title || '');
          setDescription(c.description || '');
          setThumbnail(c.cover_url || undefined);
          setIsPublished(c.status === 'published');
          // 加载章节
          if (c.chapters?.length) {
            setChapters(c.chapters.map((ch: any) => ({
              id: ch.id,
              title: ch.title,
              order: ch.sort_order || 0,
              content: '',
              estimatedMinutes: 30,
            })));
          }
        }
      } catch {
        // 加载失败时保持空白
      }
    })();
  }, [courseId]);

  // ── 加载授权教师列表 ──
  useEffect(() => {
    // 加载所有教师
    api.get('/users/teachers').then(res => {
      setAllTeachers(res.data?.data || []);
    }).catch(() => {});
    // 编辑模式加载已授权教师
    if (courseId) {
      api.get(`/courses/${courseId}/teachers`).then(res => {
        const tids = (res.data?.data || []).map((t: any) => t.id);
        setSelectedTeacherIds(tids);
      }).catch(() => {});
    }
  }, [courseId]);

  // 图片上传
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/upload/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data.code === 0 && res.data.data?.url) {
        setThumbnail(res.data.data.url);
        toast.success('图片上传成功');
      } else {
        toast.error(res.data.message || '上传失败');
      }
    } catch {
      toast.error('图片上传失败');
    }
    setUploading(false);
    // 重置 input 以便重复上传同一文件
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // 章节列表
  const [chapters, setChapters] = useState<Partial<Chapter>[]>([]);

  const [selectedChapter, setSelectedChapter] = useState<number | null>(null);
  const [showVisualizationDialog, setShowVisualizationDialog] = useState(false);

  // ── 导入文档（支持多文件批量导入）──
  const fileImportRef = useRef<HTMLInputElement>(null);

  const handleImportDocument = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    let loaded = 0;
    const fileContents: { name: string; content: string }[] = [];

    for (const file of files) {
      const reader = new FileReader();
      reader.onload = () => {
        fileContents.push({ name: file.name, content: reader.result as string });
        loaded++;
        if (loaded === files.length) {
          // 所有文件读取完毕，统一解析
          const result = parseMultipleFiles(fileContents);
          const imported: Partial<Chapter>[] = result.map((ch, i) => ({
            id: `imp${Date.now()}_${i}`,
            title: ch.title,
            order: chapters.length + i + 1,
            content: ch.content,
            estimatedMinutes: Math.max(30, Math.ceil(ch.content.length / 500) * 5),
            visualizations: [],
          }));
          setChapters([...chapters, ...imported]);
          const sectionCount = result.reduce((sum, ch) => sum + ch.sections.length, 0);
          toast.success(`导入 ${files.length} 个文件 → ${result.length} 个章节、${sectionCount} 个段落`);
        }
      };
      reader.readAsText(file);
    }

    if (fileImportRef.current) fileImportRef.current.value = '';
  };

  // 可视化组件状态
  const [vizType, setVizType] = useState<VisualizationComponent['type']>('image');
  const [vizTitle, setVizTitle] = useState('');
  const [vizDescription, setVizDescription] = useState('');
  const [vizImageUrl, setVizImageUrl] = useState('');
  const [vizCode, setVizCode] = useState('');
  const [vizLanguage, setVizLanguage] = useState<'python' | 'javascript'>('python');

  const handleSave = () => {
    const courseData: any = {
      title,
      description,
      thumbnail,
      status: isPublished ? 'published' : 'draft',
    };
    onSave(courseData, chapters);
    // 保存授权教师（仅管理员 + 编辑模式）
    if (courseId) {
      api.put(`/courses/${courseId}/teachers`, { teacher_ids: selectedTeacherIds }).catch(() => {});
    }
  };

  const handleAddChapter = () => {
    const newChapter: Partial<Chapter> = {
      id: `ch${chapters.length + 1}`,
      title: `第${chapters.length + 1}章：未命名章节`,
      order: chapters.length + 1,
      content: '',
      estimatedMinutes: 30,
      visualizations: [],
    };
    setChapters([...chapters, newChapter]);
    setSelectedChapter(chapters.length);
  };

  const handleDeleteChapter = (index: number) => {
    const newChapters = chapters.filter((_, i) => i !== index);
    setChapters(newChapters);
    if (selectedChapter === index) {
      setSelectedChapter(null);
    }
  };

  const handleUpdateChapter = (index: number, field: keyof Chapter, value: any) => {
    const newChapters = [...chapters];
    newChapters[index] = { ...newChapters[index], [field]: value };
    setChapters(newChapters);
  };

  const handleAddVisualization = () => {
    if (selectedChapter === null) return;

    const newViz: VisualizationComponent = {
      id: `viz${Date.now()}`,
      type: vizType,
      title: vizTitle,
      description: vizDescription,
      imageUrl: vizType === 'image' ? vizImageUrl : undefined,
      code: vizType !== 'image' ? vizCode : undefined,
      language: vizType !== 'image' ? vizLanguage : undefined,
    };

    const chapter = chapters[selectedChapter];
    const visualizations = chapter.visualizations || [];
    handleUpdateChapter(selectedChapter, 'visualizations', [...visualizations, newViz]);

    // 重置表单
    setVizTitle('');
    setVizDescription('');
    setVizImageUrl('');
    setVizCode('');
    setShowVisualizationDialog(false);
  };

  const handleDeleteVisualization = (chapterIndex: number, vizId: string) => {
    const chapter = chapters[chapterIndex];
    const visualizations = (chapter.visualizations || []).filter((v) => v.id !== vizId);
    handleUpdateChapter(chapterIndex, 'visualizations', visualizations);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={onBack}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                返回
              </Button>
              <div>
                <h1 className="text-2xl">{isEditMode ? t('courses.editCourse') : '创建新课程'}</h1>
                <p className="text-sm text-muted-foreground">
                  {isEditMode ? '修改课程信息和章节内容' : '填写课程基本信息并添加章节'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline">
                <Eye className="mr-2 h-4 w-4" />
                预览
              </Button>
              <Button onClick={handleSave}>
                <Save className="mr-2 h-4 w-4" />
                保存
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <Tabs defaultValue="basic" className="space-y-6">
          <TabsList>
            <TabsTrigger value="basic">基本信息</TabsTrigger>
            <TabsTrigger value="chapters">章节管理</TabsTrigger>
            <TabsTrigger value="settings">课程设置</TabsTrigger>
          </TabsList>

          {/* 基本信息 */}
          <TabsContent value="basic">
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>课程信息</CardTitle>
                    <CardDescription>填写课程的基本信息</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="title">课程标题 *</Label>
                      <Input
                        id="title"
                        placeholder="例如：线性代数基础"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description">课程描述 *</Label>
                      <Textarea
                        id="description"
                        placeholder="简要描述课程内容、目标和特色..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="min-h-[120px]"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>课程封面</Label>
                      <div className="flex gap-4">
                        {thumbnail && (
                          <div className="relative w-48 h-32 rounded-lg overflow-hidden border">
                            <ImageWithFallback
                              src={thumbnail}
                              alt="课程封面"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="flex-1 space-y-2">
                          <Input
                            placeholder="输入图片URL"
                            value={thumbnail || ''}
                            onChange={(e) => setThumbnail(e.target.value)}
                          />
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full"
                            disabled={uploading}
                            onClick={() => fileInputRef.current?.click()}
                          >
                            <Upload className="mr-2 h-4 w-4" />
                            {uploading ? '上传中...' : '上传图片'}
                          </Button>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleImageUpload}
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>课程统计</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <div className="text-sm text-muted-foreground">章节数</div>
                      <div className="text-2xl">{chapters.length}</div>
                    </div>
                    <Separator />
                    <div>
                      <div className="text-sm text-muted-foreground">预计学时</div>
                      <div className="text-2xl">
                        {chapters.reduce((sum, ch) => sum + (ch.estimatedMinutes || 0), 0)} 分钟
                      </div>
                    </div>
                    <Separator />
                    <div>
                      <div className="text-sm text-muted-foreground">发布状态</div>
                      <Badge variant={isPublished ? 'default' : 'secondary'}>
                        {isPublished ? t('exams.status.published') : t('common.draft')}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* 章节管理 */}
          <TabsContent value="chapters">
            <div className="grid gap-6 lg:grid-cols-3">
              {/* 章节列表 */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>章节列表</CardTitle>
                    <div className="flex gap-1">
                      <Button size="sm" variant="outline" onClick={() => fileImportRef.current?.click()} title="导入文档">
                        <FileUp className="h-4 w-4" />
                      </Button>
                      <Button size="sm" onClick={handleAddChapter}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    <input
                      ref={fileImportRef}
                      type="file"
                      accept=".md,.qmd,.rmd,.tex,.html,.htm,.txt"
                      className="hidden"
                      multiple
                      onChange={handleImportDocument}
                    />
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  {chapters.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">{t("courses.noChapters")}</p>
                      <p className="text-xs">点击上方按钮添加章节</p>
                    </div>
                  ) : (
                    chapters.map((chapter, index) => (
                      <div
                        key={chapter.id}
                        className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                          selectedChapter === index
                            ? 'border-primary bg-accent'
                            : 'hover:bg-accent/50'
                        }`}
                        onClick={() => setSelectedChapter(index)}
                      >
                        <div className="flex items-start gap-2">
                          <GripVertical className="h-4 w-4 mt-0.5 text-muted-foreground" />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm truncate">{chapter.title}</div>
                            <div className="text-xs text-muted-foreground">
                              {chapter.estimatedMinutes} 分钟
                              {chapter.visualizations && chapter.visualizations.length > 0 && (
                                <span className="ml-2">
                                  · {chapter.visualizations.length} 个可视化
                                </span>
                              )}
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteChapter(index);
                            }}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              {/* 章节编辑器 */}
              <div className="lg:col-span-2">
                {selectedChapter === null ? (
                  <Card>
                    <CardContent className="flex items-center justify-center h-96">
                      <div className="text-center text-muted-foreground">
                        <FileText className="h-16 w-16 mx-auto mb-4 opacity-50" />
                        <p>选择一个章节开始编辑</p>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card>
                    <CardHeader>
                      <CardTitle>编辑章节</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label>章节标题</Label>
                        <Input
                          value={chapters[selectedChapter].title}
                          onChange={(e) =>
                            handleUpdateChapter(selectedChapter, 'title', e.target.value)
                          }
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>预计学习时长（分钟）</Label>
                        <Input
                          type="number"
                          value={chapters[selectedChapter].estimatedMinutes}
                          onChange={(e) =>
                            handleUpdateChapter(
                              selectedChapter,
                              'estimatedMinutes',
                              parseInt(e.target.value) || 0
                            )
                          }
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>章节内容（Markdown）</Label>
                        <Textarea
                          value={chapters[selectedChapter].content}
                          onChange={(e) =>
                            handleUpdateChapter(selectedChapter, 'content', e.target.value)
                          }
                          className="min-h-[300px] font-mono text-sm"
                          placeholder="支持Markdown格式，可以使用LaTeX数学公式..."
                        />
                      </div>

                      <Separator />

                      {/* 可视化组件 */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <Label>可视化组件</Label>
                          <Dialog
                            open={showVisualizationDialog}
                            onOpenChange={setShowVisualizationDialog}
                          >
                            <DialogTrigger asChild>
                              <Button size="sm" variant="outline">
                                <Plus className="mr-2 h-4 w-4" />
                                添加可视化
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl">
                              <DialogHeader>
                                <DialogTitle>添加可视化组件</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div className="space-y-2">
                                  <Label>类型</Label>
                                  <Select
                                    value={vizType}
                                    onValueChange={(v) =>
                                      setVizType(v as VisualizationComponent['type'])
                                    }
                                  >
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="image">
                                        <div className="flex items-center gap-2">
                                          <ImageIcon className="h-4 w-4" />
                                          图片
                                        </div>
                                      </SelectItem>
                                      <SelectItem value="python-plot">
                                        <div className="flex items-center gap-2">
                                          <Code className="h-4 w-4" />
                                          Python绘图
                                        </div>
                                      </SelectItem>
                                      <SelectItem value="js-plot">
                                        <div className="flex items-center gap-2">
                                          <Code className="h-4 w-4" />
                                          JavaScript绘图
                                        </div>
                                      </SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>

                                <div className="space-y-2">
                                  <Label>标题</Label>
                                  <Input
                                    value={vizTitle}
                                    onChange={(e) => setVizTitle(e.target.value)}
                                    placeholder="可视化组件标题"
                                  />
                                </div>

                                <div className="space-y-2">
                                  <Label>描述</Label>
                                  <Textarea
                                    value={vizDescription}
                                    onChange={(e) => setVizDescription(e.target.value)}
                                    placeholder="可选的描述文字"
                                  />
                                </div>

                                {vizType === 'image' ? (
                                  <div className="space-y-2">
                                    <Label>图片URL</Label>
                                    <Input
                                      value={vizImageUrl}
                                      onChange={(e) => setVizImageUrl(e.target.value)}
                                      placeholder="https://..."
                                    />
                                  </div>
                                ) : (
                                  <>
                                    <div className="space-y-2">
                                      <Label>代码语言</Label>
                                      <Select
                                        value={vizLanguage}
                                        onValueChange={(v) =>
                                          setVizLanguage(v as 'python' | 'javascript')
                                        }
                                      >
                                        <SelectTrigger>
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="python">Python</SelectItem>
                                          <SelectItem value="javascript">JavaScript</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </div>
                                    <div className="space-y-2">
                                      <Label>绘图代码</Label>
                                      <Textarea
                                        value={vizCode}
                                        onChange={(e) => setVizCode(e.target.value)}
                                        className="min-h-[200px] font-mono text-sm"
                                        placeholder={
                                          vizLanguage === 'python'
                                            ? 'import matplotlib.pyplot as plt\n...'
                                            : 'const data = [...];\n...'
                                        }
                                      />
                                    </div>
                                  </>
                                )}

                                <div className="flex justify-end gap-2">
                                  <Button
                                    variant="outline"
                                    onClick={() => setShowVisualizationDialog(false)}
                                  >
                                    取消
                                  </Button>
                                  <Button onClick={handleAddVisualization}>添加</Button>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>

                        {chapters[selectedChapter].visualizations &&
                        chapters[selectedChapter].visualizations!.length > 0 ? (
                          <div className="space-y-2">
                            {chapters[selectedChapter].visualizations!.map((viz) => (
                              <div
                                key={viz.id}
                                className="flex items-center justify-between p-3 rounded-lg border"
                              >
                                <div className="flex items-center gap-3">
                                  {viz.type === 'image' ? (
                                    <ImageIcon className="h-4 w-4 text-muted-foreground" />
                                  ) : (
                                    <Code className="h-4 w-4 text-muted-foreground" />
                                  )}
                                  <div>
                                    <div className="text-sm">{viz.title || '未命名'}</div>
                                    <div className="text-xs text-muted-foreground">
                                      {viz.type === 'image'
                                        ? '图片'
                                        : viz.type === 'python-plot'
                                        ? 'Python绘图'
                                        : 'JavaScript绘图'}
                                    </div>
                                  </div>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    handleDeleteVisualization(selectedChapter, viz.id)
                                  }
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-6 text-sm text-muted-foreground border rounded-lg border-dashed">
                            暂无可视化组件
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>

          {/* 课程设置 */}
          <TabsContent value="settings">
            <Card>
              <CardHeader>
                <CardTitle>课程设置</CardTitle>
                <CardDescription>配置课程的高级选项</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>发布课程</Label>
                    <div className="text-sm text-muted-foreground">
                      发布后学生可以看到并选修此课程
                    </div>
                  </div>
                  <Switch checked={isPublished} onCheckedChange={setIsPublished} />
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label>适用对象</Label>
                  <Select defaultValue="undergraduate">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="undergraduate">本科生</SelectItem>
                      <SelectItem value="graduate">研究生</SelectItem>
                      <SelectItem value="all">全部学生</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>难度等级</Label>
                  <Select defaultValue="medium">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="beginner">{t("proofWorlds.beginner")}</SelectItem>
                      <SelectItem value="medium">{t("proofWorlds.intermediate")}</SelectItem>
                      <SelectItem value="advanced">{t("proofWorlds.advanced")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>允许AI答疑</Label>
                    <div className="text-sm text-muted-foreground">
                      学生可以使用AI助手提问
                    </div>
                  </div>
                  <Switch defaultChecked />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>允许学生笔记</Label>
                    <div className="text-sm text-muted-foreground">
                      学生可以在课程中创建笔记
                    </div>
                  </div>
                  <Switch defaultChecked />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>启用代码实训</Label>
                    <div className="text-sm text-muted-foreground">
                      为课程添加编程实践环节
                    </div>
                  </div>
                  <Switch defaultChecked />
                </div>

                <Separator />

                <div className="space-y-3">
                  <div className="space-y-0.5">
                    <Label>授权教师</Label>
                    <div className="text-sm text-muted-foreground">
                      选择可以教授此课程的教师（班级只能分配授权教师）
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {allTeachers.map(t => {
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
                  {allTeachers.length === 0 && (
                    <p className="text-xs text-muted-foreground">暂无教师</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

      </div>
    </div>
  );
}
