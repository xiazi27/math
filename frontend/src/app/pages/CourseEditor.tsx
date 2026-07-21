// 课程编辑器页面 - 创建和编辑课程

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Plus,
  Save,
  Eye,
  Trash2,
  Upload,
  Image as ImageIcon,
  Code,
  FileText,
  GripVertical,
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
import type { Course, Chapter, VisualizationComponent } from '../lib/types';

interface CourseEditorProps {
  courseId?: string; // 如果提供则为编辑模式，否则为创建模式
  onBack: () => void;
  onSave: (course: Partial<Course>) => void;
}

export function CourseEditor({ courseId, onBack, onSave }: CourseEditorProps) {
  const { t } = useTranslation();
  const isEditMode = !!courseId;

  // 课程基本信息
  const [title, setTitle] = useState(isEditMode ? '线性代数基础' : '');
  const [description, setDescription] = useState(
    isEditMode ? '涵盖向量空间、矩阵运算、特征值与特征向量等核心内容' : ''
  );
  const [thumbnail, setThumbnail] = useState<string | undefined>(
    isEditMode ? 'https://images.unsplash.com/photo-1676302447092-14a103558511?w=400&h=300&fit=crop' : undefined
  );
  const [isPublished, setIsPublished] = useState(isEditMode);

  // 章节列表
  const [chapters, setChapters] = useState<Partial<Chapter>[]>(
    isEditMode
      ? [
          {
            id: 'ch1',
            title: '第1章：向量与向量空间',
            order: 1,
            content: '# 向量与向量空间\n\n## 1.1 向量的基本概念\n\n向量是具有大小和方向的量...',
            estimatedMinutes: 45,
          },
          {
            id: 'ch2',
            title: '第2章：矩阵运算',
            order: 2,
            content: '# 矩阵运算\n\n## 2.1 矩阵的定义\n\n矩阵是按照长方阵列排列的复数或实数集合...',
            estimatedMinutes: 60,
          },
        ]
      : []
  );

  const [selectedChapter, setSelectedChapter] = useState<number | null>(null);
  const [showVisualizationDialog, setShowVisualizationDialog] = useState(false);

  // 可视化组件状态
  const [vizType, setVizType] = useState<VisualizationComponent['type']>('image');
  const [vizTitle, setVizTitle] = useState('');
  const [vizDescription, setVizDescription] = useState('');
  const [vizImageUrl, setVizImageUrl] = useState('');
  const [vizCode, setVizCode] = useState('');
  const [vizLanguage, setVizLanguage] = useState<'python' | 'javascript'>('python');

  const handleSave = () => {
    const courseData: Partial<Course> = {
      title,
      description,
      thumbnail,
      totalChapters: chapters.length,
    };
    onSave(courseData);
  };

  const handleAddChapter = () => {
    const newChapter: Partial<Chapter> = {
      id: `ch${chapters.length + 1}`,
      title: `${t('courses.chapterPrefix', { number: chapters.length + 1 })}${t('courses.untitledChapter')}`,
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
                {t('common.back')}
              </Button>
              <div>
                <h1 className="text-2xl">{isEditMode ? t('courses.editCourse') : t('courses.createCourse')}</h1>
                <p className="text-sm text-muted-foreground">
                  {isEditMode ? t('courseEditor.editDescription') : t('courseEditor.createDescription')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline">
                <Eye className="mr-2 h-4 w-4" />
                {t('common.preview')}
              </Button>
              <Button onClick={handleSave}>
                <Save className="mr-2 h-4 w-4" />
                {t('common.save')}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <Tabs defaultValue="basic" className="space-y-6">
          <TabsList>
            <TabsTrigger value="basic">{t('courseEditor.basicInfo')}</TabsTrigger>
            <TabsTrigger value="chapters">{t('courseEditor.chapterManagement')}</TabsTrigger>
            <TabsTrigger value="settings">{t('courseEditor.courseSettings')}</TabsTrigger>
          </TabsList>

          {/* 基本信息 */}
          <TabsContent value="basic">
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>{t('courseEditor.courseInfo')}</CardTitle>
                    <CardDescription>{t('courseEditor.courseInfoDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="title">{t('courseEditor.courseTitle')} *</Label>
                      <Input
                        id="title"
                        placeholder={t('courseEditor.titlePlaceholder')}
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description">{t('courseEditor.courseDescription')} *</Label>
                      <Textarea
                        id="description"
                        placeholder={t('courseEditor.descriptionPlaceholder')}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="min-h-[120px]"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>{t('courseEditor.courseCover')}</Label>
                      <div className="flex gap-4">
                        {thumbnail && (
                          <div className="relative w-48 h-32 rounded-lg overflow-hidden border">
                            <ImageWithFallback
                              src={thumbnail}
                              alt={t('courseEditor.courseCover')}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="flex-1 space-y-2">
                          <Input
                            placeholder={t('courseEditor.imageUrlPlaceholder')}
                            value={thumbnail || ''}
                            onChange={(e) => setThumbnail(e.target.value)}
                          />
                          <Button variant="outline" size="sm" className="w-full">
                            <Upload className="mr-2 h-4 w-4" />
                            {t('courseEditor.uploadImage')}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>{t('courseEditor.courseStats')}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <div className="text-sm text-muted-foreground">{t('courseEditor.chapterCount')}</div>
                      <div className="text-2xl">{chapters.length}</div>
                    </div>
                    <Separator />
                    <div>
                      <div className="text-sm text-muted-foreground">{t('courseEditor.estimatedDuration')}</div>
                      <div className="text-2xl">
                        {chapters.reduce((sum, ch) => sum + (ch.estimatedMinutes || 0), 0)} {t('exams.minutes')}
                      </div>
                    </div>
                    <Separator />
                    <div>
                      <div className="text-sm text-muted-foreground">{t('courseEditor.publishStatus')}</div>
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
                    <CardTitle>{t('courseEditor.chapterList')}</CardTitle>
                    <Button size="sm" onClick={handleAddChapter}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  {chapters.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">{t('courses.noChapters')}</p>
                      <p className="text-xs">{t('courseEditor.addChapterHint')}</p>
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
                              {chapter.estimatedMinutes} {t('exams.minutes')}
                              {chapter.visualizations && chapter.visualizations.length > 0 && (
                                <span className="ml-2">
                                  · {chapter.visualizations.length} {t('courseEditor.visualizationsCount')}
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
                        <p>{t('courseEditor.selectChapterToEdit')}</p>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card>
                    <CardHeader>
                      <CardTitle>{t('courseEditor.editChapter')}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label>{t('courseEditor.chapterTitle')}</Label>
                        <Input
                          value={chapters[selectedChapter].title}
                          onChange={(e) =>
                            handleUpdateChapter(selectedChapter, 'title', e.target.value)
                          }
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>{t('courseEditor.estimatedMinutes')}</Label>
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
                        <Label>{t('courseEditor.chapterContent')}</Label>
                        <Textarea
                          value={chapters[selectedChapter].content}
                          onChange={(e) =>
                            handleUpdateChapter(selectedChapter, 'content', e.target.value)
                          }
                          className="min-h-[300px] font-mono text-sm"
                          placeholder={t('courseEditor.markdownPlaceholder')}
                        />
                      </div>

                      <Separator />

                      {/* 可视化组件 */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <Label>{t('courseEditor.visualizationComponents')}</Label>
                          <Dialog
                            open={showVisualizationDialog}
                            onOpenChange={setShowVisualizationDialog}
                          >
                            <DialogTrigger asChild>
                              <Button size="sm" variant="outline">
                                <Plus className="mr-2 h-4 w-4" />
                                {t('courseEditor.addVisualization')}
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl">
                              <DialogHeader>
                                <DialogTitle>{t('courseEditor.addVisualizationDialog')}</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div className="space-y-2">
                                  <Label>{t('courseEditor.type')}</Label>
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
                                          {t('courseEditor.image')}
                                        </div>
                                      </SelectItem>
                                      <SelectItem value="python-plot">
                                        <div className="flex items-center gap-2">
                                          <Code className="h-4 w-4" />
                                          {t('courseEditor.pythonPlot')}
                                        </div>
                                      </SelectItem>
                                      <SelectItem value="js-plot">
                                        <div className="flex items-center gap-2">
                                          <Code className="h-4 w-4" />
                                          {t('courseEditor.jsPlot')}
                                        </div>
                                      </SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>

                                <div className="space-y-2">
                                  <Label>{t('courseEditor.vizTitle')}</Label>
                                  <Input
                                    value={vizTitle}
                                    onChange={(e) => setVizTitle(e.target.value)}
                                    placeholder={t('courseEditor.vizTitlePlaceholder')}
                                  />
                                </div>

                                <div className="space-y-2">
                                  <Label>{t('courseEditor.description')}</Label>
                                  <Textarea
                                    value={vizDescription}
                                    onChange={(e) => setVizDescription(e.target.value)}
                                    placeholder={t('courseEditor.vizDescriptionPlaceholder')}
                                  />
                                </div>

                                {vizType === 'image' ? (
                                  <div className="space-y-2">
                                    <Label>{t('courseEditor.imageUrl')}</Label>
                                    <Input
                                      value={vizImageUrl}
                                      onChange={(e) => setVizImageUrl(e.target.value)}
                                      placeholder="https://..."
                                    />
                                  </div>
                                ) : (
                                  <>
                                    <div className="space-y-2">
                                      <Label>{t('courseEditor.codeLanguage')}</Label>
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
                                      <Label>{t('courseEditor.plotCode')}</Label>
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
                                    {t('common.cancel')}
                                  </Button>
                                  <Button onClick={handleAddVisualization}>{t('courseEditor.add')}</Button>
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
                                    <div className="text-sm">{viz.title || t('courseEditor.unnamed')}</div>
                                    <div className="text-xs text-muted-foreground">
                                      {viz.type === 'image'
                                        ? t('courseEditor.image')
                                        : viz.type === 'python-plot'
                                        ? t('courseEditor.pythonPlot')
                                        : t('courseEditor.jsPlot')}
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
                            {t('courseEditor.noVisualizations')}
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
                <CardTitle>{t('courseEditor.courseSettings')}</CardTitle>
                <CardDescription>{t('courseEditor.courseSettingsDescription')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>{t('courseEditor.publishCourse')}</Label>
                    <div className="text-sm text-muted-foreground">
                      {t('courseEditor.publishCourseDescription')}
                    </div>
                  </div>
                  <Switch checked={isPublished} onCheckedChange={setIsPublished} />
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label>{t('courseEditor.targetAudience')}</Label>
                  <Select defaultValue="undergraduate">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="undergraduate">{t('courseEditor.undergraduate')}</SelectItem>
                      <SelectItem value="graduate">{t('courseEditor.graduate')}</SelectItem>
                      <SelectItem value="all">{t('courseEditor.allStudents')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>{t('courseEditor.difficultyLevel')}</Label>
                  <Select defaultValue="medium">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="beginner">{t('proofWorlds.beginner')}</SelectItem>
                      <SelectItem value="medium">{t('proofWorlds.intermediate')}</SelectItem>
                      <SelectItem value="advanced">{t('proofWorlds.advanced')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>{t('courseEditor.allowAiQA')}</Label>
                    <div className="text-sm text-muted-foreground">
                      {t('courseEditor.allowAiQADescription')}
                    </div>
                  </div>
                  <Switch defaultChecked />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>{t('courseEditor.allowStudentNotes')}</Label>
                    <div className="text-sm text-muted-foreground">
                      {t('courseEditor.allowStudentNotesDescription')}
                    </div>
                  </div>
                  <Switch defaultChecked />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>{t('courseEditor.enableCodeLabs')}</Label>
                    <div className="text-sm text-muted-foreground">
                      {t('courseEditor.enableCodeLabsDescription')}
                    </div>
                  </div>
                  <Switch defaultChecked />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
