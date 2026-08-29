"use client";

import { useEffect, useRef, useState } from "react";
import {
  BusFront,
  CarFront,
  Globe2,
  Hotel,
  MapPinned,
  Plane,
  ShieldCheck,
  TrainFront,
} from "lucide-react";
import { useTranslation } from "react-i18next";

const NETWORK_ITEMS = [
  { key: "hotels", icon: Hotel },
  { key: "iranCoverage", icon: MapPinned },
  { key: "globalAccess", icon: Globe2 },
  { key: "mobility", icon: Plane },
  { key: "insurance", icon: ShieldCheck },
  { key: "dmc", icon: CarFront },
] as const;

export function TravelNetworkSection() {
  const { t, i18n } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const isPersian = i18n.language?.startsWith("fa");

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setIsVisible(true);
      },
      { threshold: 0.12 },
    );

    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="travel-network"
      dir={isPersian ? "rtl" : "ltr"}
      className="relative overflow-hidden border-b border-foreground/10 py-24 lg:py-32"
    >
      <div className="travel-network-grid absolute inset-0 pointer-events-none" aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-[1400px] px-6 lg:px-12">
        <div className={`travel-network-heading ${isVisible ? "is-visible" : ""}`}>
          <div className="mb-7 flex items-center gap-3 text-xs font-mono uppercase tracking-[0.2em] text-muted-foreground">
            <span className="h-px w-10 bg-cyan-500" />
            {t("travelNetwork.eyebrow")}
          </div>
          <h2 className="max-w-3xl whitespace-pre-line font-display text-4xl leading-none tracking-tight text-foreground sm:text-5xl lg:text-7xl">
            {t("travelNetwork.title")}
          </h2>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {NETWORK_ITEMS.map(({ key, icon: Icon }, index) => (
            <article
              key={key}
              className={`travel-network-item rounded-xl ${isVisible ? "is-visible" : ""}`}
              style={{ transitionDelay: `${160 + index * 75}ms` }}
            >
              <div className="flex items-start justify-between gap-5">
                <span className="travel-network-icon flex h-11 w-11 shrink-0 items-center justify-center border border-cyan-500/30 bg-cyan-500/10 text-cyan-500">
                  <Icon className="h-5 w-5" strokeWidth={1.4} />
                </span>
                <span className="font-mono text-[10px] tracking-[0.16em] text-muted-foreground/60">0{index + 1}</span>
              </div>
              <h3 className="mt-8 font-mono text-sm font-semibold uppercase tracking-[0.13em] text-foreground">
                {t(`travelNetwork.items.${key}.title`)}
              </h3>
              <p className="mt-4 text-sm leading-7 text-muted-foreground">
                {t(`travelNetwork.items.${key}.description`)}
              </p>
              {key === "mobility" && (
                <div className="mt-5 flex items-center gap-2 text-cyan-500/75" aria-hidden="true">
                  <Plane className="h-3.5 w-3.5" />
                  <TrainFront className="h-3.5 w-3.5" />
                  <BusFront className="h-3.5 w-3.5" />
                  <CarFront className="h-3.5 w-3.5" />
                </div>
              )}
              <span className="travel-network-rule mt-8 block h-px w-12 bg-cyan-500/60" />
            </article>
          ))}
        </div>
      </div>

      <style jsx>{`
        .travel-network-grid {
          background-image: linear-gradient(rgba(59, 130, 246, 0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(59, 130, 246, 0.045) 1px, transparent 1px);
          background-size: 76px 76px;
          mask-image: linear-gradient(90deg, transparent, black 12%, black 88%, transparent);
        }

        .travel-network-heading,
        .travel-network-item {
          opacity: 0;
          transform: translateY(24px);
          transition: opacity 700ms ease, transform 700ms cubic-bezier(.16, 1, .3, 1);
        }

        .travel-network-heading.is-visible,
        .travel-network-item.is-visible {
          opacity: 1;
          transform: translateY(0);
        }

        .travel-network-item {
          position: relative;
          min-height: 260px;
          padding: 28px;
          background: color-mix(in srgb, var(--background) 92%, transparent);
          transition-duration: 800ms;
        }

        .travel-network-item::after {
          content: "";
          position: absolute;
          inset: 0;
          border: 1px solid transparent;
          pointer-events: none;
          transition: border-color 300ms ease, background-color 300ms ease;
        }

        .travel-network-item:hover::after {
          border-color: rgba(34, 211, 238, 0.42);
          background: rgba(34, 211, 238, 0.035);
        }

        .travel-network-icon,
        .travel-network-rule {
          transition: transform 300ms ease, background-color 300ms ease, color 300ms ease;
        }

        .travel-network-item:hover .travel-network-icon {
          transform: translateY(-3px);
        }

        .travel-network-item:hover .travel-network-rule {
          width: 72px;
          background: rgb(34, 211, 238);
        }

        @media (prefers-reduced-motion: reduce) {
          .travel-network-heading,
          .travel-network-item {
            opacity: 1;
            transform: none;
            transition: none;
          }
        }
      `}</style>
    </section>
  );
}
