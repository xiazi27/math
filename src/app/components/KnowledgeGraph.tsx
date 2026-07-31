// 知识图谱可视化 — D3 力导向布局 + SVG 渲染
import { useEffect, useRef, useState, useCallback } from 'react';
import * as d3 from 'd3';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { ZoomIn, ZoomOut, RotateCcw, Sparkles } from 'lucide-react';
import type { KnowledgeNode } from '../lib/types';

interface GraphNode extends d3.SimulationNodeDatum {
  id: string;
  name: string;
  type: string;
  difficulty: string;
  description: string;
  prerequisites: string[];
  radius: number;
  // d3-force 会写入 x, y, vx, vy
}

interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  source: string;
  target: string;
  // d3-force 会 resolve 为 node 引用
}

interface KnowledgeGraphProps {
  nodes: KnowledgeNode[];
  edges?: { source: string; target: string }[];
  onNodeClick?: (nodeId: string) => void;
}

const TYPE_STYLE: Record<string, { bg: string; stroke: string; text: string; fill: string }> = {
  concept:     { bg: '#eff6ff', stroke: '#3b82f6', text: '#1e40af', fill: '#60a5fa' },
  theorem:     { bg: '#fffbeb', stroke: '#f59e0b', text: '#92400e', fill: '#fbbf24' },
  method:      { bg: '#ecfdf5', stroke: '#10b981', text: '#065f46', fill: '#34d399' },
  application: { bg: '#f5f3ff', stroke: '#8b5cf6', text: '#5b21b6', fill: '#a78bfa' },
};
const DEFAULT_STYLE = TYPE_STYLE.concept;
const TYPE_LABEL: Record<string, string> = {
  concept: '概念', theorem: '定理', method: '方法', application: '应用',
};
const DIFF_LABEL: Record<string, string> = {
  beginner: '入门', intermediate: '中级', advanced: '高级',
};
const DIFF_COLOR: Record<string, string> = {
  beginner: '#22c55e', intermediate: '#f59e0b', advanced: '#ef4444',
};

export function KnowledgeGraph({ nodes, edges, onNodeClick }: KnowledgeGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [selectedNode, setSelectedNode] = useState<KnowledgeNode | null>(null);
  const simRef = useRef<d3.Simulation<GraphNode, GraphLink> | null>(null);

  // 计算节点半径（根据连接数）
  const getRadius = useCallback((id: string): number => {
    if (!edges || edges.length === 0) return 28;
    const degree = edges.filter(e => e.source === id || e.target === id).length;
    return Math.max(22, Math.min(42, 20 + degree * 3.5));
  }, [edges]);

  useEffect(() => {
    if (!containerRef.current || nodes.length === 0) return;

    const container = containerRef.current;
    const w = container.clientWidth;
    const h = Math.max(520, window.innerHeight * 0.58);

    // 清除旧 SVG
    const svgEl = svgRef.current;
    if (!svgEl) return;
    svgEl.innerHTML = '';

    const svg = d3.select(svgEl)
      .attr('viewBox', `0 0 ${w} ${h}`)
      .attr('width', w)
      .attr('height', h);

    // 渐变定义
    const defs = svg.append('defs');
    const grad = defs.append('linearGradient')
      .attr('id', 'edge-grad')
      .attr('gradientUnits', 'userSpaceOnUse');
    grad.append('stop').attr('offset', '0%').attr('stop-color', '#cbd5e1');
    grad.append('stop').attr('offset', '100%').attr('stop-color', '#94a3b8');

    // 缩放容器
    const g = svg.append('g');

    // 缩放行为
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.2, 4])
      .on('zoom', (event) => { g.attr('transform', event.transform.toString()); });
    svg.call(zoom);
    // 初始适应
    svg.call(zoom.transform, d3.zoomIdentity.translate(w / 2, h / 2).scale(0.85).translate(-w / 2, -h / 2));

    // 构建图数据
    const graphNodes: GraphNode[] = nodes.map(n => ({
      id: n.id,
      name: n.name,
      type: n.type || 'concept',
      difficulty: (n as any).difficulty || 'intermediate',
      description: n.description || '',
      prerequisites: n.prerequisites || [],
      radius: getRadius(n.id),
    }));
    const nodeMap = new Map(graphNodes.map(n => [n.id, n]));

    const graphLinks: GraphLink[] = [];
    const edgeList = edges && edges.length > 0 ? edges : [];
    edgeList.forEach(e => {
      if (nodeMap.has(e.source) && nodeMap.has(e.target)) {
        graphLinks.push({ source: e.source, target: e.target });
      }
    });

    // 力模拟
    const sim = d3.forceSimulation<GraphNode>(graphNodes)
      .force('link', d3.forceLink<GraphNode, GraphLink>(graphLinks)
        .id(d => d.id)
        .distance(d => {
          const s = nodeMap.get((d.source as any).id || d.source);
          const t = nodeMap.get((d.target as any).id || d.target);
          return ((s?.radius || 28) + (t?.radius || 28)) * 2.8;
        })
        .strength(0.4))
      .force('charge', d3.forceManyBody().strength(-500))
      .force('center', d3.forceCenter(w / 2, h / 2))
      .force('collision', d3.forceCollide<GraphNode>().radius(d => d.radius + 20))
      .force('x', d3.forceX(w / 2).strength(0.03))
      .force('y', d3.forceY(h / 2).strength(0.03));

    simRef.current = sim;

    // 箭头 marker
    defs.append('marker')
      .attr('id', 'arrowhead')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 8)
      .attr('refY', 0)
      .attr('markerWidth', 8)
      .attr('markerHeight', 8)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', '#94a3b8');

    // 画边
    const link = g.append('g')
      .selectAll<SVGLineElement, GraphLink>('line')
      .data(graphLinks)
      .join('line')
      .attr('stroke', '#cbd5e1')
      .attr('stroke-width', 2)
      .attr('stroke-opacity', 0.7)
      .attr('marker-end', 'url(#arrowhead)');

    // 画节点组
    const nodeG = g.append('g')
      .selectAll<SVGGElement, GraphNode>('g')
      .data(graphNodes)
      .join('g')
      .style('cursor', 'pointer')
      .call(d3.drag<SVGGElement, GraphNode>()
        .on('start', (event, d) => {
          if (!event.active) sim.alphaTarget(0.3).restart();
          d.fx = d.x; d.fy = d.y;
        })
        .on('drag', (event, d) => { d.fx = event.x; d.fy = event.y; })
        .on('end', (event, d) => {
          if (!event.active) sim.alphaTarget(0);
          d.fx = null; d.fy = null;
        })
      );

    // 节点圆（外围发光环）
    nodeG.append('circle')
      .attr('r', d => d.radius + 4)
      .attr('fill', 'none')
      .attr('stroke', d => (TYPE_STYLE[d.type] || DEFAULT_STYLE).stroke)
      .attr('stroke-width', 0)
      .attr('stroke-opacity', 0)
      .attr('class', 'node-halo');

    // 节点主体
    nodeG.append('circle')
      .attr('r', d => d.radius)
      .attr('fill', d => (TYPE_STYLE[d.type] || DEFAULT_STYLE).fill)
      .attr('stroke', '#fff')
      .attr('stroke-width', 2.5)
      .attr('filter', 'url(#shadow)');

    // 节点名称
    nodeG.append('text')
      .text(d => d.name.length > 8 ? d.name.slice(0, 8) + '…' : d.name)
      .attr('text-anchor', 'middle')
      .attr('dy', d => d.radius + 16)
      .attr('fill', '#334155')
      .attr('font-size', '12px')
      .attr('font-family', '"PingFang SC","Microsoft YaHei",sans-serif')
      .attr('font-weight', '500')
      .style('pointer-events', 'none');

    // 阴影滤镜
    const filter = defs.append('filter').attr('id', 'shadow').attr('x', '-50%').attr('y', '-50%').attr('width', '200%').attr('height', '200%');
    filter.append('feDropShadow').attr('dx', 0).attr('dy', 2).attr('stdDeviation', 3).attr('flood-color', '#00000020');

    // 点击处理
    nodeG.on('click', (event, d) => {
      event.stopPropagation();
      const node = nodes.find(n => n.id === d.id);
      if (node) setSelectedNode(node);
      onNodeClick?.(d.id);
    });

    // hover 效果
    nodeG.on('mouseenter', function () {
      d3.select(this).select('.node-halo')
        .attr('stroke-width', 3)
        .attr('stroke-opacity', 0.3);
      d3.select(this).select('circle:nth-child(2)')
        .attr('stroke-width', 3);
    });
    nodeG.on('mouseleave', function () {
      d3.select(this).select('.node-halo')
        .attr('stroke-width', 0)
        .attr('stroke-opacity', 0);
      d3.select(this).select('circle:nth-child(2)')
        .attr('stroke-width', 2.5);
    });

    // 点击空白取消选择
    svg.on('click', () => setSelectedNode(null));

    // tick
    sim.on('tick', () => {
      link
        .attr('x1', d => (d.source as GraphNode).x!)
        .attr('y1', d => (d.source as GraphNode).y!)
        .attr('x2', d => {
          const s = d.source as GraphNode;
          const t = d.target as GraphNode;
          const dx = t.x! - s.x!;
          const dy = t.y! - s.y!;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          return t.x! - (dx / dist) * (t.radius + 8);
        })
        .attr('y2', d => {
          const s = d.source as GraphNode;
          const t = d.target as GraphNode;
          const dx = t.x! - s.x!;
          const dy = t.y! - s.y!;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          return t.y! - (dy / dist) * (t.radius + 8);
        });

      nodeG.attr('transform', d => `translate(${d.x},${d.y})`);
    });

    return () => { sim.stop(); };
  }, [nodes, edges, getRadius]);

  // 缩放按钮
  const handleZoom = (dir: 'in' | 'out' | 'reset') => {
    const svg = d3.select(svgRef.current!);
    const container = containerRef.current;
    if (!container) return;
    const w = container.clientWidth;
    const h = Math.max(520, window.innerHeight * 0.58);

    if (dir === 'reset') {
      svg.transition().duration(300).call(
        (d3.zoom<SVGSVGElement, unknown>() as any).transform,
        d3.zoomIdentity.translate(w / 2, h / 2).scale(0.85).translate(-w / 2, -h / 2)
      );
    } else {
      svg.transition().duration(300).call(
        (d3.zoom<SVGSVGElement, unknown>() as any).scaleBy,
        dir === 'in' ? 1.3 : 0.7
      );
    }
  };

  // 选中节点关联的边
  const relatedEdges = selectedNode && edges
    ? edges.filter(e => e.source === selectedNode.id || e.target === selectedNode.id)
    : [];

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden border shadow-sm">
        <CardHeader className="pb-1">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">知识图谱</CardTitle>
              <p className="text-sm text-muted-foreground mt-0.5">
                {nodes.length} 个知识点 · {edges?.length || 0} 条关联 · 可拖拽/滚轮缩放
              </p>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleZoom('out')}>
                <ZoomOut className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleZoom('in')}>
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleZoom('reset')}>
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {/* 图例 */}
          <div className="flex flex-wrap items-center gap-3 px-5 pb-2 pt-1">
            {Object.entries(TYPE_LABEL).map(([type, label]) => {
              const s = TYPE_STYLE[type];
              return (
                <div key={type} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <div className="w-3 h-3 rounded-full border-2 border-white shadow-sm" style={{ backgroundColor: s.fill }} />
                  {label}
                </div>
              );
            })}
            <span className="text-muted-foreground/30">|</span>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              {['beginner', 'intermediate', 'advanced'].map(d => (
                <span key={d} className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: DIFF_COLOR[d] }} />
                  {DIFF_LABEL[d]}
                </span>
              ))}
              <span className="text-muted-foreground/40 ml-1">← 难度</span>
            </div>
          </div>

          <div ref={containerRef} className="relative bg-slate-50/50">
            <svg ref={svgRef} className="w-full block" style={{ minHeight: 520 }} />
            {nodes.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center text-muted-foreground">
                  <Sparkles className="h-10 w-10 mx-auto mb-2 opacity-20" />
                  <p className="text-sm">暂无知识点</p>
                  <p className="text-xs mt-1">点击"AI 生成"自动构建</p>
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
              <div className="w-3.5 h-3.5 rounded-full ring-2 ring-white shadow-sm"
                style={{ backgroundColor: TYPE_STYLE[selectedNode.type]?.fill || DEFAULT_STYLE.fill }} />
              <CardTitle className="text-base">{selectedNode.name}</CardTitle>
              <Badge variant="secondary" className="text-xs">{TYPE_LABEL[selectedNode.type] || '知识点'}</Badge>
              <Badge variant="outline" className="text-xs"
                style={{ borderColor: DIFF_COLOR[(selectedNode as any).difficulty] || '#f59e0b', color: DIFF_COLOR[(selectedNode as any).difficulty] }}>
                {DIFF_LABEL[(selectedNode as any).difficulty] || '中级'}
              </Badge>
              <span className="text-xs text-muted-foreground ml-auto">
                {relatedEdges.length} 条关联
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground leading-relaxed">
              {selectedNode.description || '暂无描述'}
            </p>

            {relatedEdges.length > 0 && (
              <div>
                <h4 className="text-xs font-medium mb-1.5 text-muted-foreground">关联知识点</h4>
                <div className="flex flex-wrap gap-1.5">
                  {relatedEdges.map(e => {
                    const targetId = e.source === selectedNode!.id ? e.target : e.source;
                    const targetNode = nodes.find(n => n.id === targetId);
                    return targetNode ? (
                      <Badge key={e.source + e.target} variant="outline" className="text-xs cursor-pointer hover:bg-accent transition-colors"
                        onClick={() => {
                          const next = nodes.find(n => n.id === targetNode.id);
                          if (next) setSelectedNode(next);
                        }}>
                        {e.source === selectedNode!.id ? '→ ' : '← '}{targetNode.name}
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
