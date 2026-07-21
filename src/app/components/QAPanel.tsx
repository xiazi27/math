// 问答面板组件

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Send, ThumbsUp, ThumbsDown, Loader2, AlertCircle } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { ScrollArea } from './ui/scroll-area';
import { Checkbox } from './ui/checkbox';
import { Label } from './ui/label';
import type { Question, Answer, RAGSource } from '../lib/types';

interface QAPanelProps {
  chapterId: string;
  questions: Question[];
  onAskAI: (question: string, options: { useNotes: boolean; useDocs: boolean }) => Promise<void>;
  onAskTeacher: (question: string) => void;
}

export function QAPanel({ chapterId, questions, onAskAI, onAskTeacher }: QAPanelProps) {
  const { t } = useTranslation();
  const [aiQuestion, setAiQuestion] = useState('');
  const [teacherQuestion, setTeacherQuestion] = useState('');
  const [useNotes, setUseNotes] = useState(true);
  const [useDocs, setUseDocs] = useState(true);
  const [isAILoading, setIsAILoading] = useState(false);
  const [aiAnswer, setAiAnswer] = useState<{
    content: string;
    sources: RAGSource[];
  } | null>(null);
  const [ragError, setRagError] = useState(false);

  const handleAskAI = async () => {
    if (!aiQuestion.trim()) return;
    
    setIsAILoading(true);
    setRagError(false);
    setAiAnswer(null);
    
    try {
      await onAskAI(aiQuestion, { useNotes, useDocs });
      
      // Mock AI response
      setAiAnswer({
        content: `根据检索到的内容，这是对您问题的回答：\n\n${aiQuestion.includes('矩阵') ? '矩阵运算...' : '相关内容...'}`,
        sources: [
          {
            id: 's1',
            type: 'lecture',
            title: '相关章节',
            excerpt: '检索到的相关内容片段...',
            chapterId,
          },
        ],
      });
    } catch (error) {
      setRagError(true);
    } finally {
      setIsAILoading(false);
    }
  };

  const handleAskTeacher = () => {
    if (!teacherQuestion.trim()) return;
    onAskTeacher(teacherQuestion);
    setTeacherQuestion('');
  };

  const chapterQuestions = questions.filter((q) => q.chapterId === chapterId);

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle>问答面板</CardTitle>
        <CardDescription>向 AI 或教师提问</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <Tabs defaultValue="ai" className="h-full">
          <TabsList className="mx-6 grid w-[calc(100%-3rem)] grid-cols-2">
            <TabsTrigger value="ai">AI 答疑</TabsTrigger>
            <TabsTrigger value="teacher">{t("qa.teacherTab")}</TabsTrigger>
          </TabsList>

          <TabsContent value="ai" className="px-6 pb-6 mt-4">
            <div className="space-y-4">
              {ragError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>检索服务不可用</AlertTitle>
                  <AlertDescription>
                    RAG 检索服务暂时无法使用，请稍后重试或联系管理员重建索引。
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-2"
                      onClick={() => setRagError(false)}
                    >
                      重试
                    </Button>
                  </AlertDescription>
                </Alert>
              )}

              <div className="space-y-3">
                <Label>上下文来源</Label>
                <div className="flex gap-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="use-docs"
                      checked={useDocs}
                      onCheckedChange={(checked) => setUseDocs(checked as boolean)}
                    />
                    <Label htmlFor="use-docs" className="cursor-pointer">
                      讲义
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="use-notes"
                      checked={useNotes}
                      onCheckedChange={(checked) => setUseNotes(checked as boolean)}
                    />
                    <Label htmlFor="use-notes" className="cursor-pointer">
                      我的笔记
                    </Label>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Textarea
                  placeholder="输入您的问题..."
                  value={aiQuestion}
                  onChange={(e) => setAiQuestion(e.target.value)}
                  rows={3}
                />
                <Button
                  onClick={handleAskAI}
                  disabled={isAILoading || !aiQuestion.trim()}
                  className="w-full"
                >
                  {isAILoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      AI 思考中...
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" />
                      向 AI 提问
                    </>
                  )}
                </Button>
              </div>

              {aiAnswer && (
                <div className="space-y-3">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">AI 回答</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="whitespace-pre-wrap text-sm">{aiAnswer.content}</p>
                      
                      {aiAnswer.sources.length > 0 && (
                        <div className="space-y-2">
                          <Label className="text-xs text-muted-foreground">来源引用</Label>
                          <div className="flex flex-wrap gap-2">
                            {aiAnswer.sources.map((source) => (
                              <Badge key={source.id} variant="outline">
                                {source.type === 'lecture' ? '📖' : '📝'} {source.title}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex gap-2 pt-2">
                        <Button variant="outline" size="sm">
                          <ThumbsUp className="h-4 w-4 mr-1" />
                          有帮助
                        </Button>
                        <Button variant="outline" size="sm">
                          <ThumbsDown className="h-4 w-4 mr-1" />
                          无帮助
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="teacher" className="px-6 pb-6 mt-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Textarea
                  placeholder="向教师提问..."
                  value={teacherQuestion}
                  onChange={(e) => setTeacherQuestion(e.target.value)}
                  rows={3}
                />
                <Button
                  onClick={handleAskTeacher}
                  disabled={!teacherQuestion.trim()}
                  className="w-full"
                >
                  <Send className="mr-2 h-4 w-4" />
                  提交问题
                </Button>
              </div>

              <div className="space-y-2">
                <Label>本章问题 ({chapterQuestions.length})</Label>
                <ScrollArea className="h-[300px]">
                  <div className="space-y-2">
                    {chapterQuestions.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        暂无问题
                      </p>
                    ) : (
                      chapterQuestions.map((q) => (
                        <Card key={q.id} className="cursor-pointer hover:bg-accent">
                          <CardHeader className="pb-2">
                            <div className="flex items-start justify-between">
                              <CardTitle className="text-sm">{q.title}</CardTitle>
                              <Badge
                                variant={
                                  q.status === 'resolved'
                                    ? 'default'
                                    : q.status === 'answered'
                                    ? 'secondary'
                                    : 'outline'
                                }
                              >
                                {q.status === 'resolved'
                                  ? t('qa.status.resolved')
                                  : q.status === 'answered'
                                  ? t('qa.status.answered')
                                  : '未回答'}
                              </Badge>
                            </div>
                          </CardHeader>
                          <CardContent>
                            <p className="text-xs text-muted-foreground line-clamp-2">
                              {q.content}
                            </p>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
