// 知识图谱视图页面

import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/button';
import { KnowledgeGraph } from '../components/KnowledgeGraph';
import type { KnowledgeNode } from '../lib/types';

interface KnowledgeGraphViewProps {
  courseId: string;
  nodes: KnowledgeNode[];
  onBack: () => void;
}

export function KnowledgeGraphView({ courseId, nodes, onBack }: KnowledgeGraphViewProps) {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          返回课程
        </Button>
      </div>
      
      <div>
        <h1 className="text-3xl mb-2">{t("knowledgeGraph.title")}</h1>
        <p className="text-muted-foreground">
          可视化展示课程知识点之间的关系和学习路径
        </p>
      </div>

      <KnowledgeGraph nodes={nodes} />
    </div>
  );
}
