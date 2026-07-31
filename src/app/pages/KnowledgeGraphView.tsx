// 知识图谱视图页面

import { ArrowLeft, Sparkles, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/button';
import { KnowledgeGraph } from '../components/KnowledgeGraph';
import type { KnowledgeNode } from '../lib/types';

interface KnowledgeGraphViewProps {
  courseId: string;
  nodes: KnowledgeNode[];
  edges?: { source: string; target: string }[];
  userRole?: string;
  onGenerate?: () => Promise<void>;
  generating?: boolean;
  onNodeClick?: (nodeId: string) => void;
  onBack: () => void;
}

export function KnowledgeGraphView({
  courseId, nodes, edges, userRole, onGenerate, generating, onNodeClick, onBack,
}: KnowledgeGraphViewProps) {
  const { t } = useTranslation();
  const canGenerate = userRole === 'teacher' || userRole === 'admin';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          返回课程
        </Button>
        {canGenerate && onGenerate && (
          <Button variant="outline" size="sm" onClick={onGenerate} disabled={generating}>
            {generating ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="mr-2 h-4 w-4" />
            )}
            {generating ? 'AI 生成中...' : 'AI 生成知识图谱'}
          </Button>
        )}
      </div>

      <div>
        <h1 className="text-3xl mb-2">{t("knowledgeGraph.title")}</h1>
        <p className="text-muted-foreground">
          {nodes.length > 0
            ? `共 ${nodes.length} 个知识点，${edges?.length || 0} 条关联`
            : '可视化展示课程知识点之间的关系和学习路径。教师可点击"AI 生成"自动分析课程内容构建图谱。'}
        </p>
      </div>

      <KnowledgeGraph nodes={nodes} edges={edges} onNodeClick={onNodeClick} />
    </div>
  );
}
