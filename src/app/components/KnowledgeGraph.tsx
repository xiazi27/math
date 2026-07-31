// 知识图谱可视化 — 星型辐射拓扑 + D3 SVG 渲染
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

const TYPE_STYLE: Record<string, string> = {
  concept: '#60a5fa', theorem: '#fbbf24', method: '#34d399', application: '#a78bfa',
};
const TYPE_LABEL: Record<string, string> = {
  concept: '概念', theorem: '定理', method: '方法', application: '应用',
};
const DIFF_LABEL: Record<string, string> = {
  beginner: '入门', intermediate: '中级', advanced: '高级',
};

const RELATION_STYLE: Record<string, { color: string; dash: string; label: string }> = {
  '先修于': { color: '#ef4444', dash: '',    label: '先修' },
  '包含':   { color: '#3b82f6', dash: '',    label: '包含' },
  '用于':   { color: '#22c55e', dash: '',    label: '用于' },
  '相关':   { color: '#f59e0b', dash: '6,3', label: '相关' },
};

interface RNode { id: string; name: string; type: string; difficulty: string; description: string; x: number; y: number; cluster: number; }
interface REdge { source: string; target: string; relation?: string; }

// —— 星型辐射布局 ——
function radialLayout(
  nodes: KnowledgeNode[],
  edges: { source: string; target: string; relation?: string }[],
  cx: number, cy: number, maxR: number,
): { lnodes: RNode[]; ledges: REdge[] } {
  if (nodes.length === 0) return { lnodes: [], ledges: [] };

  const edgeList = edges.length > 0 ? edges : [];

  // 计算度
  const degree = new Map<string, number>();
  nodes.forEach(n => { degree.set(n.id, 0); });
  edgeList.forEach(e => {
    degree.set(e.source, (degree.get(e.source) || 0) + 1);
    degree.set(e.target, (degree.get(e.target) || 0) + 1);
  });

  // 孩子关系
  const children = new Map<string, string[]>();
  nodes.forEach(n => children.set(n.id, []));
  edgeList.forEach(e => children.get(e.source)?.push(e.target));

  // 入度
  const inDeg = new Map<string, number>();
  nodes.forEach(n => inDeg.set(n.id, 0));
  edgeList.forEach(e => inDeg.set(e.target, (inDeg.get(e.target) || 0) + 1));

  // 源节点：入度为0的做中心 hub
  const hubs = nodes.filter(n => (inDeg.get(n.id) || 0) === 0);
  const satellites = nodes.filter(n => (inDeg.get(n.id) || 0) > 0);

  // 如果所有节点都有入度,选度最高的做 hub
  const realHubs = hubs.length > 0 ? hubs : [nodes.reduce((a, b) => (degree.get(a.id) || 0) > (degree.get(b.id) || 0) ? a : b)];
  const realSatellites = hubs.length > 0 ? satellites : nodes.filter(n => n.id !== realHubs[0].id);

  // 星型布局: hubs 在圆心, satellites 按 child 归属到对应 hub 的轨道上
  const hubPositions: { x: number; y: number; id: string; idx: number }[] = [];

  if (realHubs.length === 1) {
    hubPositions.push({ x: cx, y: cy, id: realHubs[0].id, idx: 0 });
  } else {
    // 多个hub围成内圈
    const hubR = Math.min(maxR * 0.2, 120);
    realHubs.forEach((h, i) => {
      const a = (2 * Math.PI * i) / realHubs.length - Math.PI / 2;
      hubPositions.push({ x: cx + hubR * Math.cos(a), y: cy + hubR * Math.sin(a), id: h.id, idx: i });
    });
  }

  const hubIdSet = new Set(realHubs.map(h => h.id));

  // 分配卫星节点到各级轨道
  const hubSatellites = new Map<number, typeof realSatellites>();
  hubPositions.forEach((_, i) => hubSatellites.set(i, []));

  realSatellites.forEach(sat => {
    // 找最近的 hub（通过边关系）
    let bestHubIdx = 0;
    let bestScore = -1;
    hubPositions.forEach((hp, hi) => {
      const hub = realHubs[hi];
      // 如果 hub 包含这个卫星
      const isChild = (children.get(hub.id) || []).includes(sat.id);
      // 通过中间节点
      const oneHop = edgeList.some(e => e.source === hub.id && e.target === sat.id);
      let score = isChild ? 2 : oneHop ? 1 : 0;
      if (score > bestScore) { bestScore = score; bestHubIdx = hi; }
    });
    hubSatellites.get(bestHubIdx)!.push(sat);
  });

  // 多层轨道
  const result: RNode[] = [];
  const orbits = [0.35, 0.52, 0.68, 0.82]; // 轨道半径比例

  hubPositions.forEach(hp => {
    const hub = realHubs[hp.idx];
    result.push({
      id: hub.id, name: hub.name, type: hub.type,
      difficulty: (hub as any).difficulty || 'intermediate',
      description: hub.description || '',
      x: hp.x, y: hp.y, cluster: hp.idx,
    });

    const sats = hubSatellites.get(hp.idx) || [];
    sats.forEach((sat, si) => {
      const orbitIdx = Math.floor(si / 8); // 每轨最多8个
      const orbitR = maxR * (orbits[Math.min(orbitIdx, orbits.length - 1)] || 0.8);
      const posInOrbit = si % 8;
      const orbitCount = Math.min(8, sats.length - orbitIdx * 8);
      const startAngle = (hp.idx * Math.PI * 2) / realHubs.length;
      const a = startAngle + (2 * Math.PI * posInOrbit) / orbitCount;
      result.push({
        id: sat.id, name: sat.name, type: sat.type,
        difficulty: (sat as any).difficulty || 'intermediate',
        description: sat.description || '',
        x: hp.x + orbitR * Math.cos(a),
        y: hp.y + orbitR * Math.sin(a),
        cluster: hp.idx,
      });
    });
  });

  const ledges: REdge[] = edgeList.map(e => ({
    source: e.source, target: e.target, relation: e.relation,
  }));

  return { lnodes: result, ledges };
}

export function KnowledgeGraph({ nodes, edges, onNodeClick }: KnowledgeGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [selectedNode, setSelectedNode] = useState<KnowledgeNode | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);

  const svgW = 1200;
  const svgH = 800;
  const cx = svgW / 2;
  const cy = svgH / 2;
  const NODE_W = 150;
  const NODE_H = 42;
  const NODE_R = 8;

  const { lnodes, ledges } = useMemo(
    () => radialLayout(nodes, edges || [], cx, cy, 340),
    [nodes, edges, cx, cy],
  );

  const nodeMap = useMemo(() => new Map(lnodes.map(n => [n.id, n])), [lnodes]);

  // 绘制
  useEffect(() => {
    if (!svgRef.current || lnodes.length === 0) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const g = svg.append('g').attr('class', 'main-g');

    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.25, 3])
      .on('zoom', (event) => { g.attr('transform', event.transform.toString()); });
    svg.call(zoom);
    const containerW = containerRef.current?.clientWidth || 1000;
    const initScale = Math.min(0.9, containerW / svgW);
    svg.call(zoom.transform, d3.zoomIdentity.translate(
      (containerW - svgW * initScale) / 2, 20).scale(initScale));

    const defs = svg.append('defs');

    // 阴影
    const f = defs.append('filter').attr('id', 'kshadow').attr('x', '-20%').attr('y', '-20%').attr('width', '140%').attr('height', '140%');
    f.append('feDropShadow').attr('dx', 0).attr('dy', 2).attr('stdDeviation', 3).attr('flood-color', '#00000018');

    // 关系箭头
    Object.entries(RELATION_STYLE).forEach(([rel, st]) => {
      defs.append('marker').attr('id', `arr-${rel}`)
        .attr('viewBox', '0 -4 8 8').attr('refX', 7).attr('refY', 0)
        .attr('markerWidth', 6).attr('markerHeight', 6).attr('orient', 'auto')
        .append('path').attr('d', 'M0,-3L8,0L0,3').attr('fill', st.color).attr('fill-opacity', 0.75);
    });

    // —— 边 ——
    const edgeG = g.append('g');
    ledges.forEach(edge => {
      const s = nodeMap.get(edge.source), t = nodeMap.get(edge.target);
      if (!s || !t) return;
      const rel = edge.relation || '先修于';
      const rs = RELATION_STYLE[rel] || RELATION_STYLE['先修于'];
      const selected = selectedNodeId === edge.source || selectedNodeId === edge.target;

      // 从 s 指向 t,曲线
      const dx = t.x - s.x, dy = t.y - s.y;
      const dist = Math.sqrt(dx*dx+dy*dy);
      const ux = dx/dist, uy = dy/dist;
      const x1 = s.x + ux * (NODE_W/2 + 4), y1 = s.y + uy * (NODE_H/2 + 4);
      const x2 = t.x - ux * (NODE_W/2 + 8), y2 = t.y - uy * (NODE_H/2 + 8);
      const cp = Math.min(dist * 0.25, 60);

      const path = d3.path();
      path.moveTo(x1, y1);
      path.quadraticCurveTo((x1+x2)/2 - uy*cp, (y1+y2)/2 + ux*cp, x2, y2);

      edgeG.append('path').attr('d', path.toString()).attr('fill', 'none')
        .attr('stroke', selected ? rs.color : rs.color+'50')
        .attr('stroke-width', selected ? 2.5 : 1.3)
        .attr('stroke-dasharray', rs.dash)
        .attr('stroke-opacity', selected ? 1 : 0.4)
        .attr('marker-end', `url(#arr-${rel})`);

      // 标签
      if (dist > 120) {
        edgeG.append('text')
          .attr('x', (x1+x2)/2 - uy*cp*0.3).attr('y', (y1+y2)/2 + ux*cp*0.3)
          .attr('text-anchor', 'middle').attr('font-size', '9px')
          .attr('font-family', '"PingFang SC","Microsoft YaHei",sans-serif')
          .attr('fill', selected ? rs.color : rs.color+'70')
          .attr('pointer-events', 'none').text(rs.label);
      }
    });

    // —— 节点卡片 ——
    const nodeG = g.append('g');
    lnodes.forEach(ln => {
      const st = TYPE_STYLE[ln.type] || '#60a5fa';
      const isHub = nodes.find(n => n.id === ln.id && (ledges.filter(e => e.target === n.id).length === 0));
      const sel = selectedNodeId === ln.id;
      const hov = hoveredNode === ln.id;
      const rx = ln.x - NODE_W/2, ry = ln.y - NODE_H/2;

      const card = nodeG.append('g').attr('transform', `translate(${rx},${ry})`).style('cursor', 'pointer');

      // 背景
      const bg = card.append('rect').attr('width', NODE_W).attr('height', NODE_H)
        .attr('rx', NODE_R).attr('ry', NODE_R)
        .attr('fill', sel ? st : hov ? '#f8fafc' : '#fff')
        .attr('stroke', sel ? st : hov ? st : '#e2e8f0')
        .attr('stroke-width', sel ? 2.5 : hov ? 2 : 1.2)
        .attr('filter', 'url(#kshadow)');

      // 左侧类型色条
      card.append('rect').attr('width', 5).attr('height', NODE_H)
        .attr('rx', NODE_R).attr('fill', st);

      // Hub 标记
      if ((ln as any).cluster !== undefined && nodeMap.get(ln.id) && ledges.some(e => e.source === ln.id)) {
        card.append('circle').attr('cx', NODE_W-11).attr('cy', 10).attr('r', 5)
          .attr('fill', st).attr('stroke', '#fff').attr('stroke-width', 1.5);
      }

      // 名称
      card.append('text').attr('x', 14).attr('y', 17)
        .text(ln.name.length > 11 ? ln.name.slice(0,11)+'…' : ln.name)
        .attr('fill', sel ? (st === '#fbbf24' ? '#1e293b' : '#fff') : '#1e293b')
        .attr('font-size', '12px').attr('font-weight', '600')
        .attr('font-family', '"PingFang SC","Microsoft YaHei",sans-serif');

      // 副标题
      card.append('text').attr('x', 14).attr('y', 34)
        .text(`${TYPE_LABEL[ln.type]||''} · ${DIFF_LABEL[ln.difficulty]||'中级'}`)
        .attr('fill', sel ? 'rgba(255,255,255,0.65)' : '#94a3b8')
        .attr('font-size', '10px')
        .attr('font-family', '"PingFang SC","Microsoft YaHei",sans-serif');

      card.on('click', (ev) => {
        ev.stopPropagation();
        const n = nodes.find(x => x.id === ln.id);
        if (n) setSelectedNode(n);
        setSelectedNodeId(ln.id);
        onNodeClick?.(ln.id);
      });
      card.on('mouseenter', () => setHoveredNode(ln.id));
      card.on('mouseleave', () => setHoveredNode(null));
    });

    svg.on('click', () => { setSelectedNode(null); setSelectedNodeId(null); });
  }, [lnodes, ledges, selectedNodeId, hoveredNode, onNodeClick, nodeMap, nodes]);

  // 缩放按钮
  const handleZoom = (dir: 'in'|'out'|'reset') => {
    const svg = d3.select(svgRef.current!);
    const cw = containerRef.current?.clientWidth || 1000;
    if (dir === 'reset') {
      const s = Math.min(0.9, cw / svgW);
      svg.transition().duration(400).call(
        (d3.zoom<SVGSVGElement, unknown>() as any).transform,
        d3.zoomIdentity.translate((cw - svgW * s) / 2, 20).scale(s));
    } else {
      svg.transition().duration(200).call(
        (d3.zoom<SVGSVGElement, unknown>() as any).scaleBy, dir === 'in' ? 1.3 : 0.75);
    }
  };

  const connected = selectedNode
    ? ledges.filter(e => e.source === selectedNode.id || e.target === selectedNode.id)
    : [];

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden border shadow-sm">
        <CardHeader className="pb-1">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">知识图谱</CardTitle>
              <p className="text-sm text-muted-foreground mt-0.5">
                {nodes.length} 知识点 · {edges?.length||0} 条关系 · {lnodes.filter(ln => ledges.filter(e => e.target === ln.id).length === 0).length} 个枢纽
              </p>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={()=>handleZoom('out')}><ZoomOut className="h-4 w-4"/></Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={()=>handleZoom('in')}><ZoomIn className="h-4 w-4"/></Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={()=>handleZoom('reset')}><RotateCcw className="h-3.5 w-3.5"/></Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 pb-2 pt-1 text-xs text-muted-foreground">
            <span className="font-medium text-foreground/60">类型：</span>
            {Object.entries(TYPE_LABEL).map(([t,l])=>(
              <div key={t} className="flex items-center gap-1"><div className="w-3 h-3 rounded-sm" style={{backgroundColor:TYPE_STYLE[t]}}/>{l}</div>
            ))}
            <span className="mx-1 text-border">|</span>
            {Object.entries(RELATION_STYLE).map(([r,s])=>(
              <div key={r} className="flex items-center gap-1">
                <div className="w-4 h-0.5 rounded-full" style={{backgroundColor:s.color,backgroundImage:s.dash?`repeating-linear-gradient(90deg,${s.color} 0 3px,transparent 3px 6px)`:''}}/>{s.label}
              </div>
            ))}
          </div>
          <div ref={containerRef} className="relative bg-gradient-to-br from-slate-50 via-white to-blue-50/30">
            <svg ref={svgRef} className="w-full block" viewBox={`0 0 ${svgW} ${svgH}`} style={{minHeight:600}}/>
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

      {selectedNode && (
        <Card className="border shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-200">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="w-3 h-3 rounded-sm" style={{backgroundColor:TYPE_STYLE[selectedNode.type]||'#60a5fa'}}/>
              <CardTitle className="text-base">{selectedNode.name}</CardTitle>
              <Badge variant="secondary" className="text-xs">{TYPE_LABEL[selectedNode.type]||'知识点'}</Badge>
              <Badge variant="outline" className="text-xs">{DIFF_LABEL[(selectedNode as any).difficulty]||'中级'}</Badge>
              <span className="text-xs text-muted-foreground ml-auto">{connected.length} 条关联</span>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">{selectedNode.description||'暂无描述'}</p>
            {connected.length>0&&(
              <div>
                <h4 className="text-xs font-medium mb-1.5 text-muted-foreground">关联知识点</h4>
                <div className="flex flex-wrap gap-1.5">
                  {connected.map(e=>{
                    const rid = e.source===selectedNode!.id?e.target:e.source;
                    const rn = nodes.find(n=>n.id===rid);
                    const rel = e.relation||'先修于';
                    return rn?(
                      <Badge key={e.source+e.target} variant="outline" className="text-xs cursor-pointer hover:bg-accent"
                        onClick={()=>{setSelectedNode(rn);setSelectedNodeId(rn.id);}}>
                        {RELATION_STYLE[rel]?.label||'关联'}: {rn.name}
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
