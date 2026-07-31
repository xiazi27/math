// 知识图谱视图 — AI生成 + 表格编辑 + JSON源码
import { useState } from 'react';
import { ArrowLeft, Sparkles, Loader2, Code, Table, Check, X, Plus, Trash2, ChevronsUpDown, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '../components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select';
import {
  Popover, PopoverContent, PopoverTrigger,
} from '../components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '../components/ui/command';
import { ScrollArea } from '../components/ui/scroll-area';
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
const ALL_TYPES = ['concept', 'theorem', 'method', 'application'];
const ALL_RELS = ['先修于', '包含', '用于', '相关'];
const ALL_DIFFS = ['beginner', 'intermediate', 'advanced'];
const DIFF_LABEL: Record<string, string> = {
  beginner: '入门', intermediate: '中级', advanced: '高级',
};

interface EditNode { id: string; name: string; type: string; difficulty: string; description: string; chapterIndex: number; sectionIndex: number; }
interface EditEdge { id: string; source: string; target: string; relation: string; }

// 可搜索的节点选择器
function NodePicker({
  value, onChange, nodes, placeholder,
}: { value: string; onChange: (v: string) => void; nodes: EditNode[]; placeholder: string }) {
  const [open, setOpen] = useState(false);
  const current = nodes.find(n => n.id === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" role="combobox"
          className="h-7 text-xs w-full justify-between font-normal bg-transparent border-0 hover:bg-muted">
          <span className={current ? '' : 'text-muted-foreground/50'}>
            {current ? `${current.id}: ${current.name}` : placeholder}
          </span>
          <ChevronsUpDown className="ml-1 h-3 w-3 flex-shrink-0 opacity-40" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[260px] p-0" align="start">
        <Command shouldFilter={false}>
          <div className="flex items-center border-b px-2">
            <Search className="mr-1 h-3.5 w-3.5 flex-shrink-0 opacity-40" />
            <input
              className="flex h-8 w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground/50"
              placeholder="搜索知识点..."
              onChange={(e) => {
                const val = e.target.value.toLowerCase();
                const parent = (e.target as HTMLElement).closest('[cmdk-root]');
                if (parent) {
                  const items = parent.querySelectorAll('[cmdk-item]');
                  items.forEach((item: any) => {
                    const text = (item.textContent || '').toLowerCase();
                    (item as HTMLElement).style.display = text.includes(val) ? '' : 'none';
                  });
                }
              }}
            />
          </div>
          <CommandList>
            <CommandEmpty className="py-3 text-xs text-center">无匹配节点</CommandEmpty>
            <CommandGroup>
              {nodes.map(n => (
                <CommandItem key={n.id} value={n.id}
                  className="text-xs cursor-pointer"
                  onSelect={() => { onChange(n.id); setOpen(false); }}>
                  <span className="font-mono text-muted-foreground mr-1.5 flex-shrink-0">{n.id}</span>
                  <span className="truncate">{n.name}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export function KnowledgeGraphView({
  courseId, nodes, edges, userRole, onGenerate, generating, onNodeClick, onDataChange, onBack,
}: KnowledgeGraphViewProps) {
  const { t } = useTranslation();
  const isAdmin = userRole === 'admin';
  const canEdit = userRole === 'teacher' || userRole === 'admin';

  // JSON
  const [jsonOpen, setJsonOpen] = useState(false);
  const [jsonText, setJsonText] = useState('');
  const [jsonSaving, setJsonSaving] = useState(false);

  // 表格
  const [tableOpen, setTableOpen] = useState(false);
  const [editNodes, setEditNodes] = useState<EditNode[]>([]);
  const [editEdges, setEditEdges] = useState<EditEdge[]>([]);
  const [tableSaving, setTableSaving] = useState(false);

  const openTable = () => {
    setEditNodes(nodes.map(n => ({
      id: n.id, name: n.name, type: n.type || 'concept',
      difficulty: (n as any).difficulty || 'intermediate', description: n.description || '',
      chapterIndex: (n as any).chapterIndex ?? 0, sectionIndex: (n as any).sectionIndex ?? 0,
    })));
    setEditEdges((edges || []).map((e, i) => ({
      id: (e as any).id || `e${i}`, source: e.source, target: e.target, relation: e.relation || '先修于',
    })));
    setTableOpen(true);
  };

  const addNode = () => {
    const ids = editNodes.map(n => parseInt(n.id.replace(/\D/g,''))||0);
    setEditNodes([...editNodes, {
      id: `kg${Math.max(0,...ids)+1}`, name: '', type: 'concept', difficulty: 'intermediate',
      description: '', chapterIndex: 0, sectionIndex: 0,
    }]);
  };

  const addEdge = () => {
    setEditEdges([...editEdges, { id: `e${editEdges.length}`, source: '', target: '', relation: '先修于' }]);
  };

  const saveTable = async () => {
    if (editNodes.some(n => !n.name.trim())) { toast.error('节点名称不能为空'); return; }
    for (const e of editEdges) {
      if (!e.source || !e.target) { toast.error('边的源和目标不能为空'); return; }
      if (!editNodes.find(n => n.id === e.source)) { toast.error(`源节点 ${e.source} 不存在`); return; }
      if (!editNodes.find(n => n.id === e.target)) { toast.error(`目标节点 ${e.target} 不存在`); return; }
    }
    setTableSaving(true);
    try {
      await api.put(`/courses/${courseId}/knowledge-graph`, { nodes: editNodes, edges: editEdges });
      toast.success(`已保存：${editNodes.length} 个知识点，${editEdges.length} 条关系`);
      setTableOpen(false); onDataChange?.();
    } catch (e: any) { toast.error(e?.response?.data?.message || '保存失败'); }
    setTableSaving(false);
  };

  const openJsonEditor = () => {
    setJsonText(JSON.stringify({ nodes, edges }, null, 2));
    setJsonOpen(true);
  };

  const handleJsonSave = async () => {
    try {
      JSON.parse(jsonText); setJsonSaving(true);
      await api.put(`/courses/${courseId}/knowledge-graph`, JSON.parse(jsonText));
      toast.success('知识图谱已更新'); setJsonOpen(false); onDataChange?.();
    } catch (e: any) {
      toast.error(e instanceof SyntaxError ? 'JSON 格式错误' : e?.response?.data?.message || '保存失败');
    }
    setJsonSaving(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={onBack}><ArrowLeft className="mr-2 h-4 w-4"/>返回课程</Button>
        <div className="flex gap-2">
          {canEdit && nodes.length > 0 && (
            <Button variant="outline" size="sm" onClick={openTable}>
              <Table className="mr-1.5 h-3.5 w-3.5"/>查看表格
            </Button>
          )}
          {isAdmin && nodes.length > 0 && (
            <Button variant="outline" size="sm" onClick={openJsonEditor}>
              <Code className="mr-1.5 h-3.5 w-3.5"/>JSON 源码
            </Button>
          )}
          {canEdit && onGenerate && (
            <Button variant="outline" size="sm" onClick={onGenerate} disabled={generating}>
              {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Sparkles className="mr-2 h-4 w-4"/>}
              {generating ? 'AI 生成中...' : 'AI 生成'}
            </Button>
          )}
        </div>
      </div>

      <KnowledgeGraph nodes={nodes} edges={edges} onNodeClick={onNodeClick} />

      {/* ─── 表格编辑器 ─── */}
      <Dialog open={tableOpen} onOpenChange={setTableOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Table className="h-4 w-4"/>知识图谱数据表格</DialogTitle>
            <DialogDescription>编辑知识点和关系，点击保存写入数据库并刷新图谱</DialogDescription>
          </DialogHeader>
          <Tabs defaultValue="nodes" className="flex-1 flex flex-col min-h-0">
            <TabsList>
              <TabsTrigger value="nodes">知识点 ({editNodes.length})</TabsTrigger>
              <TabsTrigger value="edges">关系 ({editEdges.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="nodes" className="flex-1 min-h-0 mt-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted-foreground">每行一个知识点</span>
                <Button variant="outline" size="sm" onClick={addNode}><Plus className="mr-1 h-3 w-3"/>添加知识点</Button>
              </div>
              <ScrollArea className="h-[420px] border rounded-lg">
                <table className="w-full text-xs">
                  <thead className="bg-muted sticky top-0 z-10">
                    <tr>
                      <th className="px-2 py-2 text-left w-[70px]">ID</th>
                      <th className="px-2 py-2 text-left min-w-[100px]">名称</th>
                      <th className="px-2 py-2 text-left w-[70px]">类型</th>
                      <th className="px-2 py-2 text-left w-[60px]">难度</th>
                      <th className="px-2 py-2 text-left min-w-[140px]">描述</th>
                      <th className="px-2 py-2 text-left w-[40px]">章</th>
                      <th className="px-2 py-2 text-left w-[36px]">节</th>
                      <th className="px-2 py-2 w-[36px]"/>
                    </tr>
                  </thead>
                  <tbody>
                    {editNodes.map((n, i) => (
                      <tr key={n.id} className="border-t hover:bg-muted/50">
                        <td className="px-2 py-1.5 font-mono text-muted-foreground">{n.id}</td>
                        <td className="px-2 py-1.5">
                          <Input className="h-7 text-xs border-0 bg-transparent px-1 focus:bg-background"
                            value={n.name} placeholder="名称"
                            onChange={e => { const nx=[...editNodes]; nx[i]={...n,name:e.target.value}; setEditNodes(nx); }}/>
                        </td>
                        <td className="px-2 py-1.5">
                          <Select value={n.type} onValueChange={v=>{const nx=[...editNodes];nx[i]={...n,type:v};setEditNodes(nx);}}>
                            <SelectTrigger className="h-7 text-xs border-0"><SelectValue/></SelectTrigger>
                            <SelectContent>{ALL_TYPES.map(t=><SelectItem key={t} value={t}>{TYPE_LABEL[t]}</SelectItem>)}</SelectContent>
                          </Select>
                        </td>
                        <td className="px-2 py-1.5">
                          <Select value={n.difficulty} onValueChange={v=>{const nx=[...editNodes];nx[i]={...n,difficulty:v};setEditNodes(nx);}}>
                            <SelectTrigger className="h-7 text-xs border-0"><SelectValue/></SelectTrigger>
                            <SelectContent>{ALL_DIFFS.map(d=><SelectItem key={d} value={d}>{DIFF_LABEL[d]}</SelectItem>)}</SelectContent>
                          </Select>
                        </td>
                        <td className="px-2 py-1.5">
                          <Input className="h-7 text-xs border-0 bg-transparent px-1 focus:bg-background"
                            value={n.description} placeholder="描述"
                            onChange={e=>{const nx=[...editNodes];nx[i]={...n,description:e.target.value};setEditNodes(nx);}}/>
                        </td>
                        <td className="px-2 py-1.5">
                          <Input className="h-7 w-10 text-xs border-0 bg-transparent px-1 focus:bg-background text-center"
                            type="number" min={0} value={n.chapterIndex}
                            onChange={e=>{const nx=[...editNodes];nx[i]={...n,chapterIndex:parseInt(e.target.value)||0};setEditNodes(nx);}}/>
                        </td>
                        <td className="px-2 py-1.5">
                          <Input className="h-7 w-8 text-xs border-0 bg-transparent px-1 focus:bg-background text-center"
                            type="number" min={0} value={n.sectionIndex}
                            onChange={e=>{const nx=[...editNodes];nx[i]={...n,sectionIndex:parseInt(e.target.value)||0};setEditNodes(nx);}}/>
                        </td>
                        <td className="px-1 py-1.5 text-center">
                          <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive"
                            onClick={()=>setEditNodes(prev=>prev.filter((_,j)=>j!==i))}><Trash2 className="h-3 w-3"/></Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="edges" className="flex-1 min-h-0 mt-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted-foreground">源→目标：使用上方知识点 ID</span>
                <Button variant="outline" size="sm" onClick={addEdge}><Plus className="mr-1 h-3 w-3"/>添加关系</Button>
              </div>
              <ScrollArea className="h-[420px] border rounded-lg">
                <table className="w-full text-xs">
                  <thead className="bg-muted sticky top-0 z-10">
                    <tr>
                      <th className="px-2 py-2 text-left w-[60px]">ID</th>
                      <th className="px-2 py-2 text-left min-w-[160px]">源节点</th>
                      <th className="px-2 py-2 text-left min-w-[160px]">目标节点</th>
                      <th className="px-2 py-2 text-left w-[90px]">关系</th>
                      <th className="px-2 py-2 w-[36px]"/>
                    </tr>
                  </thead>
                  <tbody>
                    {editEdges.map((e, i) => (
                      <tr key={e.id} className="border-t hover:bg-muted/50">
                        <td className="px-2 py-1.5 font-mono text-muted-foreground">{e.id}</td>
                        <td className="px-2 py-1.5">
                          <NodePicker value={e.source} nodes={editNodes} placeholder="选择源节点"
                            onChange={v=>{const nx=[...editEdges];nx[i]={...e,source:v};setEditEdges(nx);}}/>
                        </td>
                        <td className="px-2 py-1.5">
                          <NodePicker value={e.target} nodes={editNodes} placeholder="选择目标节点"
                            onChange={v=>{const nx=[...editEdges];nx[i]={...e,target:v};setEditEdges(nx);}}/>
                        </td>
                        <td className="px-2 py-1.5">
                          <Select value={e.relation} onValueChange={v=>{const nx=[...editEdges];nx[i]={...e,relation:v};setEditEdges(nx);}}>
                            <SelectTrigger className="h-7 text-xs border-0"><SelectValue/></SelectTrigger>
                            <SelectContent>{ALL_RELS.map(r=><SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                          </Select>
                        </td>
                        <td className="px-1 py-1.5 text-center">
                          <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive"
                            onClick={()=>setEditEdges(prev=>prev.filter((_,j)=>j!==i))}><Trash2 className="h-3 w-3"/></Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ScrollArea>
            </TabsContent>
          </Tabs>
          <div className="flex justify-end gap-2 pt-3 border-t mt-2">
            <Button variant="outline" onClick={()=>setTableOpen(false)}><X className="mr-1 h-3.5 w-3.5"/>取消</Button>
            <Button onClick={saveTable} disabled={tableSaving}>
              {tableSaving ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin"/> : <Check className="mr-1 h-3.5 w-3.5"/>}
              保存
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ─── JSON 编辑器（仅管理员） ─── */}
      {isAdmin && (
        <Dialog open={jsonOpen} onOpenChange={setJsonOpen}>
          <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><Code className="h-4 w-4"/>JSON 源码</DialogTitle>
              <DialogDescription>
                直接编辑节点和边的 JSON，保存后写入数据库并刷新图谱
              </DialogDescription>
            </DialogHeader>
            <div className="flex-1 min-h-0">
            <ScrollArea className="h-full max-h-[55vh] border rounded-lg">
              <Textarea
                className="min-h-[400px] font-mono text-xs leading-relaxed border-0 resize-none focus-visible:ring-0"
                value={jsonText}
                onChange={e=>setJsonText(e.target.value)}
                placeholder='{"nodes":[...],"edges":[...]}'
              />
            </ScrollArea>
            </div>
            <div className="flex justify-end gap-2 pt-3">
              <Button variant="outline" onClick={()=>setJsonOpen(false)}><X className="mr-1 h-3.5 w-3.5"/>取消</Button>
              <Button onClick={handleJsonSave} disabled={jsonSaving}>
                {jsonSaving ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin"/> : <Check className="mr-1 h-3.5 w-3.5"/>}
                保存
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
