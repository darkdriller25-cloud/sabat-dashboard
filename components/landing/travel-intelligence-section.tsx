"use client";

import { useEffect, useRef, useState } from "react";
import { Activity, ArrowUpRight, BarChart3, Database, Network } from "lucide-react";
import { useTranslation } from "react-i18next";

export function TravelIntelligenceSection() {
  const { t, i18n } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);
  const [activeInsight, setActiveInsight] = useState<number | null>(null);
  const hoveredInsight = useRef<number | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const isPersian = i18n.language?.startsWith("fa");

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setIsVisible(true);
      },
      { threshold: 0.18 },
    );

    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;

    const timer = window.setInterval(() => {
      if (hoveredInsight.current !== null) return;
      setActiveInsight((current) => current === null ? 0 : (current + 1) % 3);
    }, 4200);

    return () => window.clearInterval(timer);
  }, [isVisible]);

  return (
    <section
      ref={sectionRef}
      id="travel-intelligence"
      dir={isPersian ? "rtl" : "ltr"}
      className="relative overflow-hidden border-y border-foreground/10 py-24 lg:py-32"
    >
      <div className="travel-intelligence-grid absolute inset-0 pointer-events-none" aria-hidden="true" />
      <div className="relative z-10 mx-auto grid max-w-[1400px] gap-14 px-6 lg:grid-cols-[minmax(0,1fr)_minmax(420px,0.85fr)] lg:items-center lg:gap-24 lg:px-12">
        <div className={`travel-intelligence-copy ${isVisible ? "is-visible" : ""}`}>
          <div className="mb-7 flex items-center gap-3 text-xs font-mono uppercase tracking-[0.2em] text-muted-foreground">
            <span className="h-px w-10 bg-cyan-500" />
            {t("travelIntelligence.eyebrow")}
          </div>
          <h2 className="max-w-3xl font-display text-4xl leading-[0.98] tracking-tight text-foreground sm:text-5xl lg:text-7xl">
            {t("travelIntelligence.title")}
          </h2>
          <div className="mt-8 max-w-3xl space-y-5 text-justify text-base leading-8 text-muted-foreground lg:text-lg">
            <p>{t("travelIntelligence.paragraphOne")}</p>
            <p>{t("travelIntelligence.paragraphTwo")}</p>
          </div>
        </div>

        <div className={`travel-intelligence-panel ${isVisible ? "is-visible" : ""}`} aria-label={t("travelIntelligence.panelLabel")}>
          <div className="flex items-center justify-between border-b border-foreground/10 pb-5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-md border border-cyan-500/30 bg-cyan-500/10 text-cyan-500">
                <Activity className="h-4 w-4" />
              </span>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{t("travelIntelligence.panelLabel")}</p>
                <p className="mt-1 text-sm font-medium text-foreground">{t("travelIntelligence.panelStatus")}</p>
              </div>
            </div>
            <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-cyan-500">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_10px_currentColor]" />
              {t("travelIntelligence.live")}
            </span>
          </div>

          <div className="my-8 flex h-28 items-end gap-2 border-b border-foreground/10 pb-3">
            {[34, 48, 42, 68, 55, 74, 62, 88, 70, 96, 78, 100].map((height, index) => (
              <span
                key={index}
                className="travel-intelligence-bar flex-1 rounded-t-sm bg-gradient-to-t from-blue-600 to-cyan-400"
                style={{ height: `${height}%`, animationDelay: `${index * 45}ms` }}
              />
            ))}
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              { icon: Database, title: t("travelIntelligence.dataTitle"), description: t("travelIntelligence.dataDescription") },
              { icon: Network, title: t("travelIntelligence.insightTitle"), description: t("travelIntelligence.insightDescription") },
              { icon: BarChart3, title: t("travelIntelligence.optimizationTitle"), description: t("travelIntelligence.optimizationDescription") },
            ].map(({ icon: Icon, title, description }, index) => {
              const isActive = activeInsight === index;

              return (
              <button
                key={title}
                type="button"
                className={`travel-intelligence-card text-left ${isActive ? "is-active" : ""}`}
                onMouseEnter={() => {
                  hoveredInsight.current = index;
                  setActiveInsight(index);
                }}
                onMouseLeave={() => {
                  hoveredInsight.current = null;
                }}
                onFocus={() => {
                  hoveredInsight.current = index;
                  setActiveInsight(index);
                }}
                onBlur={() => {
                  hoveredInsight.current = null;
                }}
              >
                <Icon className="h-4 w-4 text-cyan-500" strokeWidth={1.5} />
                <span className="mt-3 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground">{title}</span>
                <span className={`travel-intelligence-card-description ${isActive ? "is-open" : ""}`}>{description}</span>
                <ArrowUpRight className={`mt-4 h-3.5 w-3.5 text-foreground/40 transition-transform duration-300 ${isActive ? "translate-x-1 -translate-y-1 text-cyan-500" : ""}`} />
              </button>
              );
            })}
          </div>
        </div>
      </div>

      <style jsx>{`
        .travel-intelligence-grid {
          background-image: linear-gradient(rgba(59, 130, 246, 0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(59, 130, 246, 0.06) 1px, transparent 1px);
          background-size: 76px 76px;
          mask-image: linear-gradient(90deg, transparent, black 18%, black 82%, transparent);
        }

        .travel-intelligence-copy,
        .travel-intelligence-panel {
          opacity: 0;
          transform: translateY(22px);
          transition: opacity 800ms ease, transform 800ms cubic-bezier(.16, 1, .3, 1);
        }

        .travel-intelligence-card {
          min-height: 132px;
          border: 1px solid color-mix(in srgb, var(--foreground) 10%, transparent);
          background: color-mix(in srgb, var(--foreground) 2.5%, transparent);
          padding: 14px;
          cursor: pointer;
          text-align: start;
          transition: border-color 300ms ease, background-color 300ms ease, box-shadow 300ms ease;
        }

        .travel-intelligence-card:hover,
        .travel-intelligence-card:focus-visible,
        .travel-intelligence-card.is-active {
          border-color: rgba(34, 211, 238, 0.55);
          background: rgba(34, 211, 238, 0.07);
          box-shadow: inset 0 2px 0 rgba(34, 211, 238, 0.7);
          outline: none;
        }

        .travel-intelligence-card-description {
          display: block;
          max-height: 0;
          overflow: hidden;
          opacity: 0;
          transform: translateY(-4px);
          transition: max-height 350ms ease, opacity 250ms ease, transform 350ms ease;
        }

        .travel-intelligence-card-description.is-open {
          max-height: 72px;
          margin-top: 8px;
          color: var(--muted-foreground);
          font-size: 0.75rem;
          line-height: 1.5;
          opacity: 1;
          transform: translateY(0);
        }

        .travel-intelligence-panel {
          transform: translateY(30px) translateX(18px);
          transition-delay: 120ms;
          border: 1px solid rgba(96, 165, 250, 0.2);
          border-radius: 8px;
          background: color-mix(in srgb, var(--background) 86%, transparent);
          padding: 24px;
          box-shadow: 0 24px 70px rgba(15, 40, 80, 0.12);
        }

        .travel-intelligence-copy.is-visible,
        .travel-intelligence-panel.is-visible {
          opacity: 1;
          transform: translateY(0) translateX(0);
        }

        .travel-intelligence-bar {
          transform-origin: bottom;
          animation: intelligence-bar 2.6s ease-in-out infinite alternate;
        }

        @keyframes intelligence-bar {
          from { opacity: 0.45; transform: scaleY(0.78); }
          to { opacity: 1; transform: scaleY(1); }
        }

        @media (prefers-reduced-motion: reduce) {
          .travel-intelligence-copy,
          .travel-intelligence-panel {
            opacity: 1;
            transform: none;
            transition: none;
          }
          .travel-intelligence-bar { animation: none; }
          .travel-intelligence-card-description { transition: none; }
        }
      `}</style>
    </section>
  );
}
