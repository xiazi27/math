// 提问抽屉 — 右侧 Slide-over，支持 AI 会话聊天/教师提问 + 历史记录
import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import {
  X, Send, Bot, User, Loader2, Clock, CheckCircle2,
  MessageCircle, ChevronRight, Plus, Trash2, Edit3, Check, Search,
  ThumbsUp, ThumbsDown,
} from 'lucide-react';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Separator } from './ui/separator';
import { Input } from './ui/input';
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

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  quoted_text?: string;
  upvotes?: number;
  downvotes?: number;
  created_at: string;
}

interface ChatSession {
  id: string;
  title: string;
  course_id: string;
  updated_at: string;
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
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [selectedHistory, setSelectedHistory] = useState<string | null>(null);
  const [detailData, setDetailData] = useState<any>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // ── AI 会话状态 ──
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [editingTitle, setEditingTitle] = useState<string | null>(null);
  const [editTitleValue, setEditTitleValue] = useState('');
  const [sessionSearch, setSessionSearch] = useState('');
  const [sessionsVisibleCount, setSessionsVisibleCount] = useState(4);

  // 接收外部传入的引用文字
  useEffect(() => {
    if (defaultQuotedText) {
      setQuotedText(defaultQuotedText);
      setTab(defaultTab || 'ai');
      setQuestion('');
    }
  }, [defaultQuotedText, defaultTab]);

  // 加载教师提问历史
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

  // ── AI 会话：加载会话列表 ──
  useEffect(() => {
    if (!open || tab !== 'ai') return;
    if (!courseId) return;
    setSessionsLoading(true);
    api.get('/ai/sessions', { params: { course_id: courseId, search: sessionSearch } }).then(res => {
      const slist = res.data?.data || [];
      setSessions(slist);
      if (slist.length > 0 && !currentSessionId) {
        setCurrentSessionId(slist[0].id);
      }
    }).catch(() => {}).finally(() => setSessionsLoading(false));
  }, [open, tab, courseId, sessionSearch]);

  // ── AI 会话：加载消息 ──
  useEffect(() => {
    if (!currentSessionId) { setMessages([]); return; }
    api.get(`/ai/sessions/${currentSessionId}`).then(res => {
      setMessages(res.data?.data?.messages || []);
    }).catch(() => {});
  }, [currentSessionId]);

  // 滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const createSession = async () => {
    try {
      const res = await api.post('/ai/sessions', {
        course_id: courseId,
        section_id: sectionId,
        title: '新会话',
      });
      const s = res.data?.data;
      if (s) {
        setSessions(prev => [s, ...prev]);
        setCurrentSessionId(s.id);
      }
    } catch {
      toast.error('创建会话失败');
    }
  };

  const renameSession = async (sid: string, title: string) => {
    try {
      await api.put(`/ai/sessions/${sid}`, { title });
      setSessions(prev => prev.map(s => s.id === sid ? { ...s, title } : s));
      setEditingTitle(null);
    } catch {
      toast.error('重命名失败');
    }
  };

  const deleteSession = async (sid: string) => {
    try {
      await api.delete(`/ai/sessions/${sid}`);
      setSessions(prev => prev.filter(s => s.id !== sid));
      if (currentSessionId === sid) {
        const remaining = sessions.filter(s => s.id !== sid);
        setCurrentSessionId(remaining.length > 0 ? remaining[0].id : null);
        setMessages([]);
      }
    } catch {
      toast.error('删除失败');
    }
  };

  // ── 投票 ──
  const handleVote = async (msgId: string, vote: 'up' | 'down') => {
    try {
      const res = await api.post(`/ai/messages/${msgId}/vote`, { vote });
      const { upvotes, downvotes } = res.data?.data || {};
      setMessages(prev => prev.map(m =>
        m.id === msgId ? { ...m, upvotes, downvotes } : m
      ));
    } catch { /* ignore */ }
  };

  // 加载详情
  const loadDetail = async (qid: string) => {
    setSelectedHistory(qid);
    try {
      const res = await api.get(`/qa/questions/${qid}`);
      setDetailData(res.data?.data);
    } catch { /* ignore */ }
  };

  // ── AI 聊天：发送消息 ──
  const handleSendMessage = async () => {
    const textToSend = question.trim();
    if (!textToSend) return;

    let sid = currentSessionId;
    // 如果没有会话，先创建一个
    if (!sid) {
      try {
        const res = await api.post('/ai/sessions', {
          course_id: courseId,
          section_id: sectionId,
          title: '新会话',
        });
        sid = res.data?.data?.id;
        if (sid) {
          setSessions(prev => [res.data.data, ...prev]);
          setCurrentSessionId(sid);
        }
      } catch {
        toast.error('创建会话失败');
        return;
      }
    }

    setLoading(true);
    setQuestion('');
    setQuotedText('');

    // 乐观添加用户消息
    const tempUserMsg: ChatMessage = {
      id: 'temp-' + Date.now(),
      role: 'user',
      content: textToSend,
      quoted_text: quotedText || undefined,
      created_at: new Date().toISOString(),
    };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      const res = await api.post(`/ai/sessions/${sid}/messages`, {
        content: textToSend,
        quoted_text: quotedText || '',
        section_id: sectionId,
      }, { timeout: 120000 });

      const data = res.data?.data;
      // 替换临时用户消息 + 添加 AI 回复
      setMessages(prev => {
        const filtered = prev.filter(m => m.id !== tempUserMsg.id);
        return [
          ...filtered,
          data.user_message,
          data.assistant_message,
        ];
      });

      // 刷新会话列表（更新时间）
      const slRes = await api.get('/ai/sessions', { params: { course_id: courseId } });
      setSessions(slRes.data?.data || []);
    } catch {
      toast.error('AI 回复失败');
      setMessages(prev => prev.filter(m => m.id !== tempUserMsg.id));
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
      const hRes = await api.get('/qa/questions', { params: { section_id: sectionId, size: '50' } });
      setHistory(hRes.data?.data || []);
    } catch {
      toast.error('提交失败');
    }
    setLoading(false);
  };

  const handleBack = () => {
    setSelectedHistory(null);
    setDetailData(null);
  };

  if (!open) return null;

  const statusIcon = (status: string) => {
    if (status === 'resolved') return <CheckCircle2 className="h-3 w-3 text-green-600" />;
    if (status === 'answered') return <MessageCircle className="h-3 w-3 text-blue-600" />;
    return <Clock className="h-3 w-3 text-muted-foreground" />;
  };

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />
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
                      <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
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
          // ── 提问主界面 ──
          <>
            {/* Tab 切换 */}
            <div className="flex-shrink-0 border-b">
              <div className="flex">
                <button
                  className={`flex-1 py-2.5 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${tab === 'ai' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground hover:text-foreground'}`}
                  onClick={() => setTab('ai')}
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
            </div>

            {tab === 'ai' ? (
              // ══════════════ AI 聊天模式 ══════════════
              <div className="flex-1 flex flex-col min-h-0">
                {/* 会话选择 + 搜索栏 */}
                <div className="flex-shrink-0 border-b">
                  <div className="flex items-center gap-2 px-3 py-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                      <Input
                        className="h-7 pl-7 text-xs"
                        placeholder="搜索会话标题或问题内容..."
                        value={sessionSearch}
                        onChange={(e) => { setSessionSearch(e.target.value); setSessionsVisibleCount(4); }}
                      />
                    </div>
                    <Button variant="ghost" size="icon" className="h-7 w-7 flex-shrink-0" onClick={createSession} title="新建会话">
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  {/* 会话列表 */}
                  {!sessionsLoading && sessions.length > 0 && (
                    <div className="px-3 pb-2">
                      <div className="space-y-0.5">
                        {sessions.slice(0, sessionsVisibleCount).map(s => (
                          <div key={s.id}
                            className={`group flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer transition-colors ${
                              s.id === currentSessionId
                                ? 'bg-primary/10 text-primary'
                                : 'hover:bg-muted'
                            }`}
                            onClick={() => setCurrentSessionId(s.id)}
                          >
                            {editingTitle === s.id ? (
                              <div className="flex items-center gap-1 flex-1" onClick={e => e.stopPropagation()}>
                                <Input className="h-6 text-xs flex-1" value={editTitleValue}
                                  onChange={e => setEditTitleValue(e.target.value)}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter') renameSession(s.id, editTitleValue);
                                    if (e.key === 'Escape') setEditingTitle(null);
                                  }}
                                  autoFocus />
                                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => renameSession(s.id, editTitleValue)}>
                                  <Check className="h-3 w-3" />
                                </Button>
                              </div>
                            ) : (
                              <>
                                <Bot className={`h-3 w-3 flex-shrink-0 ${s.id === currentSessionId ? 'text-primary' : 'text-muted-foreground'}`} />
                                <span className="flex-1 text-xs truncate">{s.title}</span>
                                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button variant="ghost" size="icon" className="h-5 w-5"
                                    onClick={e => { e.stopPropagation(); setEditingTitle(s.id); setEditTitleValue(s.title); }}>
                                    <Edit3 className="h-2.5 w-2.5" />
                                  </Button>
                                  <Button variant="ghost" size="icon" className="h-5 w-5 text-destructive"
                                    onClick={e => { e.stopPropagation(); deleteSession(s.id); }}>
                                    <Trash2 className="h-2.5 w-2.5" />
                                  </Button>
                                </div>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                      {sessions.length > sessionsVisibleCount && (
                        <button
                          className="w-full text-xs text-muted-foreground hover:text-foreground py-1 mt-1 text-center"
                          onClick={() => setSessionsVisibleCount(prev => prev === 4 ? 7 : prev + 7)}
                        >
                          {sessionsVisibleCount === 4 ? '展开更多...' : `显示更多 (${sessions.length - sessionsVisibleCount} 条剩余)`}
                        </button>
                      )}
                    </div>
                  )}
                  {!sessionsLoading && sessions.length === 0 && !sessionSearch && (
                    <div className="px-3 pb-2">
                      <p className="text-[10px] text-muted-foreground text-center py-2">暂无会话，发送消息自动创建</p>
                    </div>
                  )}
                  {!sessionsLoading && sessions.length === 0 && sessionSearch && (
                    <div className="px-3 pb-2">
                      <p className="text-[10px] text-muted-foreground text-center py-2">未找到匹配的会话</p>
                    </div>
                  )}
                </div>

                {/* 消息列表 */}
                <div className="flex-1 min-h-0">
                <ScrollArea className="h-full">
                  <div className="p-3 space-y-3">
                    {messages.length === 0 && !loading && (
                      <div className="text-center py-8 text-muted-foreground">
                        <Bot className="h-8 w-8 mx-auto mb-2 opacity-30" />
                        <p className="text-xs">开始与 AI 对话，基于课程内容答疑</p>
                      </div>
                    )}
                    {messages.map((msg) => (
                      <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
                          msg.role === 'user'
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted'
                        }`}>
                          {msg.quoted_text && (
                            <div className="text-[10px] opacity-60 italic mb-1 border-l-2 border-current/30 pl-2">
                              "{msg.quoted_text.length > 100 ? msg.quoted_text.slice(0, 100) + '...' : msg.quoted_text}"
                            </div>
                          )}
                          {msg.role === 'assistant' ? (
                            <>
                            <div className="prose prose-sm max-w-none dark:prose-invert
                              [&_pre]:bg-background [&_pre]:rounded [&_pre]:p-2 [&_pre]:text-xs [&_pre]:overflow-x-auto
                              [&_code]:bg-background [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[11px]
                              [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4
                              [&_p]:mb-1 [&_p:last-child]:mb-0
                            ">
                              <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                                {msg.content}
                              </ReactMarkdown>
                            </div>
                            {/* 投票按钮 */}
                            <div className="flex items-center gap-1 mt-2 pt-1 border-t border-border/50">
                              <button
                                className="flex items-center gap-0.5 text-[10px] text-muted-foreground hover:text-green-600 transition-colors"
                                onClick={() => handleVote(msg.id, 'up')}
                              >
                                <ThumbsUp className="h-3 w-3" />
                                {msg.upvotes || 0}
                              </button>
                              <button
                                className="flex items-center gap-0.5 text-[10px] text-muted-foreground hover:text-red-500 transition-colors ml-2"
                                onClick={() => handleVote(msg.id, 'down')}
                              >
                                <ThumbsDown className="h-3 w-3" />
                                {msg.downvotes || 0}
                              </button>
                            </div>
                            </>
                          ) : (
                            <p className="whitespace-pre-wrap">{msg.content}</p>
                          )}
                          <p className={`text-[10px] mt-1 ${msg.role === 'user' ? 'text-primary-foreground/60' : 'text-muted-foreground'}`}>
                            {formatTime(msg.created_at)}
                          </p>
                        </div>
                      </div>
                    ))}
                    {loading && (
                      <div className="flex justify-start">
                        <div className="bg-muted rounded-xl px-4 py-3">
                          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>
                </div>

                {/* 输入区 */}
                <div className="flex-shrink-0 border-t p-3 space-y-2">
                  {quotedText && (
                    <div className="relative text-xs bg-muted/50 border rounded-md p-2 text-muted-foreground italic">
                      <button className="absolute top-1 right-1 p-0.5 hover:bg-muted rounded" onClick={() => setQuotedText('')}>
                        <X className="h-3 w-3" />
                      </button>
                      "{quotedText.length > 150 ? quotedText.slice(0, 150) + '...' : quotedText}"
                    </div>
                  )}
                  <div className="flex gap-2">
                    <Textarea
                      ref={inputRef}
                      placeholder="输入问题，继续对话..."
                      className="min-h-[40px] max-h-[120px] text-sm resize-none flex-1"
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey && (e.metaKey || e.ctrlKey)) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                      rows={1}
                    />
                    <Button
                      size="icon"
                      className="h-10 w-10 flex-shrink-0"
                      disabled={loading || !question.trim()}
                      onClick={handleSendMessage}
                    >
                      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </Button>
                  </div>
                  <p className="text-[10px] text-muted-foreground text-center">
                    AI 回答基于课程内容 · Shift+Enter 换行 · ⌘+Enter 发送
                  </p>
                </div>
              </div>
            ) : (
              // ══════════════ 教师提问模式 ══════════════
              <div className="flex-1 flex flex-col min-h-0">
                <div className="flex-shrink-0 border-b">
                  <div className="p-3 space-y-2">
                    {quotedText && (
                      <div className="relative text-xs bg-muted/50 border rounded-md p-2 text-muted-foreground italic">
                        <button className="absolute top-1 right-1 p-0.5 hover:bg-muted rounded" onClick={() => setQuotedText('')}>
                          <X className="h-3 w-3" />
                        </button>
                        "{quotedText.length > 150 ? quotedText.slice(0, 150) + '...' : quotedText}"
                      </div>
                    )}
                    <Textarea
                      ref={inputRef}
                      placeholder="向教师提问..."
                      className="min-h-[80px] text-sm resize-none"
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                          handleAskTeacher();
                        }
                      }}
                    />
                    <Button className="w-full" size="sm" disabled={loading || !question.trim()} onClick={handleAskTeacher}>
                      {loading ? (
                        <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="mr-2 h-3.5 w-3.5" />
                      )}
                      提交问题
                    </Button>
                  </div>
                </div>

                <div className="flex-1 min-h-0">
                <ScrollArea className="h-full">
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
                          <div key={item.id} className="flex items-start gap-2 p-2 rounded-md hover:bg-muted cursor-pointer transition-colors"
                            onClick={() => loadDetail(item.id)}>
                            <div className="mt-0.5">
                              {item.type === 'ai' ? <Bot className="h-3.5 w-3.5 text-primary" /> : statusIcon(item.status)}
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
            )}
          </>
        )}
      </div>
    </>
  );
}
