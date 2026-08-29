"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { AnimatedSphere } from "./animated-sphere";
import { ScrollIndicator } from "./scroll-indicator";

interface HeroSectionProps {
  onConsultationClick?: () => void;
}

export function HeroSection({ onConsultationClick }: HeroSectionProps) {
  const { t, i18n } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  const heroTextAlign = i18n.language === 'fa' ? 'text-right' : 'text-left';
  const heroItemsAlign = i18n.language === 'fa' ? 'items-end' : 'items-start';
  const heroContentSide = i18n.language === 'fa' ? 'lg:ml-auto' : 'lg:mr-auto';
  const spherePositionClass = i18n.language === 'fa' ? 'left-0 lg:left-12' : 'right-[0.5rem] lg:right-[-1rem] xl:right-[-2rem]';

  return (
    <section id="hero-second" className="relative min-h-[120vh] flex flex-col justify-between overflow-hidden pb-20 lg:pb-32">
      {/* Animated sphere background */}
      <div className={`absolute top-1/2 -translate-y-1/2 w-[520px] h-[520px] lg:w-[760px] lg:h-[760px] opacity-100 pointer-events-none ${spherePositionClass}`}>
        <AnimatedSphere />
      </div>
      
      {/* Subtle grid lines */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-30">
        {[...Array(8)].map((_, i) => (
          <div
            key={`h-${i}`}
            className="absolute h-px bg-foreground/10"
            style={{
              top: `${12.5 * (i + 1)}%`,
              left: 0,
              right: 0,
            }}
          />
        ))}
        {[...Array(12)].map((_, i) => (
          <div
            key={`v-${i}`}
            className="absolute w-px bg-foreground/10"
            style={{
              left: `${8.33 * (i + 1)}%`,
              top: 0,
              bottom: 0,
            }}
          />
        ))}
      </div>
      
      <div className="relative z-10 w-full px-10 lg:px-16 py-32 lg:py-40">
        {/* Main headline */}
        <div className={`mb-12 ${heroTextAlign} ${heroItemsAlign} ${heroContentSide} w-full max-w-[44rem] px-6 md:px-8 lg:px-12`}>
          {/* Render the title as two explicit lines taken from the translation (split on \n). */}
          <h1
            className={`text-[clamp(2.4rem,8vw,4.5rem)] w-full font-display leading-[0.95] tracking-tight transition-all duration-1000 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
            }`}
          >
            {(() => {
              const raw = t('hero.title') || '';
              // Force exact English phrasing into two non-wrapping lines
              if (i18n.language && i18n.language.startsWith('en')) {
                return (
                  <>
                    <span className="block whitespace-nowrap">BUSINESS TRAVEL.</span>
                    <span className="block whitespace-nowrap">WITHOUT THE COMPLEXITY.</span>
                  </>
                );
              }

              const lines = raw.split('\n').map((l: string) => l.trim()).filter(Boolean);
              if (lines.length === 0) return null;
              if (lines.length === 1) {
                return <span className="block whitespace-pre-line">{lines[0]}</span>;
              }
              // Render two lines as blocks to guarantee two-line layout for other locales
              return (
                <>
                  <span className="block">{lines[0]}</span>
                  <span className="block">{lines.slice(1, 3).join(' ')}</span>
                </>
              );
            })()}
          </h1>
        </div>
        
        {/* Description and CTA */}
          <div className={`max-w-[30rem] md:max-w-[34rem] ${heroItemsAlign} ${heroContentSide} w-full px-6 md:px-8 lg:px-10`}>
            <p 
              className={`text-lg lg:text-xl text-muted-foreground leading-relaxed mb-8 transition-all duration-700 delay-200 ${
                isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
              } ${heroTextAlign}`}
            >
              {t('hero.description')}
            </p>
            
            {/* CTA Button - directly under paragraph */}
            <div 
              className={`transition-all duration-700 delay-300 ${
                isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
              } ${heroContentSide}`}
            >
              <Button 
                size="lg" 
                className="bg-foreground hover:bg-foreground/90 text-background px-[96px] h-14 text-base rounded-full group"
            >
              {t('cta.book_consultation')}
              <ArrowRight className={`w-4 h-4 transition-transform group-hover:translate-x-1 ${i18n.language === 'fa' ? 'mr-2' : 'ml-2'}`} />
            </Button>
          </div>
        </div>
        
      </div>
      
      {/* Stats marquee - full width outside container */}
      <div className="absolute bottom-32 lg:bottom-48 left-0 right-0 overflow-hidden" dir="ltr">
        <div className="flex gap-24 marquee whitespace-nowrap">
          {[
            { value: "+5000", label: t('marquee.hotel_partners'), company: t('marquee.global') },
            { value: "100%", label: t('marquee.dedicated_coordination'), company: t('marquee.committed') },
            { value: t('marquee.nationwide'), label: t('marquee.hospitality_network'), company: t('marquee.coverage') },
            { value: t('marquee.enterprise'), label: t('marquee.service_standards'), company: t('marquee.trusted') },
            { value: "+5000", label: t('marquee.hotel_partners'), company: t('marquee.global') },
            { value: "100%", label: t('marquee.dedicated_coordination'), company: t('marquee.committed') },
            { value: t('marquee.nationwide'), label: t('marquee.hospitality_network'), company: t('marquee.coverage') },
            { value: t('marquee.enterprise'), label: t('marquee.service_standards'), company: t('marquee.trusted') },
          ].map((stat, index) => (
            <div key={index} className="flex items-baseline gap-4 flex-shrink-0">
              <span className="text-5xl lg:text-7xl font-display">{stat.value}</span>
              <span className="text-base text-muted-foreground font-light">
                {stat.label}
                <span className="block font-semibold text-xs mt-1 tracking-wider uppercase">{stat.company}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
      
      {/* Scroll indicator - positioned at bottom */}
      <div className="relative z-10 flex justify-center">
        <ScrollIndicator />
      </div>
    </section>
  );
}
