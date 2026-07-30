// 知识图谱可视化组件

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { BookOpen, Lightbulb, Calculator, Sparkles, ZoomIn, ZoomOut } from 'lucide-react';
import type { KnowledgeNode } from '../lib/types';

interface KnowledgeGraphProps {
  nodes: KnowledgeNode[];
  edges?: { source: string; target: string }[];
  onNodeClick?: (nodeId: string) => void;
}

export function KnowledgeGraph({ nodes, edges, onNodeClick }: KnowledgeGraphProps) {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedNode, setSelectedNode] = useState<KnowledgeNode | null>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // 节点位置（使用力导向布局的简化版本）
  const [nodePositions, setNodePositions] = useState<Map<string, { x: number; y: number }>>(
    new Map()
  );

  useEffect(() => {
    // 初始化节点位置 - 使用层次布局
    const positions = new Map<string, { x: number; y: number }>();
    const layers = new Map<number, KnowledgeNode[]>();

    // 计算每个节点的层级（基于前置条件数量）
    nodes.forEach((node) => {
      const layer = node.prerequisites.length;
      if (!layers.has(layer)) {
        layers.set(layer, []);
      }
      layers.get(layer)!.push(node);
    });

    // 为每个层级的节点分配位置
    const layerKeys = Array.from(layers.keys()).sort((a, b) => a - b);
    const layerSpacing = 200;
    const nodeSpacing = 150;

    layerKeys.forEach((layerIndex, idx) => {
      const layerNodes = layers.get(layerIndex)!;
      const startX = 400 - (layerNodes.length - 1) * nodeSpacing / 2;
      const y = 100 + idx * layerSpacing;

      layerNodes.forEach((node, nodeIdx) => {
        positions.set(node.id, {
          x: startX + nodeIdx * nodeSpacing,
          y: y,
        });
      });
    });

    setNodePositions(positions);
  }, [nodes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 设置画布大小
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 应用缩放和平移
    ctx.save();
    ctx.translate(offset.x, offset.y);
    ctx.scale(scale, scale);

    // 收集所有边：优先使用 edges prop，其次使用 node.prerequisites
    const allEdges: { source: string; target: string }[] = [];
    if (edges && edges.length > 0) {
      allEdges.push(...edges);
    } else {
      nodes.forEach((node) => {
        node.prerequisites.forEach((prereqId) => {
          allEdges.push({ source: prereqId, target: node.id });
        });
      });
    }

    // 绘制连接线
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    allEdges.forEach((edge) => {
      const sourcePos = nodePositions.get(edge.source);
      const targetPos = nodePositions.get(edge.target);
      if (!sourcePos || !targetPos) return;

      ctx.beginPath();
      ctx.moveTo(sourcePos.x, sourcePos.y);
      ctx.lineTo(targetPos.x, targetPos.y);
      ctx.stroke();

      // 绘制箭头
      const angle = Math.atan2(targetPos.y - sourcePos.y, targetPos.x - sourcePos.x);
      const arrowLength = 15;
      ctx.beginPath();
      ctx.moveTo(targetPos.x, targetPos.y);
      ctx.lineTo(
        targetPos.x - arrowLength * Math.cos(angle - Math.PI / 6),
        targetPos.y - arrowLength * Math.sin(angle - Math.PI / 6)
      );
      ctx.moveTo(targetPos.x, targetPos.y);
      ctx.lineTo(
        targetPos.x - arrowLength * Math.cos(angle + Math.PI / 6),
        targetPos.y - arrowLength * Math.sin(angle + Math.PI / 6)
      );
      ctx.stroke();
    });

    // 绘制节点
    nodes.forEach((node) => {
      const pos = nodePositions.get(node.id);
      if (!pos) return;

      const radius = 40;
      const isSelected = selectedNode?.id === node.id;

      // 节点圆圈 - 根据掌握程度着色
      const mastery = node.masteryLevel || 0;
      if (mastery >= 80) {
        ctx.fillStyle = '#22c55e';
      } else if (mastery >= 60) {
        ctx.fillStyle = '#3b82f6';
      } else if (mastery >= 40) {
        ctx.fillStyle = '#f59e0b';
      } else {
        ctx.fillStyle = '#ef4444';
      }

      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius, 0, 2 * Math.PI);
      ctx.fill();

      // 选中状态的外圈
      if (isSelected) {
        ctx.strokeStyle = '#1e40af';
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      // 节点文字
      ctx.fillStyle = '#ffffff';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // 多行文字处理
      const words = node.name.split('');
      const maxWidth = radius * 1.6;
      let line = '';
      let lines: string[] = [];
      
      for (let i = 0; i < words.length; i++) {
        const testLine = line + words[i];
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && line) {
          lines.push(line);
          line = words[i];
        } else {
          line = testLine;
        }
      }
      lines.push(line);

      lines.forEach((l, i) => {
        ctx.fillText(l, pos.x, pos.y - (lines.length - 1) * 8 + i * 16);
      });

      // 掌握度标签
      if (node.masteryLevel !== undefined) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.font = '10px sans-serif';
        ctx.fillText(`${node.masteryLevel}%`, pos.x, pos.y + radius + 12);
      }
    });

    ctx.restore();
  }, [nodes, nodePositions, selectedNode, scale, offset]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left - offset.x) / scale;
    const y = (e.clientY - rect.top - offset.y) / scale;

    // 检查是否点击了某个节点
    for (const node of nodes) {
      const pos = nodePositions.get(node.id);
      if (!pos) continue;

      const distance = Math.sqrt((x - pos.x) ** 2 + (y - pos.y) ** 2);
      if (distance <= 40) {
        setSelectedNode(node);
        if (onNodeClick) {
          onNodeClick(node.id);
        }
        return;
      }
    }

    setSelectedNode(null);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleZoomIn = () => {
    setScale((s) => Math.min(s + 0.2, 3));
  };

  const handleZoomOut = () => {
    setScale((s) => Math.max(s - 0.2, 0.5));
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'concept':
        return <Lightbulb className="h-4 w-4" />;
      case 'theorem':
        return <BookOpen className="h-4 w-4" />;
      case 'method':
        return <Calculator className="h-4 w-4" />;
      case 'application':
        return <Sparkles className="h-4 w-4" />;
      default:
        return <BookOpen className="h-4 w-4" />;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'concept':
        return t('knowledgeGraph.concept');
      case 'theorem':
        return t('knowledgeGraph.theorem');
      case 'method':
        return t('knowledgeGraph.method');
      case 'application':
        return t('knowledgeGraph.application');
      default:
        return '知识点';
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>知识图谱</CardTitle>
              <CardDescription>可视化展示知识点之间的关系和你的掌握程度</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="icon" onClick={handleZoomIn}>
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={handleZoomOut}>
                <ZoomOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex gap-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="h-4 w-4 rounded-full bg-green-500"></div>
                <span>优秀 (≥80%)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-4 w-4 rounded-full bg-blue-500"></div>
                <span>良好 (60-79%)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-4 w-4 rounded-full bg-amber-500"></div>
                <span>一般 (40-59%)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-4 w-4 rounded-full bg-red-500"></div>
                <span>待提高 (&lt;40%)</span>
              </div>
            </div>

            <canvas
              ref={canvasRef}
              className="w-full border rounded-lg cursor-move"
              style={{ height: '500px' }}
              onClick={handleCanvasClick}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
            />
          </div>
        </CardContent>
      </Card>

      {selectedNode && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              {getTypeIcon(selectedNode.type)}
              <CardTitle>{selectedNode.name}</CardTitle>
              <Badge variant="secondary">{getTypeLabel(selectedNode.type)}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="text-sm mb-2">描述</h4>
              <p className="text-sm text-muted-foreground">{selectedNode.description}</p>
            </div>

            {selectedNode.masteryLevel !== undefined && (
              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <h4>{t("profile.masteryLevel")}</h4>
                  <span>{selectedNode.masteryLevel}%</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${selectedNode.masteryLevel}%` }}
                  />
                </div>
              </div>
            )}

            {selectedNode.prerequisites.length > 0 && (
              <div>
                <h4 className="text-sm mb-2">前置知识</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedNode.prerequisites.map((prereqId) => {
                    const prereq = nodes.find((n) => n.id === prereqId);
                    return prereq ? (
                      <Badge key={prereqId} variant="outline">
                        {prereq.name}
                      </Badge>
                    ) : null;
                  })}
                </div>
              </div>
            )}

            {selectedNode.relatedExercises.length > 0 && (
              <div>
                <h4 className="text-sm mb-2">相关习题</h4>
                <p className="text-sm text-muted-foreground">
                  {selectedNode.relatedExercises.length} 道习题
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
