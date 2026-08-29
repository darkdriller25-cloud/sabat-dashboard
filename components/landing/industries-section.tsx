"use client";

import { useEffect, useRef, useState } from "react";
import {
  BriefcaseBusiness,
  Cpu,
  HardHat,
  HeartPulse,
  Pill,
  ScanSearch,
  Zap,
  Check,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";

type Industry = {
  number: string;
  key: string;
  icon: LucideIcon;
};

const industries: Industry[] = [
  {
    number: "01",
    key: "pharmaceutical",
    icon: Pill,
  },
  {
    number: "02",
    key: "healthcare",
    icon: HeartPulse,
  },
  {
    number: "03",
    key: "technology",
    icon: Cpu,
  },
  {
    number: "04",
    key: "engineering",
    icon: HardHat,
  },
  {
    number: "05",
    key: "energy",
    icon: Zap,
  },
  {
    number: "06",
    key: "consulting",
    icon: BriefcaseBusiness,
  },
];

export function IndustriesSection() {
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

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
    <section
      id="industries"
      ref={sectionRef}
      className="relative py-24 lg:py-32 border-y border-foreground/10"
    >
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="mb-16 lg:mb-20">
            <span className="inline-flex items-center gap-3 text-sm font-sans text-muted-foreground mb-6">
            <span className="w-8 h-px bg-foreground/30" />
            {t("industriesSection.eyebrow")}
          </span>
          <h2
            className={`text-4xl lg:text-6xl font-display tracking-tight transition-all duration-700 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            }`}
          >
            {t("industriesSection.title")}
            <br />
            <span className="text-muted-foreground">{t("industriesSection.subtitle")}</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-6">
          {industries.map((industry, index) => {
            const Icon = industry.icon;
            return (
            <div
              key={industry.key}
              className={`group relative transition-all duration-700 ${
                isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
              }
              hover-lift overflow-hidden p-7 lg:p-9 border border-foreground/10 rounded-2xl hover:border-foreground/30 hover:bg-foreground/2.5 bg-background/50 shadow-sm hover:shadow-xl hover:shadow-foreground/5`}
              style={{ transitionDelay: `${index * 75}ms` }}
            >
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-foreground/30 to-transparent opacity-50 transition-opacity duration-500 group-hover:opacity-100" />
              <div className="absolute right-7 top-7 text-xs font-mono text-muted-foreground/60">{industry.number}</div>
              <div className="industry-icon relative mb-7 flex h-14 w-14 items-center justify-center rounded-full border border-foreground/20 bg-background/70 text-foreground transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6">
                <span className="industry-icon__aura absolute -inset-2 rounded-full bg-foreground/10 blur-xl" />
                <span className="industry-icon__ring industry-icon__ring--one absolute -inset-1 rounded-full border border-foreground/20" />
                <span className="industry-icon__ring industry-icon__ring--two absolute -inset-1 rounded-full border border-foreground/15" />
                <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-foreground/[0.06]">
                  <Icon className="industry-icon__glyph relative h-6 w-6 stroke-[1.4] transition-transform duration-500 group-hover:-rotate-6" />
                </span>
              </div>
              <h3 className="max-w-[90%] text-2xl lg:text-3xl font-display tracking-tight">{t(`industriesSection.items.${industry.key}.name`)}</h3>
              <p className="mt-3 max-w-2xl text-lg leading-snug text-foreground/80">{t(`industriesSection.items.${industry.key}.headline`)}</p>
              <p className="mt-5 text-sm leading-relaxed text-muted-foreground">{t(`industriesSection.items.${industry.key}.description`)}</p>
              <div className="mt-7 grid gap-4 border-t border-foreground/10 pt-6">
                <div>
                  <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
                    <ScanSearch className="h-3.5 w-3.5 text-foreground/70" />
                    {t("industriesSection.analyzes")}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {([0, 1, 2, 3] as const).map((item) => (
                      <span key={item} className="rounded-full border border-foreground/10 bg-background/60 px-3 py-1.5 text-xs text-foreground/75 transition-colors duration-300 group-hover:border-foreground/20 group-hover:bg-background">
                        {t(`industriesSection.items.${industry.key}.analyzes.${item}`)}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-foreground/10 bg-foreground/[0.035] p-4 transition-colors duration-300 group-hover:bg-foreground/[0.06]">
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">{t("industriesSection.businessValue")}</p>
                    <span className="h-px flex-1 bg-foreground/10" />
                  </div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {([0, 1, 2] as const).map((item) => (
                      <div key={item} className="flex items-start gap-2 text-xs leading-relaxed text-foreground/80">
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                        <span>{t(`industriesSection.items.${industry.key}.value.${item}`)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      </div>
      <style jsx>{`
        .industry-icon__aura {
          animation: industryAura 4.8s ease-in-out infinite;
        }

        .industry-icon__ring {
          animation: industryRing 4.8s cubic-bezier(0.22, 1, 0.36, 1) infinite;
          pointer-events: none;
        }

        .industry-icon__ring--two {
          animation-delay: 2.4s;
        }

        .industry-icon__glyph {
          animation: industryGlyph 4.8s ease-in-out infinite;
        }

        @keyframes industryRing {
          0%, 100% {
            opacity: 0;
            transform: scale(0.72);
          }
          18% {
            opacity: 0.7;
          }
          72% {
            opacity: 0;
            transform: scale(1.65);
          }
        }

        @keyframes industryAura {
          0%, 100% {
            opacity: 0.25;
            transform: scale(0.86);
          }
          50% {
            opacity: 0.65;
            transform: scale(1.12);
          }
        }

        @keyframes industryGlyph {
          0%, 100% {
            transform: translateY(0) scale(1);
          }
          50% {
            transform: translateY(-2px) scale(1.04);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .industry-icon__aura,
          .industry-icon__ring,
          .industry-icon__glyph {
            animation: none;
          }
        }
      `}</style>
    </section>
  );
}
