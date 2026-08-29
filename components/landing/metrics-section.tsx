"use client";

import { useEffect, useState, useRef } from "react";
import { useTranslation } from "react-i18next";

export function MetricsSection() {
  const { t } = useTranslation();
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>('light');
  const [mounted, setMounted] = useState(false);
  const [time, setTime] = useState<Date | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  const timezones = [
    { id: 'tehran', cityKey: 'metrics.city_tehran', offset: 3.5 },
    { id: 'london', cityKey: 'metrics.city_london', offset: 0 },
    { id: 'newyork', cityKey: 'metrics.city_newyork', offset: -5 },
    { id: 'dubai', cityKey: 'metrics.city_dubai', offset: 4 },
    { id: 'tokyo', cityKey: 'metrics.city_tokyo', offset: 9 },
    { id: 'sydney', cityKey: 'metrics.city_sydney', offset: 10 },
  ];

  const getZoneDate = (tzOffset: number) => {
    if (!time) return null;
    const utc = new Date(time.getTime() + time.getTimezoneOffset() * 60000);
    return new Date(utc.getTime() + tzOffset * 3600000);
  };

  const getZoneParts = (tzOffset: number) => {
    const date = getZoneDate(tzOffset);
    if (!date) return { hours: '--', minutes: '--', seconds: '00' };
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return { hours, minutes, seconds };
  };

  const getZoneDateLabel = (tzOffset: number) => {
    const date = getZoneDate(tzOffset);
    if (!date) return '-- --';
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  const getZoneWeekday = (tzOffset: number) => {
    const date = getZoneDate(tzOffset);
    if (!date) return '--';
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  };

  const getZoneDateShort = (tzOffset: number) => {
    const date = getZoneDate(tzOffset);
    if (!date) return '--';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const [selected, setSelected] = useState(0);
  const selectedBackground = `/${timezones[selected].id}.png`;
  const digitStroke = themeMode === 'dark' ? 'rgba(147,197,253,0.95)' : 'rgba(30,64,175,0.95)';
  const digitGlow = themeMode === 'dark' ? 'rgba(59,130,246,0.75)' : 'transparent';

  useEffect(() => {
    setTime(new Date());
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    setMounted(true);
    const html = document.documentElement;
    const updateThemeMode = () => {
      setThemeMode(html.classList.contains('dark') ? 'dark' : 'light');
    };

    updateThemeMode();

    const observer = new MutationObserver(() => {
      updateThemeMode();
    });

    observer.observe(html, { attributes: true, attributeFilter: ['class', 'data-theme-mode'] });

    return () => observer.disconnect();
  }, []);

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

  const zoneParts = getZoneParts(timezones[selected].offset);
  const secAngle = (Number(zoneParts.seconds) / 60) * 360;
  const clockDigitStyle = {
    fontFamily: 'var(--font-sans), "Instrument Sans", system-ui, sans-serif',
    fontVariantNumeric: 'tabular-nums' as const,
    letterSpacing: '-0.03em',
    unicodeBidi: 'plaintext' as const,
    direction: 'ltr' as const,
  };

  return (
    <section id="metrics" ref={sectionRef} className="relative py-16 lg:py-20 border-y border-foreground/10">
      <div className="absolute inset-0 overflow-hidden opacity-20 dark:opacity-30">
        <div
          className="absolute left-1/2 top-1/2 h-full w-[70%] -translate-x-1/2 -translate-y-1/2 bg-center bg-no-repeat"
          style={{ backgroundImage: `url('${selectedBackground}')`, backgroundSize: 'contain' }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/30 via-slate-950/10 to-slate-950/80" />
      </div>
      <div className="relative max-w-[1400px] mx-auto px-6 lg:px-12">
        {/* Header */}
        <div className="flex flex-col gap-6 mb-12 lg:mb-16 text-center">
          <div>
            <h2
              className={`text-4xl sm:text-5xl lg:text-6xl font-light tracking-[-0.03em] transition-all duration-700 text-center ${
                isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
              }`}
            >
              {t('metrics.global_time_zones')}
            </h2>
          </div>
          <div className="flex flex-col gap-2 items-center justify-center">
          <div className="flex flex-col items-center gap-2">
            <div className="flex items-center gap-3 font-sans text-sm tracking-[0.02em] text-muted-foreground">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="font-medium">{t('metrics.live')}</span>
            </div>
            <div className="text-xs sm:text-sm uppercase tracking-[0.4em] text-muted-foreground/70 font-light">{t('metrics.current_watch_zone')}</div>
          </div>

          {/* Watch + time display */}
          <div className="relative mx-auto flex w-full max-w-[24rem] sm:max-w-[32rem] flex-col items-center gap-6 pt-8">
            <div className="relative flex items-center justify-center scale-[0.92] sm:scale-100">
              <div className={`relative z-10 flex h-[20rem] w-[20rem] sm:h-[24rem] sm:w-[24rem] items-center justify-center rounded-full ${themeMode === 'dark' ? 'bg-slate-950/95 shadow-[0_42px_110px_rgba(0,0,0,0.55)]' : 'bg-slate-100 shadow-[0_35px_85px_rgba(15,23,42,0.18)]'}`}>
                <div className="absolute inset-0 rounded-full animate-neon-ring" style={{ background: themeMode === 'dark' ? 'rgba(15,23,42,0.75)' : 'rgba(255,255,255,0.95)', boxShadow: themeMode === 'dark' ? '0 0 24px rgba(59,130,246,0.35), inset 0 0 18px rgba(59,130,246,0.12)' : '0 0 12px rgba(96,165,250,0.08), inset 0 0 6px rgba(96,165,250,0.04)' }} />
                <div className="absolute inset-1 rounded-full border border-sky-400/20" />
                <div className="absolute inset-4 rounded-full border border-slate-800/70" />
                <div className="absolute inset-8 rounded-full border border-slate-800/70" />
                <div className="absolute inset-12 rounded-full border border-slate-700/30" />
                <div className="absolute inset-16 rounded-full border border-slate-600/20" />
                <div className={`absolute inset-[6.5rem] rounded-full ${themeMode === 'dark' ? 'border border-slate-500/10 bg-slate-950/10' : 'border border-slate-300/10 bg-slate-100/50'}`} />
                <div className="absolute inset-[1rem] rounded-full bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.12),transparent_45%)]" />
                {Array.from({ length: 60 }).map((_, idx) => {
                  const isActive = Number(zoneParts.seconds) === idx;
                  const activeStyle: any = isActive
                    ? { backgroundColor: '#1E40AF', boxShadow: '0 0 8px rgba(30,64,175,0.35)' }
                    : {};
                  return (
                    <span
                      key={`marker-${idx}`}
                      className={`absolute left-1/2 top-1/2 h-3 w-[0.12rem] rounded-full ${!isActive && (themeMode === 'dark' ? 'bg-slate-400/20' : 'bg-slate-300/50')}`}
                      style={{ transform: `translate(-50%, -50%) rotate(${idx * 6}deg) translateY(-10.7rem)`, ...activeStyle }}
                    />
                  );
                })}

                {/* seconds digit placed exactly at the tick radius (no node) */}
                <div
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                  style={{ transform: `rotate(${secAngle}deg)` }}
                >
                  <div style={{ transform: 'translateY(-12rem) rotate(0deg)' }}>
                    <div style={{ transform: `rotate(${-secAngle}deg)` }}>
                      <div
                        lang="en"
                        dir="ltr"
                        className={`clock-digit text-[0.72rem] font-semibold ${themeMode === 'dark' ? 'text-sky-200' : 'text-slate-700'}`}
                        style={
                          themeMode === 'dark'
                            ? { ...clockDigitStyle }
                            : { ...clockDigitStyle, textShadow: '0 1px 0 rgba(255,255,255,0.7)' }
                        }
                      >
                        {zoneParts.seconds}
                      </div>
                    </div>
                  </div>
                </div>
                <div className={`relative z-10 flex h-[calc(100%-12rem)] w-[calc(100%-12rem)] items-center justify-center rounded-full ${themeMode === 'dark' ? 'border border-white/5 bg-slate-950/90' : 'border border-slate-200 bg-white/95'}`}>
                  <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.08),transparent_45%)]" />
                {/* weekday pill at 9 o'clock (left side) */}
                <div
                  className="absolute z-20 rounded-full border border-slate-500/20 bg-slate-950/80 px-3 py-0.5 text-[0.65rem] tracking-[0.35em] uppercase text-slate-300 backdrop-blur-sm shadow-[0_0_12px_rgba(56,189,248,0.08)]"
                  style={{ left: 'calc(50% - 7.2rem)', top: '50%', transform: 'translate(-50%,-50%) translateX(-12px)' }}
                >
                  {getZoneWeekday(timezones[selected].offset)}
                </div>

                {/* date pill at 3 o'clock (outside inner ring) - date only */}
                <div
                  className="absolute z-20 rounded-full border border-slate-500/20 bg-slate-950/80 px-3 py-0.5 text-[0.65rem] tracking-[0.35em] uppercase text-slate-300 backdrop-blur-sm shadow-[0_0_12px_rgba(56,189,248,0.08)]"
                  style={{ left: 'calc(50% + 7.2rem)', top: '50%', transform: 'translate(-50%,-50%) translateX(12px)' }}
                >
                  {getZoneDateShort(timezones[selected].offset)}
                </div>
                  <div className="relative z-10 flex flex-col items-center justify-center gap-2" lang="en" dir="ltr">
                    <div className="clock-digit flex items-center gap-1" style={clockDigitStyle}>
                      <span className={`text-[3rem] sm:text-[3.8rem] lg:text-[4.4rem] font-extralight leading-none tracking-[-0.03em] ${themeMode === 'dark' ? 'text-slate-100' : 'text-slate-950'}`}>{getZoneParts(timezones[selected].offset).hours}</span>
                      <span className={`text-[3rem] sm:text-[3.8rem] lg:text-[4.4rem] font-extralight leading-none ${themeMode === 'dark' ? 'text-slate-400' : 'text-slate-700'}`}>:</span>
                      <span className={`text-[3rem] sm:text-[3.8rem] lg:text-[4.4rem] font-extralight leading-none tracking-[-0.03em] ${themeMode === 'dark' ? 'text-slate-100' : 'text-slate-950'}`}>{getZoneParts(timezones[selected].offset).minutes}</span>
                    </div>
                    <div className={`text-[0.7rem] tracking-[0.7em] font-light uppercase text-slate-400`}>{t(timezones[selected].cityKey)}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Switcher - interactive */}
            <div className="mt-2 w-full max-w-full overflow-x-auto md:overflow-x-visible px-2" role="tablist" aria-label="Timezones">
              <div className="flex min-w-max gap-3 md:min-w-full md:justify-center" role="presentation">
                {timezones.map((tz, idx) => (
                  <button
                    key={tz.id}
                    onClick={() => setSelected(idx)}
                    role="tab"
                    aria-selected={selected === idx}
                    className={`min-w-max whitespace-nowrap px-3 py-2 text-xs sm:px-4 sm:py-2 sm:text-sm lg:text-base rounded-full transition-colors border ${selected === idx ? 'bg-foreground text-background border-foreground' : 'bg-background text-muted-foreground border-foreground/10'}`}
                  >
                    {t(tz.cityKey)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        </div>
        
      </div>
    </section>
  );
}
