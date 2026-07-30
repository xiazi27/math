// 知识图谱可视化组件 — 圆角矩形节点 + 曲线连接 + 按类型着色
import { useEffect, useRef, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { BookOpen, Lightbulb, Calculator, Sparkles, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import type { KnowledgeNode } from '../lib/types';

interface KnowledgeGraphProps {
  nodes: KnowledgeNode[];
  edges?: { source: string; target: string }[];
  onNodeClick?: (nodeId: string) => void;
}

// 类型配色
const TYPE_STYLE: Record<string, { bg: string; border: string; text: string; icon: string }> = {
  concept:    { bg: '#eff6ff', border: '#3b82f6', text: '#1e40af', icon: '#3b82f6' },
  theorem:    { bg: '#fef3c7', border: '#f59e0b', text: '#92400e', icon: '#d97706' },
  method:     { bg: '#ecfdf5', border: '#10b981', text: '#065f46', icon: '#059669' },
  application:{ bg: '#f5f3ff', border: '#8b5cf6', text: '#5b21b6', icon: '#7c3aed' },
};

const TYPE_LABEL: Record<string, string> = {
  concept: '概念', theorem: '定理', method: '方法', application: '应用',
};

// roundRect polyfill
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

const NODE_W = 140;
const NODE_H = 52;
const NODE_RX = 10;

export function KnowledgeGraph({ nodes, edges, onNodeClick }: KnowledgeGraphProps) {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedNode, setSelectedNode] = useState<KnowledgeNode | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [canvasSize, setCanvasSize] = useState({ w: 800, h: 500 });

  // 基于边的拓扑排序布局
  const positionsRef = useRef<Map<string, { x: number; y: number }>>(new Map());

  const computeLayout = useCallback(() => {
    const pos = new Map<string, { x: number; y: number }>();
    if (nodes.length === 0) { positionsRef.current = pos; return; }

    // 构建邻接表计算入度
    const inDegree = new Map<string, number>();
    const children = new Map<string, string[]>();
    nodes.forEach(n => { inDegree.set(n.id, 0); children.set(n.id, []); });

    const edgeList = edges && edges.length > 0 ? edges : [];
    edgeList.forEach(e => {
      if (inDegree.has(e.target)) inDegree.set(e.target, (inDegree.get(e.target) || 0) + 1);
      if (children.has(e.source)) children.get(e.source)!.push(e.target);
    });

    // 拓扑排序分层
    const layers: string[][] = [];
    const assigned = new Set<string>();
    let queue = nodes.filter(n => (inDegree.get(n.id) || 0) === 0).map(n => n.id);

    while (queue.length > 0) {
      layers.push(queue);
      const next: string[] = [];
      assigned.add(...queue);
      queue.forEach(nid => {
        (children.get(nid) || []).forEach(child => {
          if (!assigned.has(child)) {
            const d = (inDegree.get(child) || 1) - 1;
            inDegree.set(child, d);
            if (d <= 0 && !next.includes(child)) next.push(child);
          }
        });
      });
      queue = next;
    }
    // 未分配的节点放最后一层
    const unassigned = nodes.filter(n => !assigned.has(n.id));
    if (unassigned.length > 0) layers.push(unassigned.map(n => n.id));

    const vGap = 130;
    const hGap = 160;
    const totalH = layers.length * vGap + 100;
    let maxW = 0;

    layers.forEach((layer, li) => {
      const totalW = (layer.length - 1) * hGap;
      layer.forEach((nid, ni) => {
        const x = totalW > 0 ? ni * hGap - totalW / 2 : 0;
        const y = 80 + li * vGap;
        pos.set(nid, { x, y });
      });
      maxW = Math.max(maxW, Math.abs(totalW) + 200);
    });

    // 居中所有节点
    const cx = maxW / 2;
    const cy = totalH / 2 + 40;
    const centered = new Map<string, { x: number; y: number }>();
    pos.forEach((p, id) => centered.set(id, { x: p.x + cx, y: p.y + cy }));
    positionsRef.current = centered;
  }, [nodes, edges]);

  useEffect(() => { computeLayout(); }, [computeLayout]);

  // 响应式画布大小
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        setCanvasSize({
          w: containerRef.current.offsetWidth,
          h: Math.max(500, window.innerHeight * 0.55),
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // 绘制
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = canvasSize.w * dpr;
    canvas.height = canvasSize.h * dpr;
    canvas.style.width = canvasSize.w + 'px';
    canvas.style.height = canvasSize.h + 'px';
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, canvasSize.w, canvasSize.h);

    // 背景
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, canvasSize.w, canvasSize.h);

    // 网格点
    ctx.fillStyle = '#e2e8f0';
    const gs = 30;
    for (let x = gs; x < canvasSize.w; x += gs) {
      for (let y = gs; y < canvasSize.h; y += gs) {
        ctx.beginPath();
        ctx.arc(x, y, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.save();
    ctx.translate(offset.x + canvasSize.w / 2, offset.y + canvasSize.h / 2);
    ctx.scale(scale, scale);

    const layout = positionsRef.current;
    if (layout.size === 0) { ctx.restore(); return; }

    // 收集边
    const edgeList = edges && edges.length > 0 ? edges : [];
    if (edgeList.length === 0) {
      nodes.forEach(n => n.prerequisites.forEach(p => edgeList.push({ source: p, target: n.id })));
    }

    // 绘制连线 — 贝塞尔曲线
    edgeList.forEach(edge => {
      const sp = layout.get(edge.source);
      const tp = layout.get(edge.target);
      if (!sp || !tp) return;

      const dx = tp.x - sp.x;
      const cp = Math.abs(dx) * 0.4;

      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y + NODE_H / 2);
      ctx.bezierCurveTo(sp.x, sp.y + NODE_H / 2 + cp, tp.x, tp.y - NODE_H / 2 - cp, tp.x, tp.y - NODE_H / 2);

      const grad = ctx.createLinearGradient(sp.x, sp.y, tp.x, tp.y);
      grad.addColorStop(0, '#cbd5e1');
      grad.addColorStop(1, '#94a3b8');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.stroke();

      // 箭头
      const arrowY = tp.y - NODE_H / 2;
      ctx.beginPath();
      ctx.moveTo(tp.x, arrowY);
      ctx.lineTo(tp.x - 7, arrowY - 12);
      ctx.lineTo(tp.x + 7, arrowY - 12);
      ctx.closePath();
      ctx.fillStyle = '#94a3b8';
      ctx.fill();
    });

    // 绘制节点
    nodes.forEach(node => {
      const p = layout.get(node.id);
      if (!p) return;

      const style = TYPE_STYLE[node.type] || TYPE_STYLE.concept;
      const isHovered = hoveredNode === node.id;
      const isSelected = selectedNode?.id === node.id;
      const r = isHovered ? NODE_RX * 1.4 : NODE_RX;

      const x = p.x - NODE_W / 2;
      const y = p.y - NODE_H / 2;

      ctx.save();

      // 选中发光
      if (isSelected) {
        ctx.shadowColor = style.border;
        ctx.shadowBlur = 16;
      } else {
        ctx.shadowColor = 'rgba(0,0,0,0.08)';
        ctx.shadowBlur = 6;
      }
      ctx.shadowOffsetY = 2;

      // 填充
      ctx.fillStyle = style.bg;
      ctx.beginPath();
      roundRect(ctx, x, y, NODE_W, NODE_H, r);
      ctx.fill();

      // 边框
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = isSelected ? style.border : style.border + '40';
      ctx.lineWidth = isSelected ? 2 : 1.5;
      ctx.stroke();

      // 左侧色条
      ctx.fillStyle = style.border;
      roundRect(ctx, x + 3, y + 6, 4, NODE_H - 12, 2);
      ctx.fill();

      // 类型图标小圆
      ctx.fillStyle = style.icon + '20';
      ctx.beginPath();
      ctx.arc(x + 24, y + NODE_H / 2, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = style.icon;
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const iconChar = { concept: '💡', theorem: '📐', method: '⚙️', application: '✨' }[node.type] || '📌';
      ctx.fillText(iconChar, x + 24, y + NODE_H / 2);

      // 标题
      ctx.fillStyle = style.text;
      ctx.font = `${isHovered ? 'bold ' : ''}12px "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const name = node.name.length > 10 ? node.name.slice(0, 10) + '..' : node.name;
      ctx.fillText(name, x + 48, y + NODE_H / 2 - 6);

      // 类型标签
      ctx.fillStyle = style.text + '80';
      ctx.font = '10px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(TYPE_LABEL[node.type] || '知识点', x + 48, y + NODE_H / 2 + 10);

      // 难度指示点
      const diffColors: Record<string, string> = { beginner: '#22c55e', intermediate: '#f59e0b', advanced: '#ef4444' };
      const diff: string = (node as any).difficulty || 'intermediate';
      ctx.fillStyle = diffColors[diff] || '#f59e0b';
      ctx.beginPath();
      ctx.arc(x + NODE_W - 16, y + NODE_H / 2, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });

    ctx.restore();
  }, [nodes, edges, scale, offset, hoveredNode, selectedNode, canvasSize]);

  // 交互
  const getCanvasPos = useCallback((e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left - offset.x - canvasSize.w / 2) / scale,
      y: (e.clientY - rect.top - offset.y - canvasSize.h / 2) / scale,
    };
  }, [scale, offset, canvasSize]);

  const findNodeAt = useCallback((cx: number, cy: number): string | null => {
    const layout = positionsRef.current;
    for (const [id, p] of layout) {
      if (cx >= p.x - NODE_W / 2 && cx <= p.x + NODE_W / 2 &&
          cy >= p.y - NODE_H / 2 && cy <= p.y + NODE_H / 2) {
        return id;
      }
    }
    return null;
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isDragging) {
      setOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
      return;
    }
    const { x, y } = getCanvasPos(e);
    const nid = findNodeAt(x, y);
    setHoveredNode(nid);
    if (nid && canvasRef.current) canvasRef.current.style.cursor = 'pointer';
    else if (isDragging) canvasRef.current.style.cursor = 'grabbing';
    else canvasRef.current.style.cursor = 'grab';
  }, [isDragging, dragStart, getCanvasPos, findNodeAt]);

  const handleMouseDown = (e: React.MouseEvent) => {
    const { x, y } = getCanvasPos(e);
    const nid = findNodeAt(x, y);
    if (nid) {
      const node = nodes.find(n => n.id === nid);
      if (node) {
        setSelectedNode(node);
        onNodeClick?.(node.id);
      }
      return;
    }
    setSelectedNode(null);
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handleMouseUp = () => setIsDragging(false);
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    setScale(s => Math.max(0.3, Math.min(2.5, s - e.deltaY * 0.001)));
  }, []);

  const handleZoomIn = () => setScale(s => Math.min(s + 0.15, 2.5));
  const handleZoomOut = () => setScale(s => Math.max(s - 0.15, 0.3));
  const handleReset = () => { setScale(1); setOffset({ x: 0, y: 0 }); };

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden border-0 shadow-md">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">知识图谱</CardTitle>
              <p className="text-sm text-muted-foreground mt-0.5">
                {nodes.length} 个知识点 · {edges?.length || 0} 条关联
              </p>
            </div>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleZoomOut} title="缩小">
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span className="flex items-center text-xs text-muted-foreground min-w-[40px] justify-center">
                {Math.round(scale * 100)}%
              </span>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleZoomIn} title="放大">
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleReset} title="重置">
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {/* 类型图例 */}
          <div className="flex flex-wrap gap-3 px-6 pb-3 pt-1">
            {Object.entries(TYPE_LABEL).map(([type, label]) => {
              const s = TYPE_STYLE[type];
              return (
                <div key={type} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <div className="w-3 h-3 rounded-sm border" style={{ backgroundColor: s.bg, borderColor: s.border }} />
                  {label}
                </div>
              );
            })}
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground ml-2">
              <span className="flex gap-0.5">
                <span className="w-2 h-2 rounded-full bg-green-500" />
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="w-2 h-2 rounded-full bg-red-500" />
              </span>
              难度：低 → 高
            </div>
          </div>

          <div ref={containerRef} className="relative">
            <canvas
              ref={canvasRef}
              className="w-full block cursor-grab"
              style={{ height: canvasSize.h }}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onWheel={handleWheel}
            />
            {nodes.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center text-muted-foreground">
                  <Sparkles className="h-10 w-10 mx-auto mb-2 opacity-20" />
                  <p className="text-sm">暂无知识点数据</p>
                  <p className="text-xs mt-1">点击"AI 生成"自动构建知识图谱</p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 选中节点详情 */}
      {selectedNode && (
        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <div
                className="w-4 h-4 rounded-sm border"
                style={{
                  backgroundColor: TYPE_STYLE[selectedNode.type]?.bg,
                  borderColor: TYPE_STYLE[selectedNode.type]?.border,
                }}
              />
              <CardTitle className="text-base">{selectedNode.name}</CardTitle>
              <Badge variant="secondary" className="text-xs">
                {TYPE_LABEL[selectedNode.type] || '知识点'}
              </Badge>
              <Badge variant="outline" className={cn(
                'text-xs',
                ((selectedNode as any).difficulty === 'advanced' && 'border-red-300 text-red-600') ||
                ((selectedNode as any).difficulty === 'beginner' && 'border-green-300 text-green-600') ||
                'border-amber-300 text-amber-600'
              )}>
                {{ beginner: '入门', intermediate: '中级', advanced: '高级' }[(selectedNode as any).difficulty] || '中级'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">{selectedNode.description || '暂无描述'}</p>
            {selectedNode.prerequisites.length > 0 && (
              <div>
                <h4 className="text-xs font-medium mb-1.5 text-muted-foreground">前置知识</h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedNode.prerequisites.map(pid => {
                    const pn = nodes.find(n => n.id === pid);
                    return pn ? (
                      <Badge key={pid} variant="outline" className="text-xs cursor-pointer hover:bg-accent"
                        onClick={() => { setSelectedNode(pn); onNodeClick?.(pn.id); }}>
                        {pn.name}
                      </Badge>
                    ) : null;
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function cn(...classes: (string | false | undefined | null)[]) {
  return classes.filter(Boolean).join(' ');
}
