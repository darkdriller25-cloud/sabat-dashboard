"use client";

import { useEffect, useRef, useState, useId } from "react";
import { useTranslation } from "react-i18next";
import { BriefcaseBusiness, Building2, CarFront, UsersRound } from "lucide-react";

const BLUE = "#5B8CFF";

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);
  return reduced;
}

function DrawPath({ d, delay = 0, reduced, ...props }: { d: string; delay?: number; reduced: boolean; [key: string]: any }) {
  const ref = useRef<SVGPathElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced) {
      el.style.strokeDasharray = "none";
      el.style.strokeDashoffset = "0";
      return;
    }
    const len = el.getTotalLength();
    el.style.strokeDasharray = `${len}`;
    el.style.strokeDashoffset = `${len}`;
    void el.getBoundingClientRect();
    const t = setTimeout(() => {
      el.style.transition = "stroke-dashoffset 1.2s cubic-bezier(.65,0,.35,1)";
      el.style.strokeDashoffset = "0";
    }, delay);
    return () => clearTimeout(t);
  }, [d, delay, reduced]);
  return <path ref={ref} d={d} fill="none" {...props} />;
}

function FlightPath({ d, delay = 0, reduced, uid }: { d: string; delay?: number; reduced: boolean; uid: string }) {
  const ref = useRef<SVGPathElement>(null);
  const [flowing, setFlowing] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced) {
      el.style.strokeDasharray = "2 6";
      el.style.strokeDashoffset = "0";
      return;
    }
    const len = el.getTotalLength();
    el.style.strokeDasharray = `${len}`;
    el.style.strokeDashoffset = `${len}`;
    void el.getBoundingClientRect();
    const t = setTimeout(() => {
      el.style.transition = "stroke-dashoffset 1.2s cubic-bezier(.65,0,.35,1)";
      el.style.strokeDashoffset = "0";
    }, delay);
    const onEnd = () => {
      el.style.transition = "none";
      el.style.strokeDasharray = "2 7";
      setFlowing(true);
    };
    el.addEventListener("transitionend", onEnd);
    return () => {
      clearTimeout(t);
      el.removeEventListener("transitionend", onEnd);
    };
  }, [d, delay, reduced]);
  return (
    <path
      ref={ref}
      d={d}
      fill="none"
      stroke="var(--accent)"
      strokeWidth="1.1"
      strokeLinecap="round"
      opacity="0.5"
      filter={`url(#glow-${uid})`}
      className={flowing ? "sabat-flow" : ""}
    />
  );
}

function IGlyph({ x, y, height = 20, r = 5, delay = 0, reduced }: { x: number; y: number; height?: number; r?: number; delay?: number; reduced: boolean }) {
  const stemTop = y - height;
  return (
    <>
      <circle cx={x} cy={stemTop - r - 3} r={r} stroke="var(--line)" strokeWidth="1.6" fill="none" />
      <DrawPath d={`M${x},${stemTop} L${x},${y}`} delay={delay} reduced={reduced} stroke="var(--line)" strokeWidth="1.6" strokeLinecap="round" />
    </>
  );
}

function PlaneShape({ scale = 1, uid }: { scale?: number; uid: string }) {
  return (
    <g transform={`scale(${scale})`} filter={`url(#glow-${uid})`}>
      <path d="M14,0 L4,-2 L-13,-2 L-13,2 L4,2 Z" fill="var(--accent)" />
      <path d="M4,-1.4 L-4,-11 L-8,-11 L-1,-1.4 Z M4,1.4 L-4,11 L-8,11 L-1,1.4 Z" fill="var(--accent)" opacity="0.92" />
      <path d="M-8,-1 L-12,-5 L-14,-5 L-10,-1 Z M-8,1 L-12,5 L-14,5 L-10,1 Z" fill="var(--accent)" opacity="0.92" />
    </g>
  );
}

function Plane({ path, dur = "3.2s", delay = 0, reduced, scale = 1, uid }: { path: string; dur?: string; delay?: number; reduced: boolean; scale?: number; uid: string }) {
  return <PlaneShape scale={scale} uid={uid} />;
}

function IconShell({ children, floatDelay = 0, reduced, uid, accent = BLUE }: { children: React.ReactNode; floatDelay?: number; reduced: boolean; uid: string; accent?: string }) {
  return (
    <svg 
      viewBox="0 0 120 100" 
      width="140" 
      height="110" 
      preserveAspectRatio="xMidYMid meet"
      style={{ 
        overflow: "hidden",
        display: "block",
        "--accent": accent,
        "--line": "var(--icon-line)",
        "--line-dim": "var(--icon-line-dim)"
      } as React.CSSProperties}
    >
      <defs>
        <filter id={`glow-${uid}`} x="-150%" y="-150%" width="400%" height="400%">
          <feGaussianBlur stdDeviation="0.5" />
        </filter>
      </defs>
      <g
        className={undefined}
      >
        <g transform="translate(60, 50)">
          <g transform="translate(-60, -50)">
            {children}
          </g>
        </g>
      </g>
    </svg>
  );
}

const STROKE = { stroke: "var(--line)", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" };

function CorporateTravelVisual() {
  const reduced = useReducedMotion();
  const uid = useId();
  return (
    <IconShell floatDelay={0} reduced={reduced} uid={uid} accent={BLUE}>
      <g opacity="0.35" stroke="var(--line-dim)" strokeWidth="1.2" strokeLinecap="round">
        <path d="M8,70 L20,66" />
        <path d="M4,78 L18,73" />
      </g>

      <g>
        <DrawPath d="M44,55 Q26,38 10,32 Q22,44 44,58 Z" delay={40} reduced={reduced} stroke="var(--line)" strokeWidth="1.1" strokeLinejoin="round" fill="var(--accent)" fillOpacity="0.85" />
        <DrawPath d="M44,57 Q28,46 12,42 Q24,52 44,60 Z" delay={90} reduced={reduced} stroke="var(--line)" strokeWidth="1.1" strokeLinejoin="round" fill="var(--accent)" fillOpacity="0.65" />
        <DrawPath d="M44,59 Q30,54 16,52 Q26,58 44,62 Z" delay={140} reduced={reduced} stroke="var(--line)" strokeWidth="1.1" strokeLinejoin="round" fill="var(--accent)" fillOpacity="0.45" />
      </g>
      <g>
        <DrawPath d="M76,55 Q94,38 110,32 Q98,44 76,58 Z" delay={40} reduced={reduced} stroke="var(--line)" strokeWidth="1.1" strokeLinejoin="round" fill="var(--accent)" fillOpacity="0.85" />
        <DrawPath d="M76,57 Q92,46 108,42 Q96,52 76,60 Z" delay={90} reduced={reduced} stroke="var(--line)" strokeWidth="1.1" strokeLinejoin="round" fill="var(--accent)" fillOpacity="0.65" />
        <DrawPath d="M76,59 Q90,54 104,52 Q94,58 76,62 Z" delay={140} reduced={reduced} stroke="var(--line)" strokeWidth="1.1" strokeLinejoin="round" fill="var(--accent)" fillOpacity="0.45" />
      </g>

      <DrawPath d="M44,44 h32 a3,3 0 0 1 3,3 v18 a3,3 0 0 1 -3,3 h-32 a3,3 0 0 1 -3,-3 v-18 a3,3 0 0 1 3,-3 z" delay={260} reduced={reduced} {...STROKE} />
      <DrawPath d="M52,44 Q60,33 68,44" delay={420} reduced={reduced} {...STROKE} />
      <DrawPath d="M44,56 L76,56" delay={480} reduced={reduced} stroke="var(--line-dim)" strokeWidth="1.2" />
      <circle cx="52" cy="48.5" r="1.3" fill="var(--line)" />
      <circle cx="68" cy="48.5" r="1.3" fill="var(--line)" />
    </IconShell>
  );
}

function ExecutiveTravelVisual() {
  const reduced = useReducedMotion();
  const uid = useId();
  const route = "M40,72 C54,58 64,52 92,26";
  return (
    <IconShell floatDelay={0.4} reduced={reduced} uid={uid} accent={BLUE}>
      <g transform="translate(18, 0)">
        <circle cx="26" cy="29" r="6.5" style={STROKE} />
        <DrawPath d="M14,64 L15,42 a4,4 0 0 1 4,-4 h14 a4,4 0 0 1 4,4 l1,22 Z" delay={80} reduced={reduced} {...STROKE} />
        <DrawPath d="M15.5,40 L26,52 L36.5,40" delay={220} reduced={reduced} {...STROKE} />
        <DrawPath d="M26,40 L23.5,48 L26,56.5 L28.5,48 Z" delay={300} reduced={reduced} {...STROKE} fill="var(--accent)" fillOpacity="0.5" />

        <FlightPath d={route} delay={460} reduced={reduced} uid={uid} />
        <Plane path={route} delay={1.7} dur="3.4s" scale={1.15} reduced={reduced} uid={uid} />
      </g>
    </IconShell>
  );
}

function BusinessMobilityVisual() {
  const reduced = useReducedMotion();
  const uid = useId();
  return (
    <IconShell floatDelay={0.2} reduced={reduced} uid={uid} accent={BLUE}>
      <path d="M8,80 h100" stroke="var(--line-dim)" strokeWidth="1.4" strokeDasharray="6 5" opacity="0.35" />

      <g opacity="0.35" stroke="var(--line-dim)" strokeWidth="1.2" strokeLinecap="round">
        <path d="M10,58 L22,58" />
        <path d="M6,66 L20,66" />
      </g>

      <g>
        <DrawPath d="M28,64 L34,50 Q38,44 46,44 L58,44 Q64,44 68,50 L72,64 Z" delay={140} reduced={reduced} {...STROKE} />
        <DrawPath d="M20,64 h64 a4,4 0 0 1 4,4 v6 a2,2 0 0 1 -2,2 h-68 a2,2 0 0 1 -2,-2 v-6 a4,4 0 0 1 4,-4 z" delay={260} reduced={reduced} {...STROKE} />
        <DrawPath d="M46,44 L48,58 M58,44 L56,58" delay={380} reduced={reduced} stroke="var(--line-dim)" strokeWidth="1.1" />

        <g>
          <circle cx="32" cy="76" r="6.5" style={STROKE} />
          <path d="M32,71 L32,81 M27,76 L37,76" stroke="var(--line)" strokeWidth="1.1" />
        </g>
        <g>
          <circle cx="64" cy="76" r="6.5" style={STROKE} />
          <path d="M64,71 L64,81 M59,76 L69,76" stroke="var(--line)" strokeWidth="1.1" />
        </g>
      </g>
    </IconShell>
  );
}

function GroupTravelVisual() {
  const reduced = useReducedMotion();
  const uid = useId();
  const route = "M10,38 C28,16 52,14 96,28";
  return (
    <IconShell floatDelay={0.9} reduced={reduced} uid={uid} accent={BLUE}>
      <g transform="translate(12, 0)">
        <FlightPath d={route} delay={200} reduced={reduced} uid={uid} />
        <Plane path={route} delay={1} dur="3.2s" reduced={reduced} uid={uid} />

        <IGlyph x={20} y={76} height={14} r={4} delay={560} reduced={reduced} />
        <IGlyph x={34} y={78} height={18} r={4.5} delay={640} reduced={reduced} />
        <IGlyph x={48} y={76} height={14} r={4} delay={720} reduced={reduced} />
      </g>
    </IconShell>
  );
}

function AnimatedVisual({ type }: { type: string }) {
  const icons = {
    corporate: BriefcaseBusiness,
    executive: Building2,
    mobility: CarFront,
    group: UsersRound,
  } as const;
  const Icon = icons[type as keyof typeof icons] ?? BriefcaseBusiness;

  return (
    <div className="solution-icon" aria-hidden="true">
      <span className="solution-icon-grid" />
      <Icon className="solution-icon-glyph" strokeWidth={1.5} />
      <span className="solution-icon-status" />
    </div>
  );
}

function getSolutions(t: (key: string) => string) {
  return [
    {
      number: "01",
      title: t("solutions.corporate.title"),
      bold: t("solutions.corporate.bold"),
      description: t("solutions.corporate.description"),
      tags: t("solutions.corporate.tags", { returnObjects: true }) as string[],
      visual: "corporate",
    },
    {
      number: "02",
      title: t("solutions.executive.title"),
      bold: t("solutions.executive.bold"),
      description: t("solutions.executive.description"),
      tags: t("solutions.executive.tags", { returnObjects: true }) as string[],
      visual: "executive",
    },
    {
      number: "03",
      title: t("solutions.mobility.title"),
      bold: t("solutions.mobility.bold"),
      description: t("solutions.mobility.description"),
      tags: t("solutions.mobility.tags", { returnObjects: true }) as string[],
      visual: "mobility",
    },
    {
      number: "04",
      title: t("solutions.group.title"),
      bold: t("solutions.group.bold"),
      description: t("solutions.group.description"),
      tags: t("solutions.group.tags", { returnObjects: true }) as string[],
      visual: "group",
    },
  ];
}

function FeatureGrid({ features }: { features: Array<{ number: string; title: string; bold: string; description: string; tags: string[]; visual: string }> }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(0);

  const handleClick = (index: number) => {
    setActiveIndex(index);
  };

  return (
    <>
      {features.map((feature, idx) => {
        const isActive = activeIndex === idx;

        return (
          <div
            key={feature.number}
            onClick={() => handleClick(idx)}
            className={`relative select-none overflow-hidden rounded-lg border p-8 md:p-10 min-h-[190px] cursor-pointer transition-all duration-300 ease-out mb-6 group ${
              isActive 
                ? "z-30 border-cyan-400/70 dark:border-cyan-400/60 bg-cyan-50/40 dark:bg-cyan-950/20" 
                : "border-foreground/10 bg-background/35 hover:border-foreground/25 hover:bg-background/60"
            }`}
            style={{
              boxShadow: isActive
                ? "0 12px 28px -18px rgba(34, 197, 230, 0.65)"
                : "none",
              transition: "border-color 300ms ease, background-color 300ms ease, box-shadow 300ms ease",
            }}
          >
            <div className="flex items-center justify-between gap-8">
              {/* Icon container */}
              <div className="flex-shrink-0 flex items-center justify-center">
                <div 
                    className={`w-[128px] h-[128px] overflow-hidden transition-colors duration-300 flex items-center justify-center rounded-md border ${
                    isActive 
                      ? "border-cyan-400/40 bg-cyan-100/60 dark:bg-cyan-950/40" 
                      : "border-foreground/10 bg-foreground/[0.03] group-hover:border-foreground/20"
                  }`}
                >
                  <div className="flex items-center justify-center w-full h-full">
                    <AnimatedVisual type={feature.visual} />
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-3 mb-2">
                  <span className={`inline-block text-xs font-bold tracking-widest transition-all duration-700 ${
                    isActive 
                      ? "text-cyan-600 dark:text-cyan-400" 
                      : "text-slate-400 dark:text-slate-500"
                  }`}>
                    {feature.number}
                  </span>
                  <div className={`flex-grow h-px transition-all duration-700 ${
                    isActive 
                      ? "bg-cyan-300 dark:bg-cyan-500/50" 
                      : "bg-slate-200 dark:bg-slate-700"
                  }`}></div>
                </div>

                <h3 className={`font-black tracking-widest transition-all duration-700 ${
                  isActive 
                    ? "text-2xl md:text-3xl text-slate-900 dark:text-white" 
                    : "text-xl md:text-2xl text-slate-800 dark:text-slate-200 group-hover:text-slate-900 dark:group-hover:text-white"
                }`}>
                  {feature.title}
                </h3>

                <p className={`transition-all duration-700 font-semibold leading-relaxed ${
                  isActive
                    ? "mt-3 text-base text-slate-700 dark:text-slate-300 opacity-100" 
                    : "mt-2 text-sm text-slate-600 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-300"
                }`}>
                  {feature.bold}
                </p>

                <p className={`transition-all duration-700 font-light leading-relaxed ${
                  isActive
                    ? "mt-3 text-base text-slate-600 dark:text-slate-400 opacity-100" 
                    : "mt-2 text-sm text-slate-500 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-400"
                }`}>
                  {feature.description}
                </p>

                <div className={`flex flex-wrap gap-2 transition-all duration-700 ${
                  isActive ? "mt-4" : "mt-2"
                }`}>
                  {feature.tags.map((tag, i) => (
                    <span
                      key={i}
                      className={`text-xs font-semibold px-3 py-1 rounded-full transition-all duration-700 ${
                        isActive
                          ? "bg-cyan-100 dark:bg-cyan-900/40 text-cyan-700 dark:text-cyan-300"
                          : "bg-slate-100 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 group-hover:bg-cyan-50 dark:group-hover:bg-cyan-900/20"
                      }`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>


              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

export function FeaturesSection() {
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);
  const solutions = getSolutions(t);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setIsVisible(true);
      },
      { threshold: 0.1 }
    );

    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="services" ref={sectionRef} className="relative py-24 lg:py-32">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
        <div className="mb-16 lg:mb-20">
          <h2
            className={`text-4xl font-display tracking-tight transition-all duration-700 lg:text-6xl ${
              isVisible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
            }`}
          >
            {t("solutions.title")}
          </h2>
          <h3
            className={`text-xl md:text-2xl font-bold text-slate-800 dark:text-slate-200 mt-4 transition-all duration-700 ${
              isVisible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0" 
            }`}
          >
            {t("solutions.subtitle")}
          </h3>
          <p
            className={`text-base md:text-lg text-slate-600 dark:text-slate-400 mt-4 max-w-3xl leading-relaxed transition-all duration-700 ${
              isVisible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
            }`}
          >
            {t("solutions.intro")}
          </p>
        </div>

        <div className="mb-10">
          <FeatureGrid features={solutions} />
        </div>
      </div>
    </section>
  );
}
