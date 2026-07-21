// 知识图谱视图页面

import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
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
          {t('knowledgeGraph.backToCourse')}
        </Button>
      </div>

      <div>
        <h1 className="text-3xl mb-2">{t('knowledgeGraph.title')}</h1>
        <p className="text-muted-foreground">
          {t('knowledgeGraph.description')}
        </p>
      </div>

      <KnowledgeGraph nodes={nodes} />
    </div>
  );
}
