// 知识图谱视图页面 — 支持 AI 生成 + 表格查看/编辑
import { useState } from 'react';
import { ArrowLeft, Sparkles, Loader2, Code, Table, Check, X, Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '../components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select';
import { ScrollArea } from '../components/ui/scroll-area';
import { Separator } from '../components/ui/separator';
import { KnowledgeGraph } from '../components/KnowledgeGraph';
import { toast } from 'sonner';
import api from '../services/api';
import type { KnowledgeNode } from '../lib/types';

interface KnowledgeGraphViewProps {
  courseId: string;
  nodes: KnowledgeNode[];
  edges?: { source: string; target: string; relation?: string; id?: string }[];
  userRole?: string;
  onGenerate?: () => Promise<void>;
  generating?: boolean;
  onNodeClick?: (nodeId: string) => void;
  onDataChange?: () => void;
  onBack: () => void;
}

const TYPE_LABEL: Record<string, string> = {
  concept: '概念', theorem: '定理', method: '方法', application: '应用',
};
const REL_LABEL: Record<string, string> = {
  '先修于': '先修于', '包含': '包含', '用于': '用于', '相关': '相关',
};
const ALL_TYPES = ['concept', 'theorem', 'method', 'application'];
const ALL_RELS = ['先修于', '包含', '用于', '相关'];
const ALL_DIFFS = ['beginner', 'intermediate', 'advanced'];
const DIFF_LABEL: Record<string, string> = {
  beginner: '入门', intermediate: '中级', advanced: '高级',
};

interface EditNode { id: string; name: string; type: string; difficulty: string; description: string; chapterIndex: number; sectionIndex: number; }
interface EditEdge { id: string; source: string; target: string; relation: string; }

export function KnowledgeGraphView({
  courseId, nodes, edges, userRole, onGenerate, generating, onNodeClick, onDataChange, onBack,
}: KnowledgeGraphViewProps) {
  const { t } = useTranslation();
  const isAdmin = userRole === 'admin';
  const canEdit = userRole === 'teacher' || userRole === 'admin';

  // JSON 源码（仅管理员）
  const [jsonOpen, setJsonOpen] = useState(false);
  const [jsonText, setJsonText] = useState('');
  const [jsonSaving, setJsonSaving] = useState(false);

  // 表格编辑器
  const [tableOpen, setTableOpen] = useState(false);
  const [editNodes, setEditNodes] = useState<EditNode[]>([]);
  const [editEdges, setEditEdges] = useState<EditEdge[]>([]);
  const [tableSaving, setTableSaving] = useState(false);

  const openTable = () => {
    setEditNodes(nodes.map(n => ({
      id: n.id,
      name: n.name,
      type: n.type || 'concept',
      difficulty: (n as any).difficulty || 'intermediate',
      description: n.description || '',
      chapterIndex: (n as any).chapterIndex ?? 0,
      sectionIndex: (n as any).sectionIndex ?? 0,
    })));
    setEditEdges((edges || []).map((e, i) => ({
      id: (e as any).id || `e${i}`,
      source: e.source,
      target: e.target,
      relation: e.relation || '先修于',
    })));
    setTableOpen(true);
  };

  const addNode = () => {
    const ids = editNodes.map(n => n.id.replace('kg',''));
    const maxId = Math.max(0, ...ids.map(s => parseInt(s)||0));
    setEditNodes([...editNodes, {
      id: `kg${maxId + 1}`, name: '', type: 'concept',
      difficulty: 'intermediate', description: '', chapterIndex: 0, sectionIndex: 0,
    }]);
  };

  const addEdge = () => {
    setEditEdges([...editEdges, { id: `e${editEdges.length}`, source: '', target: '', relation: '先修于' }]);
  };

  const saveTable = async () => {
    // 校验
    if (editNodes.some(n => !n.name.trim())) { toast.error('节点名称不能为空'); return; }
    for (const e of editEdges) {
      if (!e.source || !e.target) { toast.error('边的源和目标不能为空'); return; }
      if (!editNodes.find(n => n.id === e.source)) { toast.error(`边的源节点 ${e.source} 不存在`); return; }
      if (!editNodes.find(n => n.id === e.target)) { toast.error(`边的目标节点 ${e.target} 不存在`); return; }
    }

    setTableSaving(true);
    try {
      await api.put(`/courses/${courseId}/knowledge-graph`, {
        nodes: editNodes, edges: editEdges,
      });
      toast.success(`已保存：${editNodes.length} 个知识点，${editEdges.length} 条关系`);
      setTableOpen(false);
      onDataChange?.();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || '保存失败');
    }
    setTableSaving(false);
  };

  const openJsonEditor = () => {
    const data = { nodes, edges };
    setJsonText(JSON.stringify(data, null, 2));
    setJsonOpen(true);
  };

  const handleJsonSave = async () => {
    try {
      JSON.parse(jsonText);
      setJsonSaving(true);
      await api.put(`/courses/${courseId}/knowledge-graph`, JSON.parse(jsonText));
      toast.success('知识图谱已更新');
      setJsonOpen(false);
      onDataChange?.();
    } catch (e: any) {
      if (e instanceof SyntaxError) {
        toast.error('JSON 格式错误，请检查语法');
      } else {
        toast.error(e?.response?.data?.message || '保存失败');
      }
    }
    setJsonSaving(false);
  };

  const nodeList = editNodes.map(n => n.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" /> 返回课程
        </Button>
        <div className="flex gap-2">
          {canEdit && nodes.length > 0 && (
            <Button variant="outline" size="sm" onClick={openTable}>
              <Table className="mr-1.5 h-3.5 w-3.5" /> 查看表格
            </Button>
          )}
          {isAdmin && nodes.length > 0 && (
            <Button variant="outline" size="sm" onClick={openJsonEditor}>
              <Code className="mr-1.5 h-3.5 w-3.5" /> JSON 源码
            </Button>
          )}
          {canEdit && onGenerate && (
            <Button variant="outline" size="sm" onClick={onGenerate} disabled={generating}>
              {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
              {generating ? 'AI 生成中...' : 'AI 生成'}
            </Button>
          )}
        </div>
      </div>

      <div>
        <h1 className="text-3xl mb-2">{t("knowledgeGraph.title")}</h1>
        <p className="text-muted-foreground">
          {nodes.length > 0
            ? `共 ${nodes.length} 个知识点，${edges?.length || 0} 条关系`
            : '点击"AI 生成"自动分析课程内容构建知识图谱'}
        </p>
      </div>

      <KnowledgeGraph nodes={nodes} edges={edges} onNodeClick={onNodeClick} />

      {/* ─── 表格编辑弹窗 ─── */}
      <Dialog open={tableOpen} onOpenChange={setTableOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Table className="h-4 w-4" /> 知识图谱数据表格
            </DialogTitle>
            <DialogDescription>
              直接编辑知识点和关系的表格，保存后重新生成知识图谱
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="nodes" className="flex-1 flex flex-col min-h-0">
            <TabsList>
              <TabsTrigger value="nodes">知识点 ({editNodes.length})</TabsTrigger>
              <TabsTrigger value="edges">关系 ({editEdges.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="nodes" className="flex-1 min-h-0 mt-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted-foreground">
                  双击单元格编辑 · 每行一个知识点
                </span>
                <Button variant="outline" size="sm" onClick={addNode}>
                  <Plus className="mr-1 h-3 w-3" /> 添加知识点
                </Button>
              </div>
              <ScrollArea className="h-[420px] border rounded-lg">
                <table className="w-full text-xs">
                  <thead className="bg-muted sticky top-0 z-10">
                    <tr>
                      <th className="px-2 py-2 text-left w-[80px]">ID</th>
                      <th className="px-2 py-2 text-left min-w-[120px]">名称 *</th>
                      <th className="px-2 py-2 text-left w-[80px]">类型</th>
                      <th className="px-2 py-2 text-left w-[70px]">难度</th>
                      <th className="px-2 py-2 text-left min-w-[160px]">描述</th>
                      <th className="px-2 py-2 text-left w-[50px]">章</th>
                      <th className="px-2 py-2 text-left w-[40px]">节</th>
                      <th className="px-2 py-2 w-[36px]"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {editNodes.map((n, i) => (
                      <tr key={n.id} className="border-t hover:bg-muted/50">
                        <td className="px-2 py-1.5 font-mono text-muted-foreground">{n.id}</td>
                        <td className="px-2 py-1.5">
                          <Input className="h-7 text-xs border-0 bg-transparent px-1 focus:bg-background"
                            value={n.name} placeholder="知识点名称"
                            onChange={e => {
                              const next = [...editNodes]; next[i] = { ...n, name: e.target.value };
                              setEditNodes(next);
                            }} />
                        </td>
                        <td className="px-2 py-1.5">
                          <Select value={n.type} onValueChange={v => {
                            const next = [...editNodes]; next[i] = { ...n, type: v }; setEditNodes(next);
                          }}>
                            <SelectTrigger className="h-7 text-xs border-0"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {ALL_TYPES.map(t => <SelectItem key={t} value={t}>{TYPE_LABEL[t]}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="px-2 py-1.5">
                          <Select value={n.difficulty} onValueChange={v => {
                            const next = [...editNodes]; next[i] = { ...n, difficulty: v }; setEditNodes(next);
                          }}>
                            <SelectTrigger className="h-7 text-xs border-0"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {ALL_DIFFS.map(d => <SelectItem key={d} value={d}>{DIFF_LABEL[d]}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="px-2 py-1.5">
                          <Input className="h-7 text-xs border-0 bg-transparent px-1 focus:bg-background"
                            value={n.description} placeholder="一句话描述"
                            onChange={e => {
                              const next = [...editNodes]; next[i] = { ...n, description: e.target.value };
                              setEditNodes(next);
                            }} />
                        </td>
                        <td className="px-2 py-1.5">
                          <Input className="h-7 w-12 text-xs border-0 bg-transparent px-1 focus:bg-background text-center"
                            type="number" min={0} value={n.chapterIndex}
                            onChange={e => {
                              const next = [...editNodes]; next[i] = { ...n, chapterIndex: parseInt(e.target.value)||0 };
                              setEditNodes(next);
                            }} />
                        </td>
                        <td className="px-2 py-1.5">
                          <Input className="h-7 w-10 text-xs border-0 bg-transparent px-1 focus:bg-background text-center"
                            type="number" min={0} value={n.sectionIndex}
                            onChange={e => {
                              const next = [...editNodes]; next[i] = { ...n, sectionIndex: parseInt(e.target.value)||0 };
                              setEditNodes(next);
                            }} />
                        </td>
                        <td className="px-1 py-1.5 text-center">
                          <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive"
                            onClick={() => setEditNodes(prev => prev.filter((_, j) => j !== i))}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="edges" className="flex-1 min-h-0 mt-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted-foreground">
                  源→目标：使用上方知识点表格中的 ID
                </span>
                <Button variant="outline" size="sm" onClick={addEdge}>
                  <Plus className="mr-1 h-3 w-3" /> 添加关系
                </Button>
              </div>
              <ScrollArea className="h-[420px] border rounded-lg">
                <table className="w-full text-xs">
                  <thead className="bg-muted sticky top-0 z-10">
                    <tr>
                      <th className="px-2 py-2 text-left w-[80px]">ID</th>
                      <th className="px-2 py-2 text-left min-w-[100px]">源节点 *</th>
                      <th className="px-2 py-2 text-left min-w-[100px]">目标节点 *</th>
                      <th className="px-2 py-2 text-left w-[90px]">关系类型</th>
                      <th className="px-2 py-2 w-[36px]"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {editEdges.map((e, i) => (
                      <tr key={e.id} className="border-t hover:bg-muted/50">
                        <td className="px-2 py-1.5 font-mono text-muted-foreground">{e.id}</td>
                        <td className="px-2 py-1.5">
                          <Select value={e.source || '__'} onValueChange={v => {
                            const next = [...editEdges]; next[i] = { ...e, source: v }; setEditEdges(next);
                          }}>
                            <SelectTrigger className="h-7 text-xs border-0"><SelectValue placeholder="选择源" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__" disabled>选择源节点</SelectItem>
                              {nodeList.map(n => <SelectItem key={n} value={n}>{n}: {editNodes.find(x=>x.id===n)?.name}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="px-2 py-1.5">
                          <Select value={e.target || '__'} onValueChange={v => {
                            const next = [...editEdges]; next[i] = { ...e, target: v }; setEditEdges(next);
                          }}>
                            <SelectTrigger className="h-7 text-xs border-0"><SelectValue placeholder="选择目标" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__" disabled>选择目标节点</SelectItem>
                              {nodeList.map(n => <SelectItem key={n} value={n}>{n}: {editNodes.find(x=>x.id===n)?.name}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="px-2 py-1.5">
                          <Select value={e.relation} onValueChange={v => {
                            const next = [...editEdges]; next[i] = { ...e, relation: v }; setEditEdges(next);
                          }}>
                            <SelectTrigger className="h-7 text-xs border-0"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {ALL_RELS.map(r => <SelectItem key={r} value={r}>{REL_LABEL[r]}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="px-1 py-1.5 text-center">
                          <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive"
                            onClick={() => setEditEdges(prev => prev.filter((_, j) => j !== i))}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ScrollArea>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end gap-2 pt-3 border-t mt-2">
            <Button variant="outline" onClick={() => setTableOpen(false)}>
              <X className="mr-1 h-3.5 w-3.5" /> 取消
            </Button>
            <Button onClick={saveTable} disabled={tableSaving}>
              {tableSaving ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Check className="mr-1 h-3.5 w-3.5" />}
              保存到后台
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* JSON 编辑弹窗（仅管理员） */}
      {isAdmin && (
        <Dialog open={jsonOpen} onOpenChange={setJsonOpen}>
          <DialogContent className="max-w-3xl max-h-[85vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Code className="h-4 w-4" /> 编辑知识图谱 JSON 源码
              </DialogTitle>
              <DialogDescription>
                节点格式：{`{id, name, type, difficulty, description, chapterIndex, sectionIndex}`}
              </DialogDescription>
            </DialogHeader>
            <Textarea
              className="min-h-[400px] font-mono text-xs leading-relaxed"
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              placeholder='{"nodes":[...],"edges":[...]}'
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setJsonOpen(false)}>
                <X className="mr-1 h-3.5 w-3.5" /> 取消
              </Button>
              <Button onClick={handleJsonSave} disabled={jsonSaving}>
                {jsonSaving ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Check className="mr-1 h-3.5 w-3.5" />}
                保存
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
