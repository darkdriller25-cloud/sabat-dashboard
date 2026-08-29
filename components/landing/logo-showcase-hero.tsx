"use client";

import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { GlimmeringMap } from "./glimmering-map";

export function LogoShowcaseHero() {
  const handleScroll = () => {
    const nextSection = document.querySelector("#hero-second");
    if (nextSection) {
      nextSection.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section
      className="relative min-h-screen w-full flex flex-col items-center justify-between overflow-hidden bg-white dark:bg-slate-950 select-none"
    >
      <div className="hero-corporate-bg absolute inset-0" aria-hidden="true" />

      <div className="relative z-10 w-full h-full flex flex-col items-center justify-center py-12 lg:py-16 px-4 lg:px-8 pt-28 lg:pt-32">
        <div className="flex flex-col items-center justify-center gap-5 lg:gap-6">
          <div className="relative mt-2 flex items-center justify-center">
            <div className="relative overflow-visible rounded-[2rem] bg-transparent">
              <GlimmeringMap
                theme="auto"
                accentColor="#7fb4ff"
                size={1500}
                maxAnimatedNodes={36}
                className="h-[780px] w-[1380px] max-w-[110vw] rounded-[2rem] bg-transparent shadow-none"
                minDuration={1.1}
                maxDuration={2.8}
                maxDelay={1.1}
              />

              <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-10 translate-y-2">
                <div className="logo-showcase-mark relative flex items-center justify-center" aria-label="SABAT logo">
                  <div className="relative z-10 flex h-56 w-56 items-center justify-center rounded-[2.1rem] border border-blue-600/25 bg-white/80 drop-shadow-[0_0_20px_rgba(30,64,175,0.2)] dark:border-blue-300/20 dark:bg-slate-950/70 dark:drop-shadow-[0_0_20px_rgba(0,0,0,0.7)] lg:h-72 lg:w-72">
                    <Image
                      src="/sabat-logo.png"
                      alt="SABAT"
                      width={300}
                      height={300}
                      className="h-52 w-52 object-contain lg:h-64 lg:w-64"
                      priority
                    />
                  </div>
                </div>

                <div className="logo-showcase-copy text-center">
                  <h1 className="flex items-center justify-center gap-2 font-display text-[clamp(2.3rem,3.1vw,4.4rem)] font-semibold tracking-[0.01em] leading-[0.95] text-[#123b78] dark:text-white">
                    <span className="font-semibold dark:text-[#4da3ff]">SABAT</span>
                    <span className="inline-block text-[#52657f] dark:text-slate-300">|</span>
                    <span className="font-semibold text-[#52657f] dark:text-slate-300">BUSINESS</span>
                  </h1>
                  <p className="logo-showcase-tagline mt-5 font-mono text-sm font-semibold uppercase tracking-[0.16em] text-[#123b78] dark:text-white sm:text-base lg:text-lg">
                    The intelligence behind every business journey.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="absolute bottom-16 left-0 right-0 z-20 flex justify-center">
          <button
            type="button"
            onClick={handleScroll}
            className="group cursor-pointer"
            aria-label="Scroll to next section"
          >
            <div className="flex flex-col items-center gap-2">
              <span className="text-sm font-semibold uppercase tracking-[0.32em] text-foreground/70 transition-colors group-hover:text-foreground dark:text-foreground/70 dark:group-hover:text-foreground">
                Discover more
              </span>
              <div className="flex h-11 w-7 items-start justify-center rounded-full border border-foreground/40 p-1.5 transition-transform duration-300 ease-out group-hover:-translate-y-1 group-hover:border-foreground/60 dark:border-foreground/50 dark:group-hover:border-foreground/70 animate-neon-ring">
                <ChevronDown className="h-4 w-4 animate-arrow-loop text-foreground/60 transition-transform duration-300 ease-out group-hover:-translate-y-1 dark:text-foreground/70" />
              </div>
            </div>
          </button>
        </div>
      </div>
    </section>
  );
}
