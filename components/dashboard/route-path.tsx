"use client";

import React from 'react';
import { MapPin, GripHorizontal } from 'lucide-react';

type RouteStop = {
  id: string;
  type: 'origin' | 'stop' | 'destination';
  label: string;
  location: string;
  lat: number;
  lng: number;
  distanceKm?: number;
};

type Props = {
  stops: RouteStop[];
  editingStopId: string | null;
  editingStopLabel: string;
  setEditingStopId: (id: string | null) => void;
  setEditingStopLabel: (v: string) => void;
  pendingEdits: Record<string, string>;
  setPendingEdits: (p: Record<string, string>) => void;
  reorderStopsById: (a: string, b: string) => void;
  draggingStopId: string | null;
  setDraggingStopId: (id: string | null) => void;
  draggingOverId: string | null;
  setDraggingOverId: (id: string | null) => void;
  updateRouteStopDistance: (stopId: string, value: string) => void;
};

export default function RoutePath({
  stops,
  editingStopId,
  editingStopLabel,
  setEditingStopId,
  setEditingStopLabel,
  pendingEdits,
  setPendingEdits,
  reorderStopsById,
  draggingStopId,
  setDraggingStopId,
  draggingOverId,
  setDraggingOverId,
  updateRouteStopDistance,
}: Props) {
  const n = stops.length;

  const getX = (i: number) => {
    if (n <= 1) return 50;
    return (i / (n - 1)) * 100;
  };

  return (
    <div className="rounded-[2rem] border border-slate-800 bg-slate-900/95 p-7 shadow-[0_30px_70px_rgba(15,23,42,0.35)]">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-400">Route path</p>
      <div className="mt-6 relative h-40">
        {/* SVG connector line */}
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1000 200" preserveAspectRatio="none">
          <defs>
            <linearGradient id="g" x1="0%" x2="100%">
              <stop offset="0%" stopColor="#0f1724" />
              <stop offset="50%" stopColor="#06b6d4" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#0f1724" />
            </linearGradient>
          </defs>
          <polyline
            fill="none"
            stroke="url(#g)"
            strokeWidth={6}
            points={stops
              .map((_, i) => `${(getX(i) / 100) * 1000},80`)
              .join(' ')}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="opacity-90"
          />
        </svg>

        {/* Nodes */}
        {stops.map((stop, i) => {
          const left = `${getX(i)}%`;
          return (
            <div
              key={stop.id}
              onDragEnter={() => setDraggingOverId(stop.id)}
              onDragOver={(e) => { e.preventDefault(); setDraggingOverId(stop.id); }}
              onDragLeave={() => setDraggingOverId(null)}
              onDrop={(e) => { e.preventDefault(); const dragId = e.dataTransfer.getData('text/plain'); if (dragId && dragId !== stop.id) reorderStopsById(dragId, stop.id); setDraggingStopId(null); setDraggingOverId(null); }}
              className="absolute top-4 -translate-x-1/2 flex flex-col items-center"
              style={{ left }}
            >
              <div className={`relative ${draggingOverId === stop.id ? 'scale-105 ring-2 ring-cyan-500' : ''}`}>
                <div
                  className={`h-16 w-16 rounded-full flex items-center justify-center border-2 text-lg font-semibold shadow-xl transform transition-transform ${
                    stop.type === 'origin'
                      ? 'border-cyan-400 bg-cyan-500/10 text-cyan-200'
                      : stop.type === 'destination'
                      ? 'border-emerald-400 bg-emerald-500/10 text-emerald-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  {stop.type === 'origin' ? 'A' : stop.type === 'destination' ? 'B' : i}
                </div>

                {/* Drag handle */}
                {stop.type === 'stop' && (
                  <button
                    draggable
                    onDragStart={(e) => { e.dataTransfer.setData('text/plain', stop.id); e.dataTransfer.effectAllowed = 'move'; setDraggingStopId(stop.id); }}
                    onDragEnd={() => { setDraggingStopId(null); setDraggingOverId(null); }}
                    className="absolute -right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-800/60 hover:bg-slate-700/80"
                    aria-label="Drag handle"
                  >
                    <GripHorizontal className="h-4 w-4 text-slate-300" />
                  </button>
                )}
              </div>

              <div className="mt-3 w-36 text-center text-xs text-slate-300">
                {editingStopId === stop.id ? (
                  <input
                    autoFocus
                    value={editingStopLabel}
                    onChange={(e) => setEditingStopLabel(e.target.value)}
                    onBlur={() => { setPendingEdits((p) => ({ ...p, [stop.id]: editingStopLabel })); setEditingStopId(null); }}
                    onKeyDown={(e) => { if (e.key === 'Enter') { setPendingEdits((p) => ({ ...p, [stop.id]: editingStopLabel })); setEditingStopId(null); } }}
                    className="w-full rounded-3xl border border-slate-700 bg-slate-900/80 px-2 py-1 text-xs text-white outline-none"
                  />
                ) : (
                  <div onClick={() => { setEditingStopId(stop.id); setEditingStopLabel(stop.label || ''); }} className="cursor-pointer truncate">{stop.label}</div>
                )}
              </div>

              {i > 0 && stop.distanceKm ? (
                <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-slate-900/80 px-2 py-1 text-[11px] text-slate-300">
                  <MapPin className="h-3 w-3 text-slate-300" />
                  +{stop.distanceKm} km
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="mt-6 grid gap-2 text-xs text-slate-300 sm:grid-cols-2">
        {stops.slice(1, -1).length > 0 ? (
          stops.slice(1, -1).map((stop) => (
            <div key={stop.id} className="rounded-full border border-slate-700 bg-slate-900/90 px-3 py-2 text-white">
              <span className="font-semibold text-slate-200">Via</span> {stop.label}
            </div>
          ))
        ) : (
          <div className="rounded-3xl border border-slate-800 bg-slate-950/95 px-3 py-3 text-slate-400">No intermediate stops have been added yet.</div>
        )}
      </div>
    </div>
  );
}
