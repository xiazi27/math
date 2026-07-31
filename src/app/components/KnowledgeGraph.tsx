// 知识图谱 — 力导向散点 + 圆形节点 + D3 SVG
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

const TYPE_COLOR: Record<string, string> = {
  concept: '#3b82f6', theorem: '#f59e0b', method: '#10b981', application: '#8b5cf6',
};
const TYPE_LABEL: Record<string, string> = {
  concept: '概念', theorem: '定理', method: '方法', application: '应用',
};
const DIFF_LABEL: Record<string, string> = {
  beginner: '入门', intermediate: '中级', advanced: '高级',
};
const REL_STYLE: Record<string, { color: string; dash: string; label: string }> = {
  '先修于': { color: '#ef4444', dash: '',    label: '先修' },
  '包含':   { color: '#3b82f6', dash: '',    label: '包含' },
  '用于':   { color: '#10b981', dash: '',    label: '用于' },
  '相关':   { color: '#f59e0b', dash: '5,3', label: '相关' },
};

// D3力导向 + 入度为0的节点做源点
export function KnowledgeGraph({ nodes, edges, onNodeClick }: KnowledgeGraphProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [selId, setSelId] = useState<string | null>(null);
  const [selNode, setSelNode] = useState<KnowledgeNode | null>(null);
  const simRef = useRef<d3.Simulation<any, any> | null>(null);

  const W = 1200, H = 800;

  useEffect(() => {
    if (!svgRef.current || nodes.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const g = svg.append('g');
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.2, 3.5])
      .on('zoom', (ev) => g.attr('transform', ev.transform.toString()));
    svg.call(zoom);
    const cw = containerRef.current?.clientWidth || 1000;
    svg.call(zoom.transform, d3.zoomIdentity.translate((cw - W) / 2, 20).scale(Math.min(0.9, cw / W)));

    const defs = svg.append('defs');
    // 阴影
    const f = defs.append('filter').attr('id', 'ds').attr('x','-30%').attr('y','-30%').attr('width','160%').attr('height','160%');
    f.append('feDropShadow').attr('dx',0).attr('dy',2).attr('stdDeviation',3).attr('flood-color','#0002');

    // 箭头
    Object.entries(REL_STYLE).forEach(([r,s]) => {
      defs.append('marker').attr('id','ma-'+r).attr('viewBox','0 -4 8 8').attr('refX',7).attr('refY',0)
        .attr('markerWidth',6).attr('markerHeight',6).attr('orient','auto')
        .append('path').attr('d','M0,-3L8,0L0,3').attr('fill',s.color).attr('fill-opacity',0.6);
    });

    const edgeList: { source: string; target: string; relation: string }[] =
      (edges && edges.length > 0 ? edges : []).map(e => ({
        ...e,
        relation: e.relation || (nodes.find(n => n.id === e.target) ? '先修于' : '相关'),
      }));

    const linkData = edgeList.filter(e =>
      nodes.some(n => n.id === e.source) && nodes.some(n => n.id === e.target));

    const simNodes = nodes.map(n => ({
      id: n.id, name: n.name, type: n.type || 'concept',
      difficulty: (n as any).difficulty || 'intermediate',
      description: n.description || '', _node: n,
      radius: 10 + Math.min(14, (linkData.filter(e => e.source === n.id || e.target === n.id).length) * 2),
      isSource: linkData.filter(e => e.target === n.id).length === 0,
    }));

    const nMap = new Map(simNodes.map(n => [n.id, n]));
    const links = linkData.map(l => ({ source: l.source, target: l.target, relation: l.relation }));
    const sourceIds = new Set(simNodes.filter(n => n.isSource).map(n => n.id));

    const sim = d3.forceSimulation(simNodes)
      .force('link', d3.forceLink<any, any>(links).id((d: any) => d.id).distance(120).strength(0.3))
      .force('charge', d3.forceManyBody().strength(-400))
      .force('center', d3.forceCenter(W/2, H/2))
      .force('collision', d3.forceCollide<any>().radius(d => d.radius + 10))
      .force('radial', d3.forceRadial(sourceIds.size > 0 ? 50 : 250, W/2, H/2).strength(d => sourceIds.has(d.id) ? 0.8 : 0.05));

    simRef.current = sim;

    const link = g.append('g').selectAll('line').data(links).join('line')
      .attr('stroke', d => (REL_STYLE[d.relation]||REL_STYLE['先修于']).color+'50')
      .attr('stroke-width', 1.2)
      .attr('stroke-dasharray', d => (REL_STYLE[d.relation]||REL_STYLE['先修于']).dash)
      .attr('marker-end', d => `url(#ma-${d.relation})`);

    const nodeG = g.append('g').selectAll('g').data(simNodes).join('g')
      .style('cursor', 'pointer')
      .call(d3.drag<any, any>()
        .on('start', (ev, d) => { if (!ev.active) sim.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
        .on('drag', (ev, d) => { d.fx = ev.x; d.fy = ev.y; })
        .on('end', (ev, d) => { if (!ev.active) sim.alphaTarget(0); d.fx = null; d.fy = null; })
      );

    nodeG.append('circle')
      .attr('r', d => d.radius)
      .attr('fill', d => TYPE_COLOR[d.type] || '#94a3b8')
      .attr('stroke', '#fff')
      .attr('stroke-width', 2)
      .attr('filter', 'url(#ds)');

    nodeG.append('text')
      .text(d => d.name.length > 8 ? d.name.slice(0,8)+'…' : d.name)
      .attr('text-anchor', 'middle')
      .attr('dy', d => d.radius + 14)
      .attr('fill', '#475569')
      .attr('font-size', '11px')
      .attr('font-weight', '500')
      .attr('font-family', '"PingFang SC","Microsoft YaHei",sans-serif')
      .style('pointer-events', 'none');

    nodeG.on('click', (ev, d) => {
      ev.stopPropagation();
      setSelId(d.id); setSelNode(d._node);
      onNodeClick?.(d.id);
    });
    nodeG.on('mouseenter', function () {
      d3.select(this).select('circle').attr('stroke-width', 3).attr('stroke', '#1e293b');
    });
    nodeG.on('mouseleave', function () {
      d3.select(this).select('circle').attr('stroke-width', 2).attr('stroke', '#fff');
    });

    svg.on('click', () => { setSelId(null); setSelNode(null); });

    sim.on('tick', () => {
      link.attr('x1', d => nMap.get(d.source.id || d.source)?.x || 0)
          .attr('y1', d => nMap.get(d.source.id || d.source)?.y || 0)
          .attr('x2', d => {
            const s = nMap.get(d.source.id || d.source);
            const t = nMap.get(d.target.id || d.target);
            if (!s || !t) return 0;
            const dx = t.x - s.x, dy = t.y - s.y;
            const dist = Math.sqrt(dx*dx+dy*dy) || 1;
            return t.x - (dx/dist) * (t.radius + 6);
          })
          .attr('y2', d => {
            const s = nMap.get(d.source.id || d.source);
            const t = nMap.get(d.target.id || d.target);
            if (!s || !t) return 0;
            const dx = t.x - s.x, dy = t.y - s.y;
            const dist = Math.sqrt(dx*dx+dy*dy) || 1;
            return t.y - (dy/dist) * (t.radius + 6);
          });
      nodeG.attr('transform', d => `translate(${d.x},${d.y})`);
    });

    return () => { sim.stop(); };
  }, [nodes, edges]);

  const selEdges = selId ? (edges||[]).filter(e => e.source === selId || e.target === selId) : [];

  const zoomBtn = (dir: 'in'|'out'|'reset') => {
    const svg = d3.select(svgRef.current!);
    const cw = containerRef.current?.clientWidth || 1000;
    if (dir === 'reset') svg.transition().duration(400).call((d3.zoom<SVGSVGElement,unknown>() as any).transform, d3.zoomIdentity.translate((cw-W)/2,20).scale(Math.min(0.9,cw/W)));
    else svg.transition().duration(200).call((d3.zoom<SVGSVGElement,unknown>() as any).scaleBy, dir==='in'?1.3:0.75);
  };

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden border shadow-sm">
        <CardHeader className="pb-1">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">知识图谱</CardTitle>
              <p className="text-sm text-muted-foreground mt-0.5">
                {nodes.length} 知识点 · {edges?.length||0} 条关系 · 可拖拽 | 滚轮缩放
              </p>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={()=>zoomBtn('out')}><ZoomOut className="h-4 w-4"/></Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={()=>zoomBtn('in')}><ZoomIn className="h-4 w-4"/></Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={()=>zoomBtn('reset')}><RotateCcw className="h-3.5 w-3.5"/></Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 pb-2 pt-1 text-xs text-muted-foreground">
            <span className="font-medium text-foreground/60">类型：</span>
            {Object.entries(TYPE_LABEL).map(([t,l])=>(
              <span key={t} className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-full" style={{backgroundColor:TYPE_COLOR[t]}}/>{l}
              </span>
            ))}
            <span className="mx-1 text-border">|</span>
            {Object.entries(REL_STYLE).map(([r,s])=>(
              <span key={r} className="flex items-center gap-1">
                <span className="w-4 h-0.5 rounded-full" style={{backgroundColor:s.color,backgroundImage:s.dash?`repeating-linear-gradient(90deg,${s.color}_0_3px,transparent_3px_6px)`:''}}/>{s.label}
              </span>
            ))}
          </div>
          <div ref={containerRef} className="relative bg-gradient-to-br from-slate-50 via-white to-sky-50/20">
            <svg ref={svgRef} className="w-full block" viewBox={`0 0 ${W} ${H}`} style={{minHeight:600}}/>
            {nodes.length===0&&(
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center text-muted-foreground">
                  <Sparkles className="h-10 w-10 mx-auto mb-2 opacity-20"/>
                  <p className="text-sm">暂无知识点</p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      {selNode && (
        <Card className="border shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-200">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="w-3 h-3 rounded-full ring-2 ring-white" style={{backgroundColor:TYPE_COLOR[selNode.type]||'#94a3b8'}}/>
              <CardTitle className="text-base">{selNode.name}</CardTitle>
              <Badge variant="secondary" className="text-xs">{TYPE_LABEL[selNode.type]||'知识点'}</Badge>
              <Badge variant="outline" className="text-xs">{DIFF_LABEL[(selNode as any).difficulty]||'中级'}</Badge>
              <span className="text-xs text-muted-foreground ml-auto">{selEdges.length} 条关联</span>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">{selNode.description||'暂无描述'}</p>
            {selEdges.length>0&&(
              <div>
                <h4 className="text-xs font-medium mb-1.5 text-muted-foreground">关联</h4>
                <div className="flex flex-wrap gap-1.5">
                  {selEdges.map(e=>{
                    const rid = e.source===selNode.id?e.target:e.source;
                    const rn = nodes.find(n=>n.id===rid);
                    return rn?(
                      <Badge key={e.source+e.target} variant="outline" className="text-xs cursor-pointer hover:bg-accent"
                        onClick={()=>{setSelId(rn.id);setSelNode(rn);}}>
                        {REL_STYLE[e.relation||'先修于']?.label}: {rn.name}
                      </Badge>
                    ):null;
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
