"use client";

import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import { feature } from "topojson-client";

type LonLat = [number, number];

interface CityMeta {
  name: string;
  coord: LonLat;
}

interface Node {
  city: CityMeta;
  coord: LonLat;
  life: number;
  duration: number;
}

interface Flight {
  source: LonLat;
  sourceName: string;
  target: LonLat;
  targetName: string;
  progress: number;
  speed: number;
}

const CITY_META: CityMeta[] = [
  { name: "New York", coord: [-73.78, 40.64] },
  { name: "London", coord: [-0.45, 51.47] },
  { name: "Paris", coord: [2.55, 49.01] },
  { name: "Tokyo", coord: [139.78, 35.55] },
  { name: "Singapore", coord: [103.99, 1.36] },
  { name: "Dubai", coord: [55.36, 25.25] },
  { name: "Los Angeles", coord: [-118.41, 33.94] },
  { name: "Sydney", coord: [151.18, -33.95] },
  { name: "Rio", coord: [-43.25, -22.81] },
  { name: "Delhi", coord: [77.1, 28.56] },
  { name: "Beijing", coord: [116.6, 40.08] },
  { name: "Moscow", coord: [37.41, 55.97] },
  { name: "Mexico City", coord: [-99.07, 19.44] },
  { name: "Cape Town", coord: [18.6, -33.97] },
  { name: "Toronto", coord: [-79.63, 43.68] },
  { name: "Berlin", coord: [13.29, 52.56] },
];

function randomCity(): CityMeta {
  return CITY_META[Math.floor(Math.random() * CITY_META.length)];
}

function makeFlight(): Flight {
  const sourceCity = randomCity();
  let targetCity = randomCity();
  while (targetCity.name === sourceCity.name) targetCity = randomCity();
  return {
    source: sourceCity.coord,
    sourceName: sourceCity.name,
    target: targetCity.coord,
    targetName: targetCity.name,
    progress: 0,
    speed: 0.06 + Math.random() * 0.05,
  };
}

export function AnimatedSphere({
  size = 640,
  rotationSpeed = 6,
  nodeCount = 14,
  flightCount = 5,
  className,
  style,
}: {
  size?: number;
  rotationSpeed?: number;
  nodeCount?: number;
  flightCount?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [worldData, setWorldData] = useState<any[]>([]);
  const rotationLonRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });
  const nodesRef = useRef<Node[]>([]);
  const flightsRef = useRef<Flight[]>([]);
  const rafRef = useRef<number>(0);
  const configRef = useRef({ rotationSpeed });

  configRef.current.rotationSpeed = rotationSpeed;

  const width = size;
  const height = size;

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json");
        const world: any = await res.json();
        const countries = feature(world, world.objects.countries).features;
        if (!cancelled) setWorldData(countries);
      } catch (error) {
        console.error("[Globe] Error loading world data:", error);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    nodesRef.current = Array.from({ length: nodeCount }, () => {
      const city = randomCity();
      return {
        city,
        coord: city.coord,
        life: Math.random(),
        duration: 2.5 + Math.random() * 3,
      };
    });
    flightsRef.current = Array.from({ length: flightCount }, () => {
      const f = makeFlight();
      f.progress = Math.random();
      return f;
    });
  }, [nodeCount, flightCount]);

  useEffect(() => {
    if (worldData.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    // Keep the large globe at CSS resolution so high-DPI screens do not
    // multiply every D3 path operation and canvas pixel by four.
    const dpr = 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    context.scale(dpr, dpr);

    const projection = d3
      .geoOrthographic()
      .scale(width / 2 - 30)
      .translate([width / 2, height / 2])
      .clipAngle(90)
      .precision(0.2);

    const path = d3.geoPath(projection, context);
    const graticule = d3.geoGraticule10();

    let last = performance.now();
    let isVisible = false;

    const isCoordinateVisible = (coord: LonLat) => {
      const r = projection.rotate();
      const center: LonLat = [-r[0], -r[1]];
      return d3.geoDistance(coord, center) < Math.PI / 2;
    };

    const frame = (now: number) => {
      if (!isVisible || document.hidden) {
        rafRef.current = 0;
        return;
      }
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const isDarkMode = document.documentElement.classList.contains("dark");

      const palette = isDarkMode
        ? {
            glowInner: "rgba(56, 118, 185, 0.08)",
            glowOuter: "rgba(10, 18, 28, 0.02)",
            grid: "rgba(120, 160, 210, 0.14)",
            land: "rgba(150, 190, 235, 0.32)",
            border: "rgba(120, 170, 220, 0.55)",
            node: "rgba(96, 165, 250, 0.95)",
            nodeGlow: "rgba(59, 130, 246, 0.12)",
            route: "rgba(96, 165, 250, 0.85)",
            routeFaint: "rgba(90, 150, 220, 0.18)",
            label: "rgba(228, 240, 255, 0.95)",
            tooltip: "rgba(12, 17, 27, 0.82)",
          }
        : {
            glowInner: "rgba(118, 177, 255, 0.05)",
            glowOuter: "rgba(255, 255, 255, 0.02)",
            grid: "rgba(75, 120, 170, 0.18)",
            land: "rgba(56, 123, 200, 0.34)",
            border: "rgba(76, 124, 185, 0.7)",
            node: "rgba(34, 115, 220, 0.95)",
            nodeGlow: "rgba(77, 142, 234, 0.14)",
            route: "rgba(28, 96, 190, 0.8)",
            routeFaint: "rgba(84, 129, 196, 0.2)",
            label: "rgba(18, 27, 40, 0.98)",
            tooltip: "rgba(240, 246, 255, 0.9)",
          };

      rotationLonRef.current = (rotationLonRef.current + dt * configRef.current.rotationSpeed) % 360;
      const pc = pointerCurrentRef.current;
      const pt = pointerRef.current;
      pc.x += (pt.x - pc.x) * 0.06;
      pc.y += (pt.y - pc.y) * 0.06;

      const lambda = rotationLonRef.current + pc.x * 18;
      const phi = -18 + pc.y * -18;
      projection.rotate([lambda, phi]);

      context.clearRect(0, 0, width, height);

      context.save();
      context.beginPath();
      path({ type: "Sphere" } as any);
      context.clip();

      const glow = context.createRadialGradient(
        width / 2,
        height / 2,
        width * 0.18,
        width / 2,
        height / 2,
        width * 0.8,
      );
      glow.addColorStop(0, palette.glowInner);
      glow.addColorStop(0.7, palette.glowOuter);
      glow.addColorStop(1, "rgba(255,255,255,0)");
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);

      context.beginPath();
      path(graticule);
      context.strokeStyle = palette.grid;
      context.lineWidth = 0.6;
      context.stroke();

      context.beginPath();
      for (const c of worldData) path(c);
      context.strokeStyle = palette.land;
      context.lineWidth = 0.7;
      context.stroke();
      context.restore();

      context.beginPath();
      path({ type: "Sphere" } as any);
      context.strokeStyle = palette.border;
      context.lineWidth = 1.2;
      context.stroke();

      const flights = flightsRef.current;
      for (const fl of flights) {
        fl.progress += fl.speed * dt;
        if (fl.progress >= 1) {
          Object.assign(fl, makeFlight());
          continue;
        }
        const interp = d3.geoInterpolate(fl.source, fl.target);

        const fullArc = {
          type: "LineString",
          coordinates: d3.range(0, 1.001, 1 / 48).map((s) => interp(s)),
        };
        context.beginPath();
        path(fullArc as any);
        context.strokeStyle = palette.routeFaint;
        context.lineWidth = 0.8;
        context.stroke();

        const traveled = {
          type: "LineString",
          coordinates: d3.range(0, fl.progress + 0.0001, 1 / 96).map((s) => interp(Math.min(s, fl.progress))),
        };
        context.beginPath();
        path(traveled as any);
        context.strokeStyle = palette.route;
        context.lineWidth = 1.4;
        context.stroke();

        const pos = interp(fl.progress);
        if (isCoordinateVisible(pos)) {
          const p = projection(pos);
          const ahead = interp(Math.min(fl.progress + 0.01, 1));
          const pa = projection(ahead);
          if (p && pa) {
            const angle = Math.atan2(pa[1] - p[1], pa[0] - p[0]);
            context.save();
            context.translate(p[0], p[1]);
            context.rotate(angle);
            context.beginPath();
            context.moveTo(7, 0);
            context.lineTo(-4, 3.4);
            context.lineTo(-1.5, 0);
            context.lineTo(-4, -3.4);
            context.closePath();
            context.fillStyle = "#e6f0ff";
            context.fill();
            context.restore();
          }
        }

        for (const end of [fl.source, fl.target]) {
          if (!isCoordinateVisible(end)) continue;
          const pe = projection(end);
          if (!pe) continue;
          context.beginPath();
          context.arc(pe[0], pe[1], 2, 0, Math.PI * 2);
          context.fillStyle = "rgba(147, 197, 253, 0.9)";
          context.fill();
        }
      }

      const nodes = nodesRef.current;
      for (const n of nodes) {
        n.life += dt / n.duration;
        if (n.life >= 1) {
          const city = randomCity();
          n.city = city;
          n.coord = city.coord;
          n.life = 0;
          n.duration = 2.5 + Math.random() * 3;
        }
        if (!isCoordinateVisible(n.coord)) continue;
        const p = projection(n.coord);
        if (!p) continue;

        const fade = Math.sin(n.life * Math.PI);
        const r = 2 + fade * 2.5;

        context.beginPath();
        context.arc(p[0], p[1], r * 3, 0, Math.PI * 2);
        context.fillStyle = palette.nodeGlow;
        context.fill();

        context.beginPath();
        context.arc(p[0], p[1], r, 0, Math.PI * 2);
        context.fillStyle = palette.node;
        context.fill();

        if (fade > 0.32) {
          const label = n.city.name;
          context.font = "12px sans-serif";
          const textWidth = context.measureText(label).width + 12;
          const boxX = p[0] + 10;
          const boxY = p[1] - 22;

          context.fillStyle = palette.tooltip;
          context.strokeStyle = palette.border;
          context.lineWidth = 1;
          context.beginPath();
          context.roundRect(boxX, boxY, textWidth, 20, 8);
          context.fill();
          context.stroke();

          context.fillStyle = palette.label;
          context.textAlign = "left";
          context.textBaseline = "middle";
          context.fillText(label, boxX + 6, boxY + 10);
        }
      }

      rafRef.current = requestAnimationFrame(frame);
    };

    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (isVisible && !document.hidden && !rafRef.current) {
        last = performance.now();
        rafRef.current = requestAnimationFrame(frame);
      }
    });
    const handleVisibilityChange = () => {
      if (!document.hidden && isVisible && !rafRef.current) {
        last = performance.now();
        rafRef.current = requestAnimationFrame(frame);
      }
    };

    observer.observe(canvas);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      cancelAnimationFrame(rafRef.current);
    };
  }, [worldData, width, height]);

  const handlePointerMove = (event: React.PointerEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current = {
      x: (event.clientX - rect.left) / rect.width - 0.5,
      y: (event.clientY - rect.top) / rect.height - 0.5,
    };
  };

  const handlePointerLeave = () => {
    pointerRef.current = { x: 0, y: 0 };
  };

  return (
    <div
      className={className}
      style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        maxWidth: "100%",
        aspectRatio: "1 / 1",
        ...style,
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          width: "100%",
          height: "100%",
          maxHeight: "100%",
          touchAction: "none",
        }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      />
    </div>
  );
}
