"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";

export function AboutSabatSection() {
  const { t, i18n } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const isPersian = i18n.language?.startsWith("fa");
  const statement = t("aboutSabat.statement");

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setIsVisible(true);
      },
      { threshold: 0.15 },
    );

    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="about"
      dir={isPersian ? "rtl" : "ltr"}
      className="relative overflow-hidden border-y border-foreground/10 py-24 lg:py-32"
    >
      <div className="about-sabat-grid absolute inset-0 pointer-events-none" aria-hidden="true" />
      <div className="relative z-10 mx-auto grid max-w-[1200px] gap-12 px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start lg:gap-20 lg:px-12">
        <div className={`about-sabat-brand lg:pt-12 ${isVisible ? "is-visible" : ""}`}>
          <div className="about-sabat-mark relative mx-auto flex aspect-square w-40 items-center justify-center border border-cyan-500/30 bg-background/75 p-8 shadow-[0_0_55px_rgba(34,211,238,0.1)] lg:mx-0 lg:w-48">
            <div className="about-sabat-ring absolute inset-3 border border-cyan-500/20" aria-hidden="true" />
            <Image
              src="/sabat-logo.png"
              alt="SABAT"
              width={300}
              height={300}
              className="relative h-full w-full object-contain"
            />
          </div>
          <div className="mt-14 hidden items-center gap-2 lg:flex" aria-hidden="true">
            <span className="h-px w-8 bg-cyan-500" />
            <span className="h-px w-2 bg-foreground/30" />
            <span className="h-px w-2 bg-foreground/30" />
            <span className="h-px w-2 bg-foreground/30" />
          </div>
        </div>

        <div className={`about-sabat-copy ${isVisible ? "is-visible" : ""}`}>
          <div className={`mb-7 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground ${isPersian ? "flex-row-reverse justify-end" : ""}`}>
            <span className="h-px w-10 bg-cyan-500" />
            {t("aboutSabat.eyebrow")}
          </div>
          <h2 
            className={`max-w-3xl font-display text-4xl leading-[0.98] tracking-tight text-foreground sm:text-5xl lg:text-7xl ${isPersian ? "about-sabat-heading-persian" : ""}`}
            style={isPersian ? { direction: "rtl", textAlign: "right", textAlignLast: "right" } : undefined}
          >
            {t("aboutSabat.title")}
          </h2>
          <div className={`mt-8 max-w-3xl space-y-5 text-base leading-8 text-muted-foreground lg:text-lg ${isPersian ? "about-sabat-text-persian" : ""}`}>
            <p>{t("aboutSabat.paragraphOne")}</p>
            <p>{t("aboutSabat.paragraphTwo")}</p>
          </div>
        </div>

        <div className={`about-sabat-statement-wrap col-span-1 mt-10 w-full border-t border-foreground/15 pt-6 text-foreground lg:col-span-2 ${isPersian ? "about-sabat-statement-wrap-persian" : "flex items-start justify-center lg:-translate-x-[1.25rem]"}`}>
          <p className={`about-sabat-statement max-w-5xl font-display text-xl leading-snug sm:text-2xl lg:text-[2rem] ${isPersian ? "whitespace-normal about-sabat-statement-rtl mx-auto" : "lg:-translate-x-[5.25rem] lg:whitespace-nowrap"}`}>
            {isPersian ? (
              <span className="about-sabat-persian-statement" lang="fa">{statement}</span>
            ) : (
              Array.from(statement).map((letter, index) => (
                <span key={`${letter}-${index}`} style={{ animationDelay: `${index * 22}ms` }}>
                  {letter === " " ? "\u00a0" : letter}
                </span>
              ))
            )}
          </p>
        </div>
        <div className="about-sabat-cta-row col-span-1 -mt-4 flex w-full justify-center lg:col-span-2">
          <Link
            href="/about"
            className="group mt-2 flex w-fit items-center gap-3 rounded-full border border-foreground/20 px-5 py-3 font-mono text-xs uppercase tracking-[0.16em] text-foreground transition-colors hover:border-cyan-500 hover:bg-cyan-500/10"
          >
            {t("aboutSabat.knowMore")}
            <ArrowRight className={`h-4 w-4 transition-transform group-hover:translate-x-1 ${isPersian ? "rotate-180 group-hover:-translate-x-1" : ""}`} />
          </Link>
        </div>
      </div>

      <style jsx>{`
        .about-sabat-grid {
          background-image: linear-gradient(rgba(59, 130, 246, 0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(59, 130, 246, 0.045) 1px, transparent 1px);
          background-size: 76px 76px;
          mask-image: linear-gradient(90deg, transparent, black 12%, black 88%, transparent);
        }

        .about-sabat-brand,
        .about-sabat-copy {
          opacity: 0;
          transform: translateY(24px);
          transition: opacity 800ms ease, transform 800ms cubic-bezier(.16, 1, .3, 1);
        }

        .about-sabat-copy {
          transition-delay: 120ms;
        }

        .about-sabat-statement span {
          display: inline-block;
          opacity: 0;
          transform: translateY(8px);
          animation: about-sabat-letter 700ms cubic-bezier(.16, 1, .3, 1) forwards;
        }

        .about-sabat-statement-wrap-persian {
          direction: rtl !important;
          text-align: right !important;
          display: block !important;
        }

        .about-sabat-statement-rtl {
          direction: rtl !important;
          unicode-bidi: bidi-override !important;
          text-align: right !important;
          text-align-last: right !important;
          display: block !important;
        }

        .about-sabat-persian-statement {
          direction: rtl;
          unicode-bidi: bidi-override;
          text-align: right;
          display: block;
        }

        .about-sabat-heading-persian {
          direction: rtl !important;
          unicode-bidi: bidi-override !important;
          text-align: right !important;
          text-align-last: right !important;
          display: block !important;
          width: 100% !important;
          margin-left: auto !important;
          margin-right: 0 !important;
        }

        .about-sabat-text-persian {
          direction: rtl;
          unicode-bidi: plaintext;
          text-align: right;
        }

        @keyframes about-sabat-letter {
          to { opacity: 1; transform: translateY(0); }
        }

        .about-sabat-brand.is-visible,
        .about-sabat-copy.is-visible {
          opacity: 1;
          transform: translateY(0);
        }

        @media (prefers-reduced-motion: reduce) {
          .about-sabat-brand,
          .about-sabat-copy {
            opacity: 1;
            transform: none;
            transition: none;
          }

          .about-sabat-statement span {
            animation: none;
            opacity: 1;
            transform: none;
          }
        }
      `}</style>
    </section>
  );
}