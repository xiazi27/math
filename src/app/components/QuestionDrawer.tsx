// 提问抽屉 — 右侧 Slide-over，支持 AI/教师提问 + 历史记录
import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import {
  X, Send, Bot, User, Loader2, Clock, CheckCircle2,
  MessageCircle, ChevronRight,
} from 'lucide-react';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Separator } from './ui/separator';
import { toast } from 'sonner';
import api from '../services/api';

interface HistoryItem {
  id: string;
  title: string;
  content: string;
  type: 'ai' | 'teacher';
  status: 'open' | 'answered' | 'resolved';
  answer_count: number;
  created_at: string;
}

interface QuestionDrawerProps {
  open: boolean;
  onClose: () => void;
  sectionId: string;
  courseId: string;
  classId?: string;
  defaultQuotedText?: string;
  defaultTab?: 'ai' | 'teacher';
}

export function QuestionDrawer({
  open, onClose, sectionId, courseId, classId, defaultQuotedText, defaultTab,
}: QuestionDrawerProps) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'ai' | 'teacher'>(defaultTab || 'ai');
  const [question, setQuestion] = useState('');
  const [quotedText, setQuotedText] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [selectedHistory, setSelectedHistory] = useState<string | null>(null);
  const [detailData, setDetailData] = useState<any>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // 接收外部传入的引用文字
  useEffect(() => {
    if (defaultQuotedText) {
      setQuotedText(defaultQuotedText);
      setTab(defaultTab || 'ai');
      setQuestion('');
      setAiAnswer(null);
    }
  }, [defaultQuotedText, defaultTab]);

  // 加载历史
  useEffect(() => {
    if (!open || !sectionId) return;
    setHistoryLoading(true);
    (async () => {
      try {
        const res = await api.get('/qa/questions', { params: { section_id: sectionId, size: '50' } });
        setHistory(res.data?.data || []);
      } catch { /* ignore */ }
      setHistoryLoading(false);
    })();
  }, [open, sectionId]);

  // 加载详情
  const loadDetail = async (qid: string) => {
    setSelectedHistory(qid);
    try {
      const res = await api.get(`/qa/questions/${qid}`);
      setDetailData(res.data?.data);
    } catch { /* ignore */ }
  };

  // 问 AI
  const handleAskAI = async () => {
    if (!question.trim()) return;
    setLoading(true);
    setAiAnswer(null);
    try {
      const res = await api.post('/qa/ai/ask', {
        section_id: sectionId,
        question: question.trim(),
        quoted_text: quotedText,
        class_id: classId || '',
      }, {
        timeout: 120000, // AI 回答可能需要较长时间，设置 2 分钟超时
      });
      setAiAnswer(res.data?.data?.answer || '');
      setQuestion('');
      setQuotedText('');
      // 刷新历史
      const hRes = await api.get('/qa/questions', { params: { section_id: sectionId, size: '50' } });
      setHistory(hRes.data?.data || []);
    } catch {
      toast.error('AI 提问失败');
    }
    setLoading(false);
  };

  // 问老师
  const handleAskTeacher = async () => {
    if (!question.trim()) return;
    setLoading(true);
    try {
      const payload: any = {
        section_id: sectionId,
        title: question.trim().slice(0, 80),
        content: question.trim(),
        class_id: classId || '',
      };
      if (quotedText) {
        payload.content = question.trim() + '\n\n> ' + quotedText;
      }
      await api.post('/qa/questions', payload);
      toast.success('问题已提交，等待教师回答');
      setQuestion('');
      setQuotedText('');
      // 刷新历史
      const hRes = await api.get('/qa/questions', { params: { section_id: sectionId, size: '50' } });
      setHistory(hRes.data?.data || []);
    } catch {
      toast.error('提交失败');
    }
    setLoading(false);
  };

  // 回到历史列表
  const handleBack = () => {
    setSelectedHistory(null);
    setDetailData(null);
    setAiAnswer(null);
  };

  if (!open) return null;

  const statusIcon = (status: string) => {
    if (status === 'resolved') return <CheckCircle2 className="h-3 w-3 text-green-600" />;
    if (status === 'answered') return <MessageCircle className="h-3 w-3 text-blue-600" />;
    return <Clock className="h-3 w-3 text-muted-foreground" />;
  };

  return (
    <>
      {/* 遮罩 */}
      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />

      {/* 抽屉 */}
      <div className="fixed right-0 top-0 bottom-0 w-[440px] max-w-[90vw] bg-background border-l z-50 flex flex-col shadow-2xl animate-in slide-in-from-right duration-200">
        {/* 头部 */}
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h3 className="font-semibold text-sm">
            {selectedHistory ? '问题详情' : '提问'}
          </h3>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={selectedHistory ? handleBack : onClose}>
            {selectedHistory ? <ChevronRight className="h-4 w-4 rotate-180" /> : <X className="h-4 w-4" />}
          </Button>
        </div>

        {selectedHistory && detailData ? (
          // ── 问题详情视图 ──
          <div className="flex-1 min-h-0">
          <ScrollArea className="h-full p-4">
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant={detailData.type === 'ai' ? 'default' : 'secondary'}>
                    {detailData.type === 'ai' ? 'AI' : '教师'}
                  </Badge>
                  <Badge variant="outline">
                    {detailData.status === 'resolved' ? '已解决' : detailData.status === 'answered' ? '已回答' : '待回答'}
                  </Badge>
                </div>
                <h4 className="font-medium text-sm">{detailData.title}</h4>
                <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">{detailData.content}</p>
              </div>
              <Separator />
              <div className="space-y-3">
                <p className="text-xs font-medium text-muted-foreground">
                  回答 ({detailData.answers?.length || 0})
                </p>
                {detailData.answers?.map((a: any) => (
                  <div key={a.id} className={`p-3 rounded-lg ${a.is_ai_generated ? 'bg-primary/5 border border-primary/20' : 'bg-muted'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      {a.is_ai_generated ? <Bot className="h-3 w-3 text-primary" /> : <User className="h-3 w-3" />}
                      <span className="text-xs font-medium">{a.answerer_name}</span>
                    </div>
                    <div className="text-sm prose prose-sm max-w-none dark:prose-invert
                      [&_pre]:bg-muted [&_pre]:rounded [&_pre]:p-2 [&_pre]:text-xs [&_pre]:overflow-x-auto
                      [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-xs
                      [&_table]:border-collapse [&_th]:border [&_th]:px-2 [&_th]:py-1 [&_td]:border [&_td]:px-2 [&_td]:py-1
                      [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5
                    ">
                      <ReactMarkdown
                        remarkPlugins={[remarkMath]}
                        rehypePlugins={[rehypeKatex]}
                      >
                        {a.content}
                      </ReactMarkdown>
                    </div>
                  </div>
                ))}
                {(!detailData.answers || detailData.answers.length === 0) && (
                  <p className="text-sm text-muted-foreground text-center py-4">暂无回答</p>
                )}
              </div>
            </div>
          </ScrollArea>
          </div>
        ) : (
          // ── 提问 + 历史列表 ──
          <>
            <div className="flex-1 flex flex-col min-h-0">
              {/* 上边栏：Tab切换 + 输入区 — 固定不滚动 */}
              <div className="flex-shrink-0 border-b">
                {/* Tab 切换 */}
                <div className="flex">
                  <button
                    className={`flex-1 py-2.5 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${tab === 'ai' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground hover:text-foreground'}`}
                    onClick={() => { setTab('ai'); setAiAnswer(null); }}
                  >
                    <Bot className="h-3.5 w-3.5" /> AI 答疑
                  </button>
                  <button
                    className={`flex-1 py-2.5 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${tab === 'teacher' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-muted-foreground hover:text-foreground'}`}
                    onClick={() => setTab('teacher')}
                  >
                    <User className="h-3.5 w-3.5" /> 问教师
                  </button>
                </div>

                {/* 输入区 */}
                <div className="p-3 space-y-2">
                  {quotedText && (
                    <div className="relative text-xs bg-muted/50 border rounded-md p-2 text-muted-foreground italic">
                      <button
                        className="absolute top-1 right-1 p-0.5 hover:bg-muted rounded"
                        onClick={() => setQuotedText('')}
                      >
                        <X className="h-3 w-3" />
                      </button>
                      "{quotedText.length > 150 ? quotedText.slice(0, 150) + '...' : quotedText}"
                    </div>
                  )}
                  <Textarea
                    ref={inputRef}
                    placeholder={tab === 'ai' ? '输入问题，AI 将基于课程内容回答...' : '向教师提问...'}
                    className="min-h-[80px] text-sm resize-none"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                        tab === 'ai' ? handleAskAI() : handleAskTeacher();
                      }
                    }}
                  />
                  <Button
                    className="w-full"
                    size="sm"
                    disabled={loading || !question.trim()}
                    onClick={tab === 'ai' ? handleAskAI : handleAskTeacher}
                  >
                    {loading ? (
                      <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                    ) : tab === 'ai' ? (
                      <Bot className="mr-2 h-3.5 w-3.5" />
                    ) : (
                      <Send className="mr-2 h-3.5 w-3.5" />
                    )}
                    {tab === 'ai' ? '发送给 AI' : '提交问题'}
                  </Button>
                  {tab === 'ai' && (
                    <p className="text-[10px] text-muted-foreground text-center">
                      AI 回答仅基于课程内容 · ⌘+Enter 快捷发送
                    </p>
                  )}
                </div>
              </div>

              {/* 下方可滚动区域：AI 回答 + 历史记录 */}
              <div className="flex-1 min-h-0">
              <ScrollArea className="h-full">
                {/* AI 回答 */}
                {tab === 'ai' && aiAnswer && (
                  <div className="p-4 border-b">
                    <div className="flex items-center gap-2 mb-2">
                      <Bot className="h-4 w-4 text-primary" />
                      <span className="text-sm font-medium">AI 回答</span>
                    </div>
                    <div className="text-sm leading-relaxed bg-primary/5 rounded-lg p-3 border border-primary/10 prose prose-sm max-w-none dark:prose-invert
                      [&_pre]:bg-muted [&_pre]:rounded [&_pre]:p-2 [&_pre]:text-xs [&_pre]:overflow-x-auto
                      [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-xs
                      [&_table]:border-collapse [&_th]:border [&_th]:px-2 [&_th]:py-1 [&_td]:border [&_td]:px-2 [&_td]:py-1
                      [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5
                    ">
                      <ReactMarkdown
                        remarkPlugins={[remarkMath]}
                        rehypePlugins={[rehypeKatex]}
                      >
                        {aiAnswer}
                      </ReactMarkdown>
                    </div>
                  </div>
                )}

                {/* 历史记录 */}
                <div className="p-3">
                  <p className="text-xs font-medium text-muted-foreground mb-2">
                    历史提问 ({history.length})
                  </p>
                  {historyLoading ? (
                    <p className="text-xs text-muted-foreground text-center py-4">加载中...</p>
                  ) : history.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center py-4">暂无提问记录</p>
                  ) : (
                    <div className="space-y-1.5">
                      {history.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-start gap-2 p-2 rounded-md hover:bg-muted cursor-pointer transition-colors"
                          onClick={() => loadDetail(item.id)}
                        >
                          <div className="mt-0.5">
                            {item.type === 'ai' ? (
                              <Bot className="h-3.5 w-3.5 text-primary" />
                            ) : statusIcon(item.status)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium truncate">{item.title}</p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">
                              {item.answer_count || 0} 个回答 · {item.created_at ? new Date(item.created_at).toLocaleDateString('zh-CN') : ''}
                            </p>
                          </div>
                          <ChevronRight className="h-3 w-3 text-muted-foreground mt-1" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </ScrollArea>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
