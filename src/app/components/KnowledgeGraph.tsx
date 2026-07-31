// 知识图谱可视化 — 层次化有向图（Sugiyama 布局）
// 拓扑排序分层 → 最小化交叉 → 自上而下的前置依赖关系
import { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { ZoomIn, ZoomOut, RotateCcw, Sparkles } from 'lucide-react';
import type { KnowledgeNode } from '../lib/types';

interface KnowledgeGraphProps {
  nodes: KnowledgeNode[];
  edges?: { source: string; target: string; relation?: string }[];
  onNodeClick?: (nodeId: string) => void;
}

const RELATION_STYLE: Record<string, { color: string; dash: string; label: string }> = {
  '先修于': { color: '#ef4444', dash: '',       label: '先修' },
  '包含':   { color: '#3b82f6', dash: '',       label: '包含' },
  '用于':   { color: '#22c55e', dash: '',       label: '用于' },
  '相关':   { color: '#f59e0b', dash: '6,3',    label: '相关' },
};

const TYPE_STYLE: Record<string, string> = {
  concept:     '#60a5fa',
  theorem:     '#fbbf24',
  method:      '#34d399',
  application: '#a78bfa',
};
const TYPE_LABEL: Record<string, string> = {
  concept: '概念', theorem: '定理', method: '方法', application: '应用',
};
const DIFF_LABEL: Record<string, string> = {
  beginner: '入门', intermediate: '中级', advanced: '高级',
};
const DIFF_ICON: Record<string, string> = {
  beginner: '🟢', intermediate: '🟡', advanced: '🔴',
};

interface LayerNode {
  id: string; name: string; type: string; difficulty: string;
  description: string; x: number; y: number; layer: number;
  indexInLayer: number;
}

interface LayerEdge {
  source: string; target: string;
  sourceLayer: number; targetLayer: number;
  relation?: string;
}

// —— Sugiyama 分层算法 ——
function computeLayout(
  nodes: KnowledgeNode[],
  edges: { source: string; target: string }[],
  _nodeW: number, _nodeH: number,
  _layerGap: number, _nodeGap: number,
): { layoutNodes: LayerNode[]; layoutEdges: LayerEdge[]; maxLayer: number } {
  if (nodes.length === 0) return { layoutNodes: [], layoutEdges: [], maxLayer: 0 };

  const edgeList = edges.length > 0 ? edges : [];

  // 1. 拓扑排序分层（最长路径法）
  const children = new Map<string, string[]>();
  const parents = new Map<string, string[]>();
  nodes.forEach(n => { children.set(n.id, []); parents.set(n.id, []); });
  edgeList.forEach(e => {
    children.get(e.source)?.push(e.target);
    parents.get(e.target)?.push(e.source);
  });

  const layer = new Map<string, number>();
  const assigned = new Set<string>();

  // 入度 0 的放第 0 层
  let queue = nodes.filter(n => (parents.get(n.id)?.length || 0) === 0);
  queue.forEach(n => { layer.set(n.id, 0); assigned.add(n.id); });

  while (queue.length > 0) {
    const next: typeof queue = [];
    queue.forEach(n => {
      (children.get(n.id) || []).forEach(childId => {
        if (assigned.has(childId)) return;
        const allParentsAssigned = (parents.get(childId) || []).every(p => assigned.has(p));
        if (allParentsAssigned) {
          let maxParentLayer = 0;
          (parents.get(childId) || []).forEach(p => {
            maxParentLayer = Math.max(maxParentLayer, (layer.get(p) || 0));
          });
          layer.set(childId, maxParentLayer + 1);
          assigned.add(childId);
          next.push(nodes.find(n => n.id === childId)!);
        }
      });
    });
    queue = next;
  }

  // 未分配的放在最深层
  let maxLayer = 0;
  nodes.forEach(n => {
    if (!assigned.has(n.id)) { layer.set(n.id, 999); assigned.add(n.id); }
    maxLayer = Math.max(maxLayer, layer.get(n.id) || 0);
  });

  // 2. 层内排序 — 重心法减少交叉
  const layers: string[][] = [];
  for (let i = 0; i <= maxLayer; i++) {
    const ids = nodes.filter(n => layer.get(n.id) === i).map(n => n.id);
    // 按父节点的平均位置排序
    ids.sort((a, b) => {
      const pa = parents.get(a) || [];
      const pb = parents.get(b) || [];
      const avgA = pa.length ? pa.reduce((s, p) => s + (layer.get(p) || 0), 0) / pa.length : 0;
      const avgB = pb.length ? pb.reduce((s, p) => s + (layer.get(p) || 0), 0) / pb.length : 0;
      return avgA - avgB;
    });
    // 同层内按子节点数量排序
    ids.sort((a, b) => (children.get(b)?.length || 0) - (children.get(a)?.length || 0));
    layers.push(ids);
  }

  // 3. 坐标计算
  const layoutNodes: LayerNode[] = [];
  const nodeW = 160, nodeH = 48, hGap = 60, vGap = 100;

  layers.forEach((layerIds, li) => {
    const totalW = (layerIds.length - 1) * (nodeW + hGap);
    const startX = totalW / 2;
    layerIds.forEach((nid, ni) => {
      const node = nodes.find(n => n.id === nid)!;
      layoutNodes.push({
        ...node,
        x: ni * (nodeW + hGap) - startX,
        y: li * (nodeH + vGap) + 40,
        layer: li,
        indexInLayer: ni,
      });
    });
  });

  // 4. 边
  const layoutEdges: LayerEdge[] = edgeList.map(e => ({
    source: e.source,
    target: e.target,
    sourceLayer: layer.get(e.source) || 0,
    targetLayer: layer.get(e.target) || 0,
    relation: (e as any).relation,
  }));

  return { layoutNodes, layoutEdges, maxLayer };
}

export function KnowledgeGraph({ nodes, edges, onNodeClick }: KnowledgeGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [selectedNode, setSelectedNode] = useState<(KnowledgeNode & { layer?: number }) | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);

  // 计算布局
  const { layoutNodes, layoutEdges, maxLayer } = useMemo(
    () => computeLayout(nodes, edges || [], 160, 48, 100, 60),
    [nodes, edges]
  );

  const nodeMap = useMemo(() => new Map(layoutNodes.map(n => [n.id, n])), [layoutNodes]);
  const svgW = 1200;
  const svgH = Math.max(600, (maxLayer + 1) * 150 + 120);

  // 节点矩形参数
  const NODE_W = 160;
  const NODE_H = 48;
  const NODE_R = 10;

  // 绘制
  useEffect(() => {
    if (!svgRef.current || layoutNodes.length === 0) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    // 缩放容器
    const g = svg.append('g').attr('class', 'main-g');

    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 2.5])
      .on('zoom', (event) => { g.attr('transform', event.transform.toString()); });
    svg.call(zoom);

    // 初始适配
    const containerW = containerRef.current?.clientWidth || 1000;
    const initScale = Math.min(1, containerW / 1100);
    svg.call(zoom.transform, d3.zoomIdentity.translate(
      (containerW - svgW * initScale) / 2,
      20
    ).scale(initScale));

    // defs
    const defs = svg.append('defs');

    // 阴影
    const filter = defs.append('filter').attr('id', 'shadow').attr('x', '-20%').attr('y', '-20%').attr('width', '140%').attr('height', '140%');
    filter.append('feDropShadow').attr('dx', 0).attr('dy', 2).attr('stdDeviation', 3).attr('flood-color', '#00000015');

    // 为每种关系创建不同颜色的箭头
    Object.entries(RELATION_STYLE).forEach(([rel, st]) => {
      defs.append('marker')
        .attr('id', `arrow-${rel}`)
        .attr('viewBox', '0 -5 10 10')
        .attr('refX', 9).attr('refY', 0)
        .attr('markerWidth', 7).attr('markerHeight', 7)
        .attr('orient', 'auto')
        .append('path')
        .attr('d', 'M0,-4L10,0L0,4')
        .attr('fill', st.color)
        .attr('fill-opacity', 0.8);
      // 图例用
      defs.append('marker')
        .attr('id', `arrow-${rel}-lg`)
        .attr('viewBox', '0 -5 10 10')
        .attr('refX', 12).attr('refY', 0)
        .attr('markerWidth', 10).attr('markerHeight', 10)
        .attr('orient', 'auto')
        .append('path')
        .attr('d', 'M0,-5L14,0L0,5')
        .attr('fill', st.color)
        .attr('fill-opacity', 0.8);
    });

    // —— 连接线 ——
    const edgeGroup = g.append('g').attr('class', 'edges');

    layoutEdges.forEach(edge => {
      const s = nodeMap.get(edge.source);
      const t = nodeMap.get(edge.target);
      if (!s || !t) return;
      if (edge.targetLayer === edge.sourceLayer) return;

      const rel = edge.relation || '先修于';
      const rs = RELATION_STYLE[rel] || RELATION_STYLE['先修于'];
      const isRelated = selectedNode &&
        (edge.source === selectedNode.id || edge.target === selectedNode.id);

      const x1 = s.x, y1 = s.y + NODE_H / 2;
      const x2 = t.x, y2 = t.y - NODE_H / 2;
      const midY = (y1 + y2) / 2;

      const path = d3.path();
      path.moveTo(x1, y1);
      path.lineTo(x1, midY);
      path.lineTo(x2, midY);
      path.lineTo(x2, y2);

      edgeGroup.append('path')
        .attr('d', path.toString())
        .attr('fill', 'none')
        .attr('stroke', isRelated ? rs.color : rs.color + '40')
        .attr('stroke-width', isRelated ? 2.8 : 1.5)
        .attr('stroke-dasharray', rs.dash)
        .attr('stroke-opacity', isRelated ? 1 : 0.45)
        .attr('marker-end', `url(#arrow-${rel})`);

      // 标签
      edgeGroup.append('text')
        .attr('x', (x1 + x2) / 2)
        .attr('y', midY - 4)
        .attr('text-anchor', 'middle')
        .attr('font-size', '10px')
        .attr('font-family', '"PingFang SC","Microsoft YaHei",sans-serif')
        .attr('fill', isRelated ? rs.color : rs.color + '60')
        .attr('pointer-events', 'none')
        .text(rs.label);
    });

    // —— 节点卡片 ——
    const nodeGroup = g.append('g').attr('class', 'nodes');

    layoutNodes.forEach(ln => {
      const style = TYPE_STYLE[ln.type] || '#60a5fa';
      const isHovered = hoveredNode === ln.id;
      const isSelected = selectedNode?.id === ln.id;
      const { x, y } = ln;
      const rx = x - NODE_W / 2;
      const ry = y - NODE_H / 2;

      const card = nodeGroup.append('g')
        .attr('transform', `translate(${rx},${ry})`)
        .attr('class', 'node-card')
        .style('cursor', 'pointer');

      // 背景矩形
      card.append('rect')
        .attr('width', NODE_W).attr('height', NODE_H)
        .attr('rx', NODE_R).attr('ry', NODE_R)
        .attr('fill', isSelected ? style : '#fff')
        .attr('stroke', isSelected || isHovered ? style : '#e2e8f0')
        .attr('stroke-width', isSelected ? 2.5 : isHovered ? 2 : 1.5)
        .attr('filter', 'url(#shadow)');

      // 左侧类型色条
      card.append('rect')
        .attr('width', 5).attr('height', NODE_H)
        .attr('rx', NODE_R).attr('ry', NODE_R)
        .attr('fill', style)
        .attr('clip-path', 'inset(0 0 0 0)');

      // 标签
      card.append('text')
        .attr('x', 16).attr('y', 18)
        .text(ln.name.length > 10 ? ln.name.slice(0, 10) + '…' : ln.name)
        .attr('fill', isSelected ? '#fff' : '#1e293b')
        .attr('font-size', '13px')
        .attr('font-weight', '600')
        .attr('font-family', '"PingFang SC","Microsoft YaHei",sans-serif');

      // 类型标签
      card.append('text')
        .attr('x', 16).attr('y', 36)
        .text(`${TYPE_LABEL[ln.type] || ''} · ${DIFF_LABEL[ln.difficulty] || ''}`)
        .attr('fill', isSelected ? 'rgba(255,255,255,0.7)' : '#94a3b8')
        .attr('font-size', '11px')
        .attr('font-family', '"PingFang SC","Microsoft YaHei",sans-serif');

      // 入度/出度指示
      const parentCount = layoutEdges.filter(e => e.target === ln.id && e.targetLayer !== e.sourceLayer).length;
      const childCount = layoutEdges.filter(e => e.source === ln.id && e.targetLayer !== e.sourceLayer).length;

      if (childCount > 0) {
        card.append('circle').attr('cx', NODE_W - 14).attr('cy', 14).attr('r', 8)
          .attr('fill', isSelected ? 'rgba(255,255,255,0.2)' : style + '20');
        card.append('text').attr('x', NODE_W - 14).attr('y', 16)
          .text(String(childCount))
          .attr('text-anchor', 'middle')
          .attr('fill', isSelected ? '#fff' : style)
          .attr('font-size', '10px').attr('font-weight', '600');
      }
      if (parentCount > 0) {
        card.append('circle').attr('cx', NODE_W - 14).attr('cy', 36).attr('r', 8)
          .attr('fill', isSelected ? 'rgba(255,255,255,0.2)' : '#f1f5f9');
        card.append('text').attr('x', NODE_W - 14).attr('y', 38)
          .text(String(parentCount))
          .attr('text-anchor', 'middle')
          .attr('fill', isSelected ? '#fff' : '#94a3b8')
          .attr('font-size', '10px').attr('font-weight', '600');
      }

      // 交互
      card.on('click', (event) => {
        event.stopPropagation();
        setSelectedNode(ln);
        onNodeClick?.(ln.id);
      });
      card.on('mouseenter', () => setHoveredNode(ln.id));
      card.on('mouseleave', () => setHoveredNode(null));
    });

    svg.on('click', () => setSelectedNode(null));

  }, [layoutNodes, layoutEdges, selectedNode, hoveredNode, onNodeClick, nodeMap, svgW, maxLayer]);

  // 缩放控制
  const handleZoom = (dir: 'in' | 'out' | 'reset') => {
    const svg = d3.select(svgRef.current!);
    const cw = containerRef.current?.clientWidth || 1000;
    if (dir === 'reset') {
      const initScale = Math.min(1, cw / 1100);
      svg.transition().duration(400)
        .call((d3.zoom<SVGSVGElement, unknown>() as any).transform,
          d3.zoomIdentity.translate((cw - svgW * initScale) / 2, 20).scale(initScale));
    } else {
      svg.transition().duration(200)
        .call((d3.zoom<SVGSVGElement, unknown>() as any).scaleBy, dir === 'in' ? 1.3 : 0.75);
    }
  };

  // 选中节点的上下游
  const upstream = selectedNode
    ? layoutEdges.filter(e => e.target === selectedNode.id).map(e => nodeMap.get(e.source)).filter(Boolean)
    : [];
  const downstream = selectedNode
    ? layoutEdges.filter(e => e.source === selectedNode.id).map(e => nodeMap.get(e.target)).filter(Boolean)
    : [];

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden border shadow-sm">
        <CardHeader className="pb-1">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">知识图谱</CardTitle>
              <p className="text-sm text-muted-foreground mt-0.5">
                {nodes.length} 个知识点 · {edges?.length || 0} 条依赖关系
                · 前→后 表示学习路径
              </p>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleZoom('out')} title="缩小">
                <ZoomOut className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleZoom('in')} title="放大">
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleZoom('reset')} title="重置视图">
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {/* 图例 */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 pb-2 pt-1 text-xs text-muted-foreground">
            <span className="font-medium text-foreground/60">节点：</span>
            {Object.entries(TYPE_LABEL).map(([type, label]) => (
              <div key={type} className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: TYPE_STYLE[type] }} />
                {label}
              </div>
            ))}
            <span className="text-border mx-1">|</span>
            <span className="font-medium text-foreground/60">关系：</span>
            {Object.entries(RELATION_STYLE).map(([rel, st]) => (
              <div key={rel} className="flex items-center gap-1">
                <div className="w-4 h-0.5 rounded-full" style={{ backgroundColor: st.color }} />
                <span>{st.label}</span>
              </div>
            ))}
          </div>

          <div ref={containerRef} className="relative bg-gradient-to-b from-slate-50 to-white">
            <svg ref={svgRef} className="w-full block" viewBox={`0 0 ${svgW} ${svgH}`}
              style={{ minHeight: Math.max(520, (maxLayer + 1) * 150 + 120) }} />
            {nodes.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center text-muted-foreground">
                  <Sparkles className="h-10 w-10 mx-auto mb-2 opacity-20" />
                  <p className="text-sm">暂无知识点</p>
                  <p className="text-xs mt-1">点击"AI 生成"自动构建知识图谱</p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 详情卡片 */}
      {selectedNode && (
        <Card className="border shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-200">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="w-3.5 h-3.5 rounded-sm" style={{ backgroundColor: TYPE_STYLE[selectedNode.type] || '#60a5fa' }} />
              <CardTitle className="text-base">{selectedNode.name}</CardTitle>
              <Badge variant="secondary" className="text-xs">{TYPE_LABEL[selectedNode.type] || '知识点'}</Badge>
              <Badge variant="outline" className="text-xs">{DIFF_LABEL[(selectedNode as any).difficulty] || '中级'}</Badge>
              {selectedNode.layer !== undefined && (
                <span className="text-xs text-muted-foreground ml-auto">
                  第 {selectedNode.layer + 1} 层 · {upstream.length} 个前置 · {downstream.length} 个后继
                </span>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground leading-relaxed">
              {selectedNode.description || '暂无描述'}
            </p>

            {upstream.length > 0 && (
              <div>
                <h4 className="text-xs font-medium mb-1.5 text-muted-foreground">
                  前置知识（需先掌握）
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {upstream.map(un => un && (
                    <Badge key={un.id} variant="outline"
                      className="text-xs cursor-pointer hover:bg-accent transition-colors border-blue-200"
                      onClick={() => setSelectedNode(un)}>
                      ← {un.name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {downstream.length > 0 && (
              <div>
                <h4 className="text-xs font-medium mb-1.5 text-muted-foreground">
                  后继知识（可继续学习）
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {downstream.map(dn => dn && (
                    <Badge key={dn.id} variant="outline"
                      className="text-xs cursor-pointer hover:bg-accent transition-colors border-green-200"
                      onClick={() => setSelectedNode(dn)}>
                      {dn.name} →
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
