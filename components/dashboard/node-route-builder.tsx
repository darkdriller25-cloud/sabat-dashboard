'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Trash2, Play, Flag, MapPin, Zap, Copy, Star, Compass, Sparkles, Heart } from 'lucide-react';

type RouteNode = {
  id: string;
  label: string;
  x: number;
  y: number;
  type: 'start' | 'stop' | 'finish';
  color?: string;
  icon?: string;
};

type RouteConnection = {
  from: string;
  to: string;
};

type RouteConnectionEx = RouteConnection & {
  fromAnchor?: number;
  toAnchor?: number;
};

// extended connection anchor support removed — links attach to square edges

interface NodeRouteBuilderProps {
  onRouteSave?: (nodes: RouteNode[], connections: RouteConnection[]) => void;
  initialNodes?: RouteNode[];
  initialConnections?: RouteConnection[];
  routeId?: string;
  readOnly?: boolean;
}

export default function NodeRouteBuilder({
  onRouteSave,
  initialNodes = [],
  initialConnections = [],
  routeId,
  readOnly = false,
}: NodeRouteBuilderProps): JSX.Element {
  const canvasRef = useRef<HTMLDivElement>(null);
  const prevRouteIdRef = useRef<string | undefined>(routeId);
  const [nodes, setNodes] = useState<RouteNode[]>(initialNodes.length > 0 ? initialNodes : []);
  const [connections, setConnections] = useState<RouteConnectionEx[]>(initialConnections as RouteConnectionEx[]);
  type Connecting = { from: string };
  const [connecting, setConnecting] = useState<Connecting | null>(null);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState('');
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [addStopMode, setAddStopMode] = useState(false);
  const [addStopPrompt, setAddStopPrompt] = useState<{ open: boolean; x?: number; y?: number }>({ open: false });
  const pulseDuration = '2.6s';
  const pulseColor = 'rgba(6,182,212,0.08)';
  const makeNodeId = () => `node-${Date.now()}-${Math.floor(Math.random() * 100000)}`;

  const getContrastColor = (hex: string) => {
    const raw = hex.replace('#', '');
    const bigint = parseInt(raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.55 ? '#0f172a' : '#ffffff';
  };

  const areNodesEqual = (a: RouteNode[], b: RouteNode[]) =>
    a.length === b.length && a.every((node, index) => {
      const other = b[index];
      return (
        other?.id === node.id &&
        other?.label === node.label &&
        other?.x === node.x &&
        other?.y === node.y &&
        other?.type === node.type
      );
    });

  const areConnectionsEqual = (a: RouteConnection[], b: RouteConnection[]) =>
    a.length === b.length && a.every((conn, index) => {
      const other = b[index];
      return other?.from === conn.from && other?.to === conn.to;
    });

  const computeEdgePoint = (from: RouteNode, to: RouteNode, halfSize = 22) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const angle = Math.atan2(dy, dx);
    return {
      x: from.x + Math.cos(angle) * halfSize,
      y: from.y + Math.sin(angle) * halfSize,
    };
  };
  useEffect(() => {
    const routeChanged = prevRouteIdRef.current !== routeId;
    prevRouteIdRef.current = routeId;

    if (routeChanged) {
      setNodes(initialNodes);
      setConnections(initialConnections);
      setConnecting(null);
      setEditingNodeId(null);
    }
  }, [initialNodes, initialConnections, routeId]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (readOnly || !canvasRef.current || editingNodeId) return;
    setActiveNodeId(null);
    // close any connection prompt when clicking canvas
    setConnPrompt({ open: false });
    if (connecting) {
      setConnecting(null);
      return;
    }

    const rect = canvasRef.current.getBoundingClientRect();
    let x = e.clientX - rect.left;
    let y = e.clientY - rect.top;
    // keep new prompt inside canvas bounds
    const margin = 28;
    x = Math.max(margin, Math.min(rect.width - margin, x));
    y = Math.max(margin, Math.min(rect.height - margin, y));

    const clickedNode = nodes.find(
      (node) => Math.hypot(node.x - x, node.y - y) < 24
    );
    if (clickedNode) {
      setAddStopPrompt({ open: false });
      setAddStopMode(false);
      return;
    }

    if (!addStopMode) return;

    setAddStopPrompt({ open: true, x, y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const startConnection = (nodeId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (connecting?.from === nodeId) {
      setConnecting(null);
      return;
    }
    setConnecting({ from: nodeId });
    setActiveNodeId(nodeId);
  };

  // connection prompt overlay state
  const [connPrompt, setConnPrompt] = useState<{ open: boolean; from?: string; to?: string; x?: number; y?: number }>({ open: false });

  const openConnectionPrompt = (from: string, to: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.max(8, Math.min(rect.width - 8, e.clientX - rect.left));
    const y = Math.max(8, Math.min(rect.height - 8, e.clientY - rect.top));
    setConnPrompt({ open: true, from, to, x, y });
  };

  const confirmDeleteConnection = (from?: string, to?: string) => {
    if (!from || !to) return setConnPrompt({ open: false });
    deleteConnection(from, to);
    setConnPrompt({ open: false });
  };

  const confirmAddStop = (from?: string, to?: string, clickX?: number, clickY?: number) => {
    if (!from || !to || !canvasRef.current) return setConnPrompt({ open: false });
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.max(28, Math.min(rect.width - 28, clickX ?? (rect.width / 2)));
    const y = Math.max(28, Math.min(rect.height - 28, clickY ?? (rect.height / 2)));
    const newNode: RouteNode = { id: makeNodeId(), label: 'Stop', x, y, type: 'stop' };
    // default color and icon for stop
    newNode.color = '#64748b';
    newNode.icon = 'map-pin';
    setNodes((prev) => [...prev, newNode]);
    setConnections((prev) => prev.flatMap((c) => (c.from === from && c.to === to) ? [{ from, to: newNode.id }, { from: newNode.id, to }] : [c]));
    // focus new node label for immediate edit
    setConnPrompt({ open: false });
    setEditingNodeId(newNode.id);
    setActiveNodeId(newNode.id);
  };

  const addStopAtPosition = (x?: number, y?: number) => {
    if (x == null || y == null) return setAddStopPrompt({ open: false });
    const nodeType: RouteNode['type'] = nodes.length === 0 ? 'start' : nodes.length === 1 ? 'finish' : 'stop';
    const defaultLabel = nodeType === 'start' ? 'Start' : nodeType === 'finish' ? 'Finish' : 'Stop';
    const newNode: RouteNode = { id: makeNodeId(), label: defaultLabel, x, y, type: nodeType };
    if (nodeType === 'start') {
      newNode.color = '#10b981';
      newNode.icon = 'play';
    } else if (nodeType === 'finish') {
      newNode.color = '#ef4444';
      newNode.icon = 'flag';
    } else {
      newNode.color = '#64748b';
      newNode.icon = 'map-pin';
    }
    setNodes((prev) => [...prev, newNode]);
    setAddStopPrompt({ open: false });
    setAddStopMode(false);
    setEditingNodeId(newNode.id);
    setActiveNodeId(newNode.id);
  };

  const finishConnection = (toNodeId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!connecting || connecting.from === toNodeId) {
      setConnecting(null);
      return;
    }

    // simple connection from node center edges
    const exists = connections.some(
      (c) => (c.from === connecting.from && c.to === toNodeId) || (c.from === toNodeId && c.to === connecting.from)
    );

    if (!exists) {
      setConnections((prev) => [...prev, { from: connecting.from, to: toNodeId }]);
    }
    setConnecting(null);
    setActiveNodeId(toNodeId);
  };

  const deleteNode = (nodeId: string) => {
    setNodes((prev) => prev.filter((n) => n.id !== nodeId));
    setConnections((prev) =>
      prev.filter((c) => c.from !== nodeId && c.to !== nodeId)
    );
  };

  const deleteConnection = (from: string, to: string) => {
    setConnections((prev) =>
      prev.filter((c) => !(c.from === from && c.to === to))
    );
  };

  const updateNodeLabel = (nodeId: string, label: string) => {
    setNodes((prev) =>
      prev.map((n) => (n.id === nodeId ? { ...n, label } : n))
    );
  };

  const setNodeType = (nodeId: string, type: 'start' | 'stop' | 'finish') => {
    // Only allow one start and one finish
    if (type === 'start') {
      setNodes((prev) =>
        prev.map((n) =>
          n.id === nodeId
            ? { ...n, type: 'start', icon: 'play' }
            : n.type === 'start'
            ? { ...n, type: 'stop', icon: 'map-pin' }
            : n
        )
      );
    } else if (type === 'finish') {
      setNodes((prev) =>
        prev.map((n) =>
          n.id === nodeId
            ? { ...n, type: 'finish', icon: 'flag' }
            : n.type === 'finish'
            ? { ...n, type: 'stop', icon: 'map-pin' }
            : n
        )
      );
    } else {
      setNodes((prev) =>
        prev.map((n) =>
          n.id === nodeId ? { ...n, type: 'stop', icon: 'map-pin' } : n
        )
      );
    }
  };

  const iconOptions = [
    { key: 'play', icon: <Play className="h-5 w-5" />, label: 'Play' },
    { key: 'flag', icon: <Flag className="h-5 w-5" />, label: 'Flag' },
    { key: 'map-pin', icon: <MapPin className="h-5 w-5" />, label: 'Pin' },
    { key: 'star', icon: <Star className="h-5 w-5" />, label: 'Star' },
    { key: 'compass', icon: <Compass className="h-5 w-5" />, label: 'Compass' },
    { key: 'sparkles', icon: <Sparkles className="h-5 w-5" />, label: 'Sparkles' },
    { key: 'heart', icon: <Heart className="h-5 w-5" />, label: 'Heart' },
  ];

  const colorOptions = ['#10b981', '#ef4444', '#64748b', '#0ea5e9', '#f59e0b', '#a855f7', '#ec4899'];

  const nodeStyles = {
    start: { accent: 'from-cyan-500 to-sky-500', iconBg: 'bg-cyan-500/15 text-cyan-200', border: 'border-cyan-400/40' },
    stop: { accent: 'from-slate-700 to-slate-800', iconBg: 'bg-slate-700/70 text-slate-200', border: 'border-slate-600/40' },
    finish: { accent: 'from-rose-500 to-rose-600', iconBg: 'bg-rose-500/15 text-rose-200', border: 'border-rose-400/40' },
  };

  const iconMap: Record<string, JSX.Element> = {
    play: <Play className="h-5 w-5" />,
    flag: <Flag className="h-5 w-5" />,
    'map-pin': <MapPin className="h-5 w-5" />,
    star: <Star className="h-5 w-5" />,
    compass: <Compass className="h-5 w-5" />,
    sparkles: <Sparkles className="h-5 w-5" />,
    heart: <Heart className="h-5 w-5" />,
  };

  const orderedNodes = useMemo(() => {
    if (nodes.length === 0 || connections.length === 0) return nodes;
    const start = nodes.find((n) => n.type === 'start');
    const finish = nodes.find((n) => n.type === 'finish');
    if (!start || !finish) return nodes;

    const adjacency: Record<string, string[]> = {};
    nodes.forEach((node) => {
      adjacency[node.id] = [];
    });

    connections.forEach((conn) => {
      adjacency[conn.from]?.push(conn.to);
      adjacency[conn.to]?.push(conn.from);
    });

    const visited = new Set<string>();
    const path: RouteNode[] = [];
    let current = start;
    path.push(current);
    visited.add(current.id);

    while (current.id !== finish.id) {
      const nextId = adjacency[current.id].find((id) => !visited.has(id));
      if (!nextId) break;
      const nextNode = nodes.find((n) => n.id === nextId);
      if (!nextNode) break;
      path.push(nextNode);
      visited.add(nextNode.id);
      current = nextNode;
    }

    return current.id === finish.id ? path : nodes;
  }, [nodes, connections]);

  const startNode = nodes.find((n) => n.type === 'start');
  const finishNode = nodes.find((n) => n.type === 'finish');
  const stopNodes = nodes.filter((n) => n.type === 'stop');

  // No distance/ETA required for the simplified builder

  return (
    <div className="space-y-4">
      <style>{`@keyframes nodePulse { 0% { box-shadow: 0 0 0 0 var(--pulse-color); transform: scale(1); } 50% { box-shadow: 0 0 0 10px var(--pulse-color); transform: scale(1.02); } 100% { box-shadow: 0 0 0 0 var(--pulse-color); transform: scale(1); } } .node-pulse { animation: nodePulse ${pulseDuration} ease-in-out infinite; } @keyframes chase { 0% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: -26; } } .connection-chase { stroke-dasharray: 14 10; stroke-linecap: round; animation: chase 1.8s linear infinite; }`}</style>
      {/* Header with stats */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-300">Route Builder</p>
          <p className="mt-1 text-xs text-slate-400">Click to add nodes, drag between nodes to connect</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-4">
          <div className="rounded-2xl border border-cyan-400/20 bg-slate-950/85 px-3 py-2 text-center backdrop-blur-xl shadow-[0_10px_30px_rgba(15,23,42,0.25)]">
            <p className="text-[10px] uppercase tracking-[0.15em] text-cyan-300">Nodes</p>
            <p className="text-sm font-semibold text-cyan-100">{nodes.length}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setAddStopMode((current) => !current);
              setAddStopPrompt({ open: false });
              setConnecting(null);
            }}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${addStopMode ? 'border-cyan-300 bg-cyan-500/90 text-white shadow-lg shadow-cyan-500/15' : 'border-cyan-500/90 bg-cyan-500/90 text-white hover:border-cyan-300 hover:bg-cyan-600/90'}`}
          >
            {addStopMode ? 'Place stop' : 'Add stop'}
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div
        ref={canvasRef}
        onClick={handleCanvasClick}
        onMouseMove={handleMouseMove}
        className="relative h-96 overflow-visible rounded-[1.5rem] border border-white/10 bg-slate-950/95 shadow-[0_30px_80px_rgba(15,23,42,0.35)] backdrop-blur-xl cursor-crosshair"
        style={{ backgroundImage: 'radial-gradient(circle at 12% 18%, rgba(56,189,248,0.30), transparent 20%), radial-gradient(circle at 88% 22%, rgba(129,140,248,0.22), transparent 15%), radial-gradient(circle at 38% 72%, rgba(16,185,129,0.14), transparent 20%), radial-gradient(circle at 70% 60%, rgba(236,72,153,0.12), transparent 18%), linear-gradient(180deg, rgba(15,23,42,0.95), rgba(10,15,36,0.99))' }}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,0.24),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(168,85,247,0.18),transparent_24%),radial-gradient(circle_at_50%_50%,rgba(16,185,129,0.16),transparent_20%)] opacity-95" />
        {/* SVG for connections */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          {/* Draw connections as gradient links (from node color → to node color) */}
          <defs>
            {/* gradients are created per connection dynamically below */}
          </defs>
          {connections.map((conn) => {
            const fromNode = nodes.find((n) => n.id === conn.from);
            const toNode = nodes.find((n) => n.id === conn.to);
            if (!fromNode || !toNode) return null;
            // compute points slightly outside the square so links start at rings
            const halfSize = 22;
            const angle = Math.atan2(toNode.y - fromNode.y, toNode.x - fromNode.x);
            const fromPt = { x: fromNode.x + Math.cos(angle) * (halfSize + 6), y: fromNode.y + Math.sin(angle) * (halfSize + 6) };
            const defaultToAngle = Math.atan2(fromNode.y - toNode.y, fromNode.x - toNode.x);
            const toPt = { x: toNode.x + Math.cos(defaultToAngle) * (halfSize + 6), y: toNode.y + Math.sin(defaultToAngle) * (halfSize + 6) };
            const gradId = `grad-${conn.from}-${conn.to}`;
            const fromColor = (fromNode as RouteNode).color ?? '#06b6d4';
            const toColor = (toNode as RouteNode).color ?? '#ef4444';
            // If anchors are provided on the connection, use them for exact ring positions
            const connEx = conn as RouteConnectionEx;
            const fromAngle = typeof connEx.fromAnchor === 'number' ? connEx.fromAnchor : angle;
            const toAngle = typeof connEx.toAnchor === 'number' ? connEx.toAnchor : defaultToAngle;
            const fromPtExact = { x: fromNode.x + Math.cos(fromAngle) * (halfSize + 6), y: fromNode.y + Math.sin(fromAngle) * (halfSize + 6) };
            const toPtExact = { x: toNode.x + Math.cos(toAngle) * (halfSize + 6), y: toNode.y + Math.sin(toAngle) * (halfSize + 6) };

            return (
              <g key={`${conn.from}-${conn.to}`}>
                <defs>
                  <linearGradient id={gradId} gradientUnits="userSpaceOnUse" x1={fromPtExact.x} y1={fromPtExact.y} x2={toPtExact.x} y2={toPtExact.y}>
                    <stop offset="0%" stopColor={fromColor} />
                    <stop offset="100%" stopColor={toColor} />
                  </linearGradient>
                </defs>
                <line
                  x1={fromPtExact.x}
                  y1={fromPtExact.y}
                  x2={toPtExact.x}
                  y2={toPtExact.y}
                  stroke={`url(#${gradId})`}
                  strokeWidth="4"
                  strokeLinecap="round"
                  className="connection-chase"
                  pointerEvents="none"
                />
                {/* Clickable delete/tap zone */}
                <line
                  x1={fromPt.x}
                  y1={fromPt.y}
                  x2={toPt.x}
                  y2={toPt.y}
                  stroke="transparent"
                  strokeWidth="20"
                  className="cursor-pointer hover:stroke-rose-500/20"
                  onClick={(e) => openConnectionPrompt(conn.from, conn.to, e)}
                  style={{ pointerEvents: 'stroke' }}
                />
              </g>
            );
          })}

          {connecting && (() => {
            const fromNode = nodes.find((n) => n.id === connecting.from);
            if (!fromNode) return null;
            const anchorAngle = typeof connecting.anchor === 'number' ? connecting.anchor : Math.atan2(mousePos.y - fromNode.y, mousePos.x - fromNode.x);
            const halfSize = 22;
            const startX = fromNode.x + Math.cos(anchorAngle) * (halfSize + 6);
            const startY = fromNode.y + Math.sin(anchorAngle) * (halfSize + 6);
            return (
              <line
                x1={startX}
                y1={startY}
                x2={mousePos.x}
                y2={mousePos.y}
                stroke="rgba(148,163,184,0.45)"
                strokeWidth="3"
                strokeDasharray="6,6"
                pointerEvents="none"
              />
            );
          })()}
        </svg>

        {addStopPrompt.open && addStopPrompt.x != null && addStopPrompt.y != null && (
          <div
            className="absolute z-40 w-[220px] rounded-3xl border border-white/15 bg-white/10 p-4 shadow-2xl backdrop-blur-xl"
            style={{ left: `${addStopPrompt.x}px`, top: `${addStopPrompt.y}px`, transform: 'translate(-50%, -50%)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-sm font-semibold text-white">Add new stop?</p>
            <p className="mt-1 text-xs text-slate-300">Click confirm to place a stop here.</p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  addStopAtPosition(addStopPrompt.x, addStopPrompt.y);
                }}
                className="flex-1 rounded-xl bg-cyan-500 px-2 py-2 text-xs font-semibold text-white hover:bg-cyan-600"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setAddStopPrompt({ open: false });
                  setAddStopMode(false);
                }}
                className="flex-1 rounded-xl border border-white/15 bg-slate-950/90 px-2 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-900"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Nodes */}
        {nodes.map((node) => {
          const color = nodeStyles[node.type];
          return (
            <div
              key={node.id}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${node.x}px`, top: `${node.y}px`, ['--pulse-color' as any]: node.color ? `${node.color}33` : pulseColor }}
              onClick={(e) => {
                e.stopPropagation();
                setActiveNodeId((current) => (current === node.id ? null : node.id));
              }}
            >
              {/* Node card */}
              <div
                className={`relative z-10 w-28 rounded-[1.5rem] border-2 bg-white/10 shadow-[0_30px_60px_rgba(0,0,0,0.18)] backdrop-blur-xl transition-all duration-200 ${connecting?.from === node.id ? 'ring-2 ring-cyan-400/60 ring-offset-2 ring-offset-white/10' : ''} ${activeNodeId === node.id ? 'scale-[1.03] node-pulse' : 'hover:scale-[1.02]'}`}
                style={{ borderColor: node.color ? `${node.color}55` : undefined, ['--pulse-color' as any]: node.color ? `${node.color}33` : pulseColor }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (connecting?.from && connecting.from !== node.id) {
                    finishConnection(node.id, e);
                  }
                  setActiveNodeId((current) => (current === node.id ? null : node.id));
                }}
                onMouseDown={(e) => {
                  if (e.button !== 0) return;
                  e.preventDefault();
                  e.stopPropagation();
                  const startX = e.clientX;
                  const startY = e.clientY;
                  const startNodeX = node.x;
                  const startNodeY = node.y;

                  const handleMouseMove = (moveEvent: MouseEvent) => {
                    const dx = moveEvent.clientX - startX;
                    const dy = moveEvent.clientY - startY;
                    if (!canvasRef.current) return;
                    const rect = canvasRef.current.getBoundingClientRect();
                    const margin = 28;
                    const candidateX = Math.max(margin, Math.min(rect.width - margin, startNodeX + dx));
                    const candidateY = Math.max(margin, Math.min(rect.height - margin, startNodeY + dy));
                    setNodes((prev) =>
                      prev.map((n) =>
                        n.id === node.id
                          ? { ...n, x: candidateX, y: candidateY }
                          : n
                      )
                    );
                  };

                  const handleMouseUp = () => {
                    document.removeEventListener('mousemove', handleMouseMove);
                    document.removeEventListener('mouseup', handleMouseUp);
                  };

                  document.addEventListener('mousemove', handleMouseMove);
                  document.addEventListener('mouseup', handleMouseUp);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setEditingNodeId(node.id);
                  setEditingLabel(node.label);
                }}
              >
                <div className="relative flex min-h-[104px] flex-col items-center justify-center gap-1 px-3 py-3 text-center">
                  <div
                    className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-3xl shadow-lg ${!node.color ? nodeStyles[node.type].iconBg : ''}`}
                    style={{ backgroundColor: node.color ?? undefined, color: node.color ? getContrastColor(node.color) : undefined }}
                  >
                    {node.icon ? iconMap[node.icon] ?? iconMap['map-pin'] : iconMap[node.type === 'start' ? 'play' : node.type === 'finish' ? 'flag' : 'map-pin']}
                  </div>
                  <div className="text-[11px] uppercase tracking-[0.22em] text-slate-500">
                    {node.type === 'start' ? 'Start' : node.type === 'finish' ? 'Finish' : 'Stop'}
                  </div>
                </div>
              </div>

              {/* Label */}
              <div className="mt-2 w-28 text-center">
                {editingNodeId === node.id ? (
                  <input
                    autoFocus
                    type="text"
                    value={editingLabel}
                    onChange={(e) => setEditingLabel(e.target.value)}
                    onBlur={() => {
                      updateNodeLabel(node.id, editingLabel || 'Stop');
                      setEditingNodeId(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        updateNodeLabel(node.id, editingLabel || 'Stop');
                        setEditingNodeId(null);
                      }
                    }}
                    className="w-full rounded-2xl border border-white/15 bg-slate-950/95 px-2 py-2 text-xs text-white text-center outline-none"
                    onClick={(e) => e.stopPropagation()}
                  />
                ) : (
                  <button
                    onClick={() => {
                      setEditingNodeId(node.id);
                      setEditingLabel(node.label);
                    }}
                    className="w-full truncate text-sm font-semibold text-slate-300 hover:text-white transition"
                  >
                    {node.label}
                  </button>
                )}
              </div>
            </div>
          );
        })}

          {/* Connection dots are rendered inside each node to avoid positioning issues */}

        {/* Smart overlay: position relative to canvas, avoid overflow */}
        {activeNodeId && (() => {
          const node = nodes.find((n) => n.id === activeNodeId);
          if (!node || !canvasRef.current) return null;
          const rect = canvasRef.current.getBoundingClientRect();
          const overlayW = 180;
          const overlayH = 124;
          const margin = 8;
          let left = rect.left + node.x - overlayW / 2;
          left = Math.max(rect.left + margin, Math.min(rect.left + rect.width - overlayW - margin, left));
          // place above if too close to bottom
          let top = rect.top + node.y + 28;
          if (node.y + overlayH + 48 > rect.height) {
            top = rect.top + node.y - overlayH - 16;
          }
          const overlay = (
            <div
              style={{ position: 'fixed', left: `${left}px`, top: `${top}px` }}
              className="z-[9999] w-[180px] rounded-2xl border border-white/15 bg-slate-950/95 bg-gradient-to-br from-slate-950/90 via-slate-900/80 to-slate-950/95 p-3 shadow-[0_40px_100px_rgba(15,23,42,0.45)] backdrop-blur-xl"
            >
              <div className="flex gap-2">
                {!readOnly && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setEditingNodeId(node.id); setEditingLabel(node.label); setActiveNodeId(null); }}
                      className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-2 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); deleteNode(node.id); setActiveNodeId(null); }}
                      className="rounded-xl border border-rose-500 bg-rose-500/15 px-2 py-2 text-xs font-semibold text-white hover:bg-rose-500/25"
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
              <div className="mt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-200">Color</span>
                  <span className="text-[10px] uppercase tracking-[0.24em] text-slate-300">Tap to apply</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {colorOptions.map((colorOption) => (
                    <button
                      key={colorOption}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setNodes((prev) => prev.map((n) => (n.id === node.id ? { ...n, color: colorOption } : n)));
                      }}
                      className={`h-8 w-8 rounded-full border-2 transition ${node.color === colorOption ? 'border-white shadow-lg shadow-cyan-500/20' : 'border-transparent hover:scale-105'}`}
                      style={{ backgroundColor: colorOption }}
                      aria-label={`Select color ${colorOption}`}
                    />
                  ))}
                </div>
              </div>
              <div className="mt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-200">Icon</span>
                  <span className="text-[10px] uppercase tracking-[0.24em] text-slate-300">Select icon</span>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {iconOptions.map((option) => (
                    <button
                      key={option.key}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setNodes((prev) => prev.map((n) => (n.id === node.id ? { ...n, icon: option.key } : n)));
                      }}
                      className={`flex h-10 w-10 items-center justify-center rounded-2xl border transition ${node.icon === option.key ? 'border-cyan-400 bg-cyan-500/15 shadow-lg shadow-cyan-500/20' : 'border-white/15 bg-slate-950/90 hover:border-cyan-300 hover:bg-slate-900/90'}`}
                      aria-label={`Select ${option.label}`}
                    >
                      {option.icon}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); if (connecting?.from && connecting.from !== node.id) { finishConnection(node.id, e); } else { startConnection(node.id, e); } }}
                className="mt-3 w-full rounded-full border border-cyan-400 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-white transition hover:bg-cyan-400/20"
              >
                {connecting?.from === node.id ? 'Cancel' : connecting ? 'Connect' : 'Connect'}
              </button>
            </div>
          );
          return createPortal(overlay, document.body);
        })()}

        {/* Connection prompt overlay (delete or add stop) */}
          {connPrompt.open && connPrompt.from && connPrompt.to && (() => {
          if (!canvasRef.current) return null;
          const rect = canvasRef.current.getBoundingClientRect();
          const overlayW = 220;
          const overlayH = 92;
          const margin = 8;
          let left = rect.left + (connPrompt.x ?? 0) - overlayW / 2;
          left = Math.max(rect.left + margin, Math.min(rect.left + rect.width - overlayW - margin, left));
          let top = rect.top + (connPrompt.y ?? 0) - overlayH / 2;
          top = Math.max(rect.top + margin, Math.min(rect.top + rect.height - overlayH - margin, top));
          const overlay = (
            <div onClick={(e) => e.stopPropagation()} style={{ position: 'fixed', left: `${left}px`, top: `${top}px` }} className="z-[9999] w-[220px] rounded-2xl border border-white/15 bg-slate-950/95 bg-gradient-to-br from-slate-950/90 via-slate-900/80 to-slate-950/95 p-3 shadow-[0_40px_100px_rgba(15,23,42,0.45)] backdrop-blur-xl">
              <p className="text-sm text-white">Connection options</p>
              <p className="text-xs text-slate-300 mt-1">Delete link or insert a new stop at this point.</p>
              {!readOnly && (
                <div className="mt-3 flex gap-2">
                  <button onClick={(e) => { e.stopPropagation(); confirmDeleteConnection(connPrompt.from, connPrompt.to); }} className="flex-1 rounded-full bg-rose-500/95 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-500">Delete</button>
                  <button onClick={(e) => { e.stopPropagation(); confirmAddStop(connPrompt.from, connPrompt.to, connPrompt.x, connPrompt.y); }} className="flex-1 rounded-full border border-cyan-400/30 bg-cyan-500/20 px-3 py-2 text-xs font-semibold text-white transition hover:border-cyan-300 hover:bg-cyan-500/25">Add stop</button>
                </div>
              )}
            </div>
          );
          return createPortal(overlay, document.body);
        })()}

        {/* Empty state */}
        {nodes.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-slate-400">
            <Zap className="h-8 w-8 mb-2 opacity-50" />
            <p className="text-sm font-medium">Click anywhere to add the first stop</p>
            <p className="text-xs mt-1">Then add more stops and connect them</p>
          </div>
        )}
      </div>

      {/* Route Summary */}
      <div className="rounded-[1.5rem] border border-cyan-300/15 bg-gradient-to-br from-slate-900/95 via-slate-950/90 to-slate-900/95 p-4 shadow-[0_20px_40px_rgba(15,23,42,0.28)] backdrop-blur-xl">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-[0.15em] text-cyan-200/80">Route Summary</p>
            <div className="mt-3 space-y-2 text-white">
              {startNode && (
                <div className="flex items-center gap-2 text-sm text-cyan-200">
                  <span className="text-lg">▶</span>
                  <span>{startNode.label} (START)</span>
                </div>
              )}
              {stopNodes.length > 0 && (
                <div className="flex items-center gap-2 text-sm text-slate-200">
                  <span className="text-lg">◆</span>
                  <span>{stopNodes.length} stop{stopNodes.length !== 1 ? 's' : ''}</span>
                </div>
              )}
              {finishNode && (
                <div className="flex items-center gap-2 text-sm text-rose-300">
                  <span className="text-lg">◆</span>
                  <span>{finishNode.label} (FINISH)</span>
                </div>
              )}
              {nodes.length === 0 && (
                <div className="text-xs text-slate-300">No nodes added yet</div>
              )}
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={() => {
                if (onRouteSave) {
                  onRouteSave(orderedNodes, connections);
                }
              }}
              disabled={nodes.length < 2}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-cyan-500/95 px-3 py-2 text-xs font-semibold text-white transition hover:bg-cyan-600 disabled:bg-slate-700 disabled:text-slate-500"
            >
              <Plus className="h-4 w-4" />
              <span>Save</span>
            </button>
            <button
              onClick={() => {
                setNodes([]);
                setConnections([]);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-slate-950/75 px-3 py-2 text-xs font-semibold text-slate-100 transition hover:bg-slate-900"
            >
              <Trash2 className="h-4 w-4" />
              <span>Clear</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
