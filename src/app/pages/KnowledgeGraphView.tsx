// 知识图谱视图页面 — 支持 AI 生成 + JSON 源码编辑
import { useState } from 'react';
import { ArrowLeft, Sparkles, Loader2, Code, Check, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '../components/ui/dialog';
import { KnowledgeGraph } from '../components/KnowledgeGraph';
import { toast } from 'sonner';
import api from '../services/api';
import type { KnowledgeNode } from '../lib/types';

interface KnowledgeGraphViewProps {
  courseId: string;
  nodes: KnowledgeNode[];
  edges?: { source: string; target: string; relation?: string }[];
  userRole?: string;
  onGenerate?: () => Promise<void>;
  generating?: boolean;
  onNodeClick?: (nodeId: string) => void;
  onDataChange?: () => void;
  onBack: () => void;
}

export function KnowledgeGraphView({
  courseId, nodes, edges, userRole, onGenerate, generating, onNodeClick, onDataChange, onBack,
}: KnowledgeGraphViewProps) {
  const { t } = useTranslation();
  const canEdit = userRole === 'teacher' || userRole === 'admin';
  const [jsonOpen, setJsonOpen] = useState(false);
  const [jsonText, setJsonText] = useState('');
  const [jsonSaving, setJsonSaving] = useState(false);

  const openEditor = () => {
    const data = { nodes, edges };
    setJsonText(JSON.stringify(data, null, 2));
    setJsonOpen(true);
  };

  const handleSave = async () => {
    try {
      const parsed = JSON.parse(jsonText);
      setJsonSaving(true);
      await api.put(`/courses/${courseId}/knowledge-graph`, parsed);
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          返回课程
        </Button>
        <div className="flex gap-2">
          {canEdit && nodes.length > 0 && (
            <Button variant="outline" size="sm" onClick={openEditor}>
              <Code className="mr-1.5 h-3.5 w-3.5" />
              JSON 源码
            </Button>
          )}
          {canEdit && onGenerate && (
            <Button variant="outline" size="sm" onClick={onGenerate} disabled={generating}>
              {generating ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="mr-2 h-4 w-4" />
              )}
              {generating ? 'AI 生成中...' : 'AI 生成'}
            </Button>
          )}
        </div>
      </div>

      <div>
        <h1 className="text-3xl mb-2">{t("knowledgeGraph.title")}</h1>
        <p className="text-muted-foreground">
          {nodes.length > 0
            ? `共 ${nodes.length} 个知识点，${edges?.length || 0} 条关系 · 圆形节点可拖拽`
            : '点击"AI 生成"自动分析课程内容构建知识图谱'}
        </p>
      </div>

      <KnowledgeGraph nodes={nodes} edges={edges} onNodeClick={onNodeClick} />

      {/* JSON 编辑弹窗 */}
      <Dialog open={jsonOpen} onOpenChange={setJsonOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Code className="h-4 w-4" />
              编辑知识图谱 JSON 源码
            </DialogTitle>
            <DialogDescription>
              修改节点和边后点击保存。节点格式：{`{id, name, type, difficulty, description, chapterIndex, sectionIndex}`}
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
            <Button onClick={handleSave} disabled={jsonSaving}>
              {jsonSaving ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Check className="mr-1 h-3.5 w-3.5" />}
              保存
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
