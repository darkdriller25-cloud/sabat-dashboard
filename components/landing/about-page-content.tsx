"use client";

import Image from "next/image";
import {
  Cpu,
  Building2,
  CarFront,
  Database,
  Eye,
  Hotel,
  Lightbulb,
  Link2,
  Network,
  Plane,
  MapPin,
  Activity,
  BriefcaseBusiness,
  Globe2,
  Handshake,
  Headset,
  ScanSearch,
  Sparkles,
  TrainFront,
  Users,
  WalletCards,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { CardScanner } from "@/components/card-scanner/card-scanner";

const cycleItems = [
  { key: "collect", icon: Database },
  { key: "connect", icon: Link2 },
  { key: "understand", icon: ScanSearch },
  { key: "optimize", icon: Sparkles },
] as const;

const networkItems = [
  { key: "hotels", icon: Hotel },
  { key: "airlines", icon: Plane },
  { key: "rail", icon: TrainFront },
  { key: "ground", icon: CarFront },
  { key: "dmcs", icon: Building2 },
  { key: "suppliers", icon: Network },
] as const;

const operatorRoles = [
  { label: "Operations", icon: BriefcaseBusiness },
  { label: "Commercial", icon: Handshake },
  { label: "Guest support", icon: Headset },
  { label: "Finance", icon: WalletCards },
];

export function AboutPageContent() {
  const { t, i18n } = useTranslation();
  const isPersian = i18n.language?.startsWith("fa");

  const uiText = (key: string, fallback: string) => {
    const value = t(key);
    return value && value !== key ? value : fallback;
  };

  return (
    <main dir={isPersian ? "rtl" : "ltr"} className="relative overflow-hidden">
      <div className="about-page-bg absolute inset-0 pointer-events-none" aria-hidden="true" />
      <div className="about-top-glow absolute inset-x-0 top-0 h-[34rem] pointer-events-none" aria-hidden="true" />
      <div className="relative z-10">
        <section className="mx-auto max-w-[1200px] px-6 pb-24 pt-36 lg:px-12 lg:pb-36 lg:pt-48">
          <div className="about-page-hero grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16">
            <div className="about-page-hero-copy lg:pr-4">
              <div className="mb-8 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
                <span className="h-px w-10 bg-[#1E40AF]" />
                {t("aboutPage.label")}
              </div>
              <h1 className={`about-page-title max-w-4xl text-justify font-display text-5xl uppercase leading-[0.94] tracking-tight text-foreground sm:text-6xl lg:text-8xl ${isPersian ? "about-page-title-persian" : ""}`}>
                {isPersian ? (
                  <><span className="about-title-support">از سفر، تا</span> <span className="about-reactive-word">بینش</span></>
                ) : (
                  <><span className="about-title-support">Travel, understood<br />through</span> <span className="about-reactive-word">intelligence</span></>
                )}
              </h1>
            </div>
            <div className="about-page-hero-mark flex items-center justify-center lg:min-h-[360px]">
              <div className="about-logo-panel relative flex aspect-square w-full max-w-[280px] items-center justify-center rounded-[2rem] border border-[#1E40AF]/45 bg-transparent p-12 shadow-[0_0_30px_rgba(30,64,175,0.1)] sm:max-w-[330px] lg:max-w-[380px] lg:p-16">
                <div className="absolute inset-4 rounded-[1.5rem] border border-foreground/10" />
                <div className="about-logo-orbit absolute inset-4 rounded-[1.5rem] border border-[#1E40AF]/25" aria-hidden="true" />
                <Image src="/sabat-logo.png" alt="SABAT" width={300} height={300} className="relative h-full w-full object-contain" />
              </div>
            </div>
          </div>
        </section>

        <section className="relative border-y border-foreground/10" aria-label={t("aboutPage.cardScannerLabel")}>
          <div className="about-card-scanner-host pointer-events-none select-none" dir="ltr" aria-hidden="true">
            <CardScanner />
          </div>
        </section>

        <nav className="about-journey-nav mx-auto max-w-[1200px] px-6 py-10 lg:px-12" aria-label={t("aboutPage.journeyLabel")}>
          <div className="about-journey-track">
            {[
              { number: "01", label: t("aboutPage.about.eyebrow") },
              { number: "02", label: t("aboutPage.approach.eyebrow") },
              { number: "03", label: t("aboutPage.technology.eyebrow") },
              { number: "04", label: t("aboutPage.human.eyebrow") },
              { number: "05", label: t("aboutPage.network.eyebrow") },
            ].map(({ number, label }) => (
              <a key={number} href={`#about-section-${number}`} className="about-journey-step">
                <span>{number}</span>
                <b>{label}</b>
              </a>
            ))}
          </div>
        </nav>

        <IdeaSection
          eyebrow={uiText("aboutPage.about.eyebrow", "The idea")}
          paragraphOne={uiText("aboutPage.about.paragraphOne", "Every booking, delay, hotel stay, and supplier interaction creates a signal. SABAT turns that scattered operational noise into one unified picture of travel performance.")}
          paragraphTwo={uiText("aboutPage.about.paragraphTwo", "Instead of reacting to problems after they surface, teams can see the patterns before they become lost revenue, guest frustration, or costly delays.")}
          statement={uiText("aboutSabat.statement", "Travel gains meaning when data turns into decisions.")}
          signals={[
            { key: "trips", label: t("aboutPage.insightSignals.trips"), value: t("aboutPage.insightSignals.tripsValue") },
            { key: "touchpoints", label: t("aboutPage.insightSignals.touchpoints"), value: t("aboutPage.insightSignals.touchpointsValue") },
            { key: "decisions", label: t("aboutPage.insightSignals.decisions"), value: t("aboutPage.insightSignals.decisionsValue") },
          ]}
        />

        <JourneyRoadSection
          eyebrow={uiText("aboutPage.approach.eyebrow", "Approach")}
          title={uiText("aboutPage.approach.title", "A loop built around action")}
          description={uiText("aboutPage.approach.description", "We do not add another dashboard. We create a continuous operating loop that captures signals, connects them to business context, identifies what matters, and converts insight into action.")}
          uiText={uiText}
        />

        <TechnologyLayerSection
          eyebrow={uiText("aboutPage.technology.eyebrow", "Technology")}
          title={uiText("aboutPage.technology.title", "Live intelligence that follows the journey")}
          paragraphOne={uiText("aboutPage.technology.paragraphOne", "SABAT combines live travel data, operational context, and machine learning into a platform that can detect change in real time.")}
          paragraphTwo={uiText("aboutPage.technology.paragraphTwo", "It is not just a reporting layer. It is the decision engine behind faster responses, sharper forecasting, and better commercial choices.")}
          signalLabel={uiText("aboutPage.technology.signalLabel", "Live signal stream")}
        />

        <AboutBand number="04" eyebrow={uiText("aboutPage.human.eyebrow", "Human intelligence")} title={uiText("aboutPage.human.title", "People still decide what matters")} accentIcon={<Users />} variant="human">
          <p>{uiText("aboutPage.human.paragraphOne", "Technology is only useful when it helps people think faster. Our platform gives operations, planners, and guest teams the context they need without drowning them in noise.")}</p>
          <p>{uiText("aboutPage.human.paragraphTwo", "We turn complexity into clarity so experienced teams can act with more confidence, less friction, and a sharper sense of priority.")}</p>
          <div className="about-operator-grid mt-10">
            {operatorRoles.map(({ label, icon: Icon }) => (
              <span key={label}><Icon className="h-3.5 w-3.5" strokeWidth={1.5} />{label}</span>
            ))}
          </div>
          <div style={{ marginTop: "42px" }}>
            <PullQuote>{uiText("aboutPage.human.statement", "The best systems make better decisions feel obvious.")}</PullQuote>
          </div>
        </AboutBand>

        <AboutBand number="05" eyebrow={uiText("aboutPage.network.eyebrow", "Network")} title={uiText("aboutPage.network.title", "A connected ecosystem that moves as one")} accentIcon={<Eye />} variant="network">
          <p>{uiText("aboutPage.network.paragraphOne", "Travel does not happen in isolation. It spans hotels, airlines, rail, ground transport, DMC partners, and suppliers. SABAT creates a shared operating layer across that entire network.")}</p>
          <p>{uiText("aboutPage.network.paragraphTwo", "When every partner shares the same source of truth, teams can coordinate faster, align expectations sooner, and deliver a more reliable travel experience.")}</p>
          <div className="mt-10 flex flex-wrap gap-2">
            {networkItems.map(({ key, icon: Icon }) => (
              <span key={key} className="inline-flex items-center gap-2 border border-foreground/15 bg-background/65 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:border-[#1E40AF]/70 hover:text-[#1E40AF]">
                <Icon className="h-3.5 w-3.5 text-[#1E40AF]" strokeWidth={1.5} />
                {uiText(`aboutPage.network.items.${key}`, key)}
              </span>
            ))}
          </div>
        </AboutBand>
      </div>

      <style jsx>{`
        :global(.about-card-scanner-host .card-scanner-container) {
          background: transparent !important;
          height: 320px !important;
        }

        :global(html:not(.dark) .about-card-scanner-host .card-normal) {
          box-shadow: 0 16px 32px rgba(30, 64, 175, 0.16), 0 5px 12px rgba(12, 24, 48, 0.12), inset 0 0 0 1px rgba(255, 255, 255, 0.72), inset 0 0 0 5px rgba(0, 0, 0, 0.08) !important;
        }

        :global(html:not(.dark) .about-card-scanner-host #scannerCanvas) {
          opacity: 0.55;
        }

        :global(html:not(.dark) .about-card-scanner-host #particleCanvas) {
          display: none;
        }

        :global(html:not(.dark) .about-card-scanner-host .ascii-content) {
          color: rgba(30, 64, 175, 0.92) !important;
          opacity: 1 !important;
          text-shadow: none !important;
        }

        :global(.about-card-scanner-host) {
          height: 320px;
          overflow: hidden;
          direction: ltr;
          text-align: left;
        }

        @media (max-width: 640px) {
          :global(.about-card-scanner-host),
          :global(.about-card-scanner-host .card-scanner-container) {
            height: 280px !important;
          }
        }

        :global(.about-card-scanner-host .card-scanner-container *) {
          pointer-events: none !important;
        }

        .about-page-bg {
          background-image: radial-gradient(circle at 78% 6%, rgba(30, 64, 175, 0.13), transparent 24%), radial-gradient(circle at 8% 52%, rgba(30, 64, 175, 0.07), transparent 24%), linear-gradient(rgba(30, 64, 175, 0.028) 1px, transparent 1px), linear-gradient(90deg, rgba(30, 64, 175, 0.028) 1px, transparent 1px);
          background-size: auto, auto, 96px 96px, 96px 96px;
          background-position: center top, left 52%, center, center;
        }
        .about-page-bg::after {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(180deg, transparent, rgba(3, 8, 14, 0.14) 48%, transparent);
        }
        .about-top-glow {
          background: radial-gradient(ellipse 55% 45% at 76% 8%, rgba(30, 64, 175, 0.26), transparent 68%), radial-gradient(ellipse 42% 34% at 26% 18%, rgba(30, 64, 175, 0.14), transparent 72%);
          background-size: 120% 120%, 110% 110%;
          animation: about-top-glow-shift 14s ease-in-out infinite alternate;
          opacity: 0.75;
        }
        .about-page-hero { animation: about-page-enter 900ms cubic-bezier(.16, 1, .3, 1) both; }
        .about-page-hero-mark { animation: about-mark-enter 1100ms cubic-bezier(.16, 1, .3, 1) 120ms both; }
        .about-journey-nav { position: sticky; top: 72px; z-index: 20; }
        .about-journey-track { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); border: 1px solid color-mix(in srgb, var(--foreground) 13%, transparent); background: color-mix(in srgb, var(--background) 78%, transparent); backdrop-filter: blur(14px); }
        .about-journey-step { position: relative; display: flex; min-height: 62px; flex-direction: column; justify-content: center; gap: 5px; border-right: 1px solid color-mix(in srgb, var(--foreground) 10%, transparent); padding: 10px 14px; transition: background-color 250ms ease, color 250ms ease; }
        .about-journey-step:last-child { border-right: 0; }
        .about-journey-step::after { content: ""; position: absolute; right: 14px; bottom: 10px; left: 14px; height: 1px; background: #1e40af; transform: scaleX(0); transform-origin: left; transition: transform 300ms ease; }
        .about-journey-step:hover, .about-journey-step:focus-visible { background: rgba(30, 64, 175, 0.08); color: #1e40af; outline: none; }
        .about-journey-step:hover::after, .about-journey-step:focus-visible::after { transform: scaleX(1); }
        .about-journey-step span { color: #1e40af; font-family: var(--font-mono); font-size: 10px; letter-spacing: .18em; }
        .about-journey-step b { overflow: hidden; font-family: var(--font-mono); font-size: 9px; font-weight: 500; letter-spacing: .12em; text-overflow: ellipsis; text-transform: uppercase; white-space: nowrap; }
        .about-logo-panel { animation: about-logo-float 6s ease-in-out infinite; }
        .about-logo-orbit { animation: about-logo-orbit 8s ease-in-out infinite alternate; }
        .about-page-title {
          text-align: justify;
          text-align-last: justify;
          text-justify: inter-word;
        }
        .about-reactive-word {
          color: transparent;
          background: linear-gradient(100deg, #315bd4 0%, #2563eb 22%, #22d3ee 43%, #4ade80 62%, #a78bfa 82%, #5144c7 100%);
          background-size: 300% 100%;
          background-clip: text;
          -webkit-background-clip: text;
          animation: about-word-shift 10s ease-in-out infinite;
        }

        .about-title-support {
          display: inline-block;
          font-size: 0.72em;
          line-height: 1.05;
          vertical-align: baseline;
        }
        .about-page-title-persian {
          text-align: right;
          text-align-last: right;
        }

        .about-page-title-persian .about-reactive-word {
          display: inline-block;
        }
        .about-cycle-item { animation: about-cycle-enter 700ms cubic-bezier(.16, 1, .3, 1) both; }
        .about-band { position: relative; min-height: 100svh; display: flex; align-items: center; }
        .about-band-inner { width: 100%; }
        .about-band-content { position: relative; display: grid; grid-template-columns: minmax(250px, .82fr) minmax(0, 1.18fr); align-items: start; gap: 24px 56px; }
        .about-band-heading { min-height: 220px; }
        .about-band-visual { grid-column: 1 / -1; }
        .about-band::before {
          content: "";
          position: absolute;
          inset: 1px 0 0;
          pointer-events: none;
          background: linear-gradient(90deg, rgba(30, 64, 175, 0.035), transparent 28%, transparent 72%, rgba(30, 64, 175, 0.025));
        }
        .about-band-rail { position: relative; }
        .about-band-beacon { box-shadow: 0 0 32px rgba(30, 64, 175, 0.12); }
        .about-band-rail-line {
          width: 1px;
          height: 110px;
          margin-left: 27px;
          background: linear-gradient(to bottom, rgba(30, 64, 175, 0.7), rgba(30, 64, 175, 0));
          transform-origin: top;
          animation: about-rail-grow 900ms cubic-bezier(.16, 1, .3, 1) both;
        }
        .about-band-heading,
        .about-band-copy { position: relative; }
        .about-band-copy > p { max-width: 62ch; }
        .about-band-copy > p:first-child { color: color-mix(in srgb, var(--foreground) 72%, var(--muted-foreground)); }
        .about-human-divider { display: block !important; width: 100% !important; height: 2px !important; min-height: 2px; margin: 0 0 30px !important; background: linear-gradient(90deg, #38bdf8, #2563eb, #a78bfa, #c084fc, #60a5fa, #38bdf8) !important; background-size: 300% 100%; animation: about-divider-shift 6s ease-in-out infinite; opacity: 0.95; }
        .about-band-human .about-pull-quote { margin-top: 42px !important; }
        .about-band-copy > p:last-child:not(.about-pull-quote) { border-left: 1px solid rgba(30, 64, 175, 0.42); padding-left: 18px; }
        .about-pull-quote { border-top: 1px solid rgba(30, 64, 175, 0.52); padding-top: 18px; }
        .about-band-idea { background: linear-gradient(90deg, rgba(30, 64, 175, 0.04), transparent 45%); }
        .about-band-idea .about-band-heading { border-left: 3px solid #1e40af; padding-left: 22px; }
        .about-band-cycle .about-band-heading { padding-bottom: 18px; border-bottom: 1px dashed rgba(30, 64, 175, 0.4); }
        .about-band-cycle { background: linear-gradient(90deg, rgba(14, 116, 144, 0.04), transparent 40%); }
        .about-band-system { background: linear-gradient(90deg, rgba(30, 64, 175, 0.05), transparent 35%); }
        .about-band-system .about-band-copy { border: 1px solid rgba(30, 64, 175, 0.2); padding: 24px; background: color-mix(in srgb, var(--background) 68%, transparent); }
        .about-band-human { background: linear-gradient(90deg, rgba(59, 130, 246, 0.04), transparent 60%); }
        .about-band-human .about-band-heading { transform: rotate(-1deg); }
        .about-band-human .about-pull-quote { border-top-style: double; }
        .about-band-network { background: linear-gradient(90deg, rgba(37, 99, 235, 0.04), transparent 50%); }
        .about-band-network .about-band-copy { border-top: 1px solid rgba(30, 64, 175, 0.3); padding-top: 24px; }
        .about-band-network .about-band-beacon { border-radius: 50%; }

        .about-signal-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
          margin-top: 1.25rem;
        }

        .about-signal-card {
          border: 1px solid rgba(30, 64, 175, 0.18);
          background: linear-gradient(180deg, rgba(30,64,175,0.09), rgba(30,64,175,0.02));
          padding: 14px 16px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .about-signal-card span {
          font-family: var(--font-mono);
          font-size: 10px;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: var(--muted-foreground);
        }

        .about-signal-card strong {
          font-size: clamp(1.5rem, 2vw, 2.1rem);
          line-height: 1;
          color: #1e40af;
          font-weight: 700;
        }

        .about-operator-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
          margin-top: 1.25rem;
          margin-bottom: 42px !important;
        }

        .about-operator-grid span {
          display: flex;
          min-height: 42px;
          align-items: center;
          justify-content: center;
          gap: 8px;
          border: 1px solid rgba(96, 165, 250, 0.34);
          border-radius: 999px;
          background: linear-gradient(135deg, rgba(30, 64, 175, 0.16), rgba(34, 211, 238, 0.06));
          padding: 10px 12px;
          font-family: var(--font-mono);
          font-size: 9px;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--foreground);
          text-align: center;
          white-space: nowrap;
          transition: border-color 200ms ease, background-color 200ms ease, transform 200ms ease;
        }

        .about-operator-grid span:hover {
          border-color: rgba(34, 211, 238, 0.8);
          background: linear-gradient(135deg, rgba(30, 64, 175, 0.26), rgba(34, 211, 238, 0.12));
          transform: translateY(-2px);
        }

        .about-idea-section {
          position: relative;
          overflow: hidden;
          background: radial-gradient(circle at 72% 48%, rgba(30, 64, 175, 0.15), transparent 30%), linear-gradient(105deg, transparent 0 52%, rgba(34, 211, 238, 0.035) 52.1%, transparent 52.3%);
        }
        .about-idea-shell { position: relative; }
        .about-idea-copy { animation: about-idea-copy-enter 1000ms cubic-bezier(.16, 1, .3, 1) both; }
        .about-idea-meta { animation: about-idea-copy-enter 800ms cubic-bezier(.16, 1, .3, 1) both; }
        .about-idea-title { max-width: 18ch; text-wrap: balance; font-weight: 400; }
        .about-idea-rule { height: 9px; }
        .about-idea-rule span { display: block; height: 1px; background: #1e40af; animation: about-rule-grow 900ms cubic-bezier(.16, 1, .3, 1) both; }
        .about-idea-rule span:nth-child(1) { width: 72px; }
        .about-idea-rule span:nth-child(2) { width: 22px; animation-delay: 120ms; opacity: .55; }
        .about-idea-rule span:nth-child(3) { width: 8px; animation-delay: 240ms; opacity: .35; }
        .about-idea-text { max-width: 52rem; animation: about-idea-copy-enter 1000ms cubic-bezier(.16, 1, .3, 1) 160ms both; }
        .about-idea-text p { max-width: 68ch; }
        .about-idea-text p + p { border-left: 2px solid rgba(30, 64, 175, 0.34); padding-left: 22px; }
        .about-idea-signals { animation: about-idea-copy-enter 1000ms cubic-bezier(.16, 1, .3, 1) 260ms both; }
        .about-idea-signals div { border-left: 1px solid color-mix(in srgb, var(--foreground) 12%, transparent); }
        .about-idea-signals div:first-child { border-left: 0; }
        .about-idea-signals span, .about-idea-signals strong { display: block; white-space: nowrap; }
        .about-idea-signals span { font-family: var(--font-mono); font-size: 9px; letter-spacing: .12em; text-transform: uppercase; color: var(--muted-foreground); }
        .about-idea-signals strong { margin-top: 8px; color: #1e40af; font-family: var(--font-display); font-size: 1.65rem; line-height: 1; }
        .about-idea-copy > .about-pull-quote { max-width: 48rem; margin-top: 2rem; border-top: 1px solid rgba(30, 64, 175, 0.45); padding-top: 18px; }
        .travel-intelligence-map { animation: travel-map-enter 1100ms cubic-bezier(.16, 1, .3, 1) 180ms both; }
        .travel-map-header, .travel-map-footer { display: flex; justify-content: space-between; font-family: var(--font-mono); font-size: 9px; letter-spacing: .16em; text-transform: uppercase; color: var(--muted-foreground); }
        .travel-map-header { border-top: 1px solid color-mix(in srgb, var(--foreground) 18%, transparent); padding-top: 14px; }
        .travel-map-status { color: #22d3ee; }
        .travel-map-status i { display: inline-block; width: 5px; height: 5px; margin-right: 7px; border-radius: 50%; background: #4ade80; box-shadow: 0 0 12px #4ade80; animation: travel-map-blink 1.8s ease-in-out infinite; }
        .travel-map-field { position: relative; aspect-ratio: 1 / 1.05; margin: 18px 0; overflow: hidden; border: 1px solid rgba(30, 64, 175, 0.32); background: rgba(3, 8, 14, 0.28); box-shadow: inset 0 0 80px rgba(30, 64, 175, 0.1), 0 0 50px rgba(30, 64, 175, 0.08); }
        .travel-map-grid { position: absolute; inset: 0; background-image: linear-gradient(rgba(96, 165, 250, .09) 1px, transparent 1px), linear-gradient(90deg, rgba(96, 165, 250, .09) 1px, transparent 1px); background-size: 34px 34px; transform: perspective(500px) rotateX(48deg) scale(1.8); transform-origin: center bottom; opacity: .55; }
        .travel-map-orbit { position: absolute; left: 50%; top: 50%; border: 1px solid rgba(34, 211, 238, 0.3); border-radius: 50%; transform: translate(-50%, -50%) rotate(-24deg); }
        .travel-map-orbit-one { width: 66%; height: 38%; animation: travel-map-orbit 14s linear infinite; }
        .travel-map-orbit-two { width: 78%; height: 55%; border-color: rgba(167, 139, 250, 0.22); transform: translate(-50%, -50%) rotate(42deg); animation: travel-map-orbit 19s linear infinite reverse; }
        .travel-map-route { position: absolute; left: 50%; top: 50%; width: 44%; height: 1px; transform-origin: left center; background: linear-gradient(90deg, #22d3ee, transparent); opacity: .75; }
        .travel-map-route-one { transform: rotate(26deg); animation: travel-map-route 3s ease-in-out infinite alternate; }
        .travel-map-route-two { transform: rotate(198deg); background: linear-gradient(90deg, #a78bfa, transparent); animation: travel-map-route 4s ease-in-out 500ms infinite alternate-reverse; }
        .travel-map-core { position: absolute; left: 50%; top: 50%; display: flex; height: 92px; width: 92px; transform: translate(-50%, -50%); flex-direction: column; align-items: center; justify-content: center; gap: 7px; border: 1px solid rgba(34, 211, 238, .72); border-radius: 50%; background: rgba(8, 18, 36, .82); color: #22d3ee; box-shadow: 0 0 0 12px rgba(34, 211, 238, .045), 0 0 38px rgba(34, 211, 238, .35); animation: travel-map-core 3.6s ease-in-out infinite; }
        .travel-map-core svg { width: 26px; height: 26px; stroke-width: 1.2; }
        .travel-map-core span, .travel-map-node span { font-family: var(--font-mono); font-size: 8px; letter-spacing: .16em; }
        .travel-map-node { position: absolute; display: flex; height: 52px; width: 52px; flex-direction: column; align-items: center; justify-content: center; gap: 4px; border: 1px solid rgba(96, 165, 250, .55); background: rgba(8, 18, 36, .8); color: #60a5fa; box-shadow: 0 0 18px rgba(37, 99, 235, .18); animation: travel-map-node 3s ease-in-out infinite; }
        .travel-map-node svg { width: 17px; height: 17px; stroke-width: 1.5; }
        .travel-map-node-one { left: 13%; top: 24%; animation-delay: 200ms; }
        .travel-map-node-two { right: 12%; top: 20%; animation-delay: 800ms; color: #a78bfa; }
        .travel-map-node-three { right: 17%; bottom: 20%; animation-delay: 1400ms; color: #4ade80; }
        .travel-map-footer { border-bottom: 1px solid color-mix(in srgb, var(--foreground) 18%, transparent); padding-bottom: 14px; }
        :global(.travel-intelligence-map) { animation: travel-map-enter 1100ms cubic-bezier(.16, 1, .3, 1) 180ms both; }
        :global(.travel-map-header), :global(.travel-map-footer) { display: flex; justify-content: space-between; font-family: var(--font-mono); font-size: 9px; letter-spacing: .16em; text-transform: uppercase; color: var(--muted-foreground); }
        :global(.travel-map-header) { border-top: 1px solid color-mix(in srgb, var(--foreground) 18%, transparent); padding-top: 14px; }
        :global(.travel-map-status) { color: #22d3ee; }
        :global(.travel-map-status i) { display: inline-block; width: 5px; height: 5px; margin-right: 7px; border-radius: 50%; background: #4ade80; box-shadow: 0 0 12px #4ade80; animation: travel-map-blink 1.8s ease-in-out infinite; }
        :global(.travel-map-field) { position: relative; aspect-ratio: 1 / 1.05; margin: 18px 0; overflow: hidden; border: 1px solid rgba(30, 64, 175, 0.32); background: rgba(3, 8, 14, 0.28); box-shadow: inset 0 0 80px rgba(30, 64, 175, 0.1), 0 0 50px rgba(30, 64, 175, 0.08); }
        :global(.travel-map-field)::before { content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; background: linear-gradient(90deg, rgba(3, 8, 14, .72), transparent 18%, transparent 82%, rgba(3, 8, 14, .72)), linear-gradient(180deg, rgba(96, 165, 250, .08), transparent 30%, rgba(3, 8, 14, .5)); box-shadow: inset 0 0 90px rgba(3, 8, 14, .8), inset 0 -35px 55px rgba(30, 64, 175, .16); }
        :global(.travel-map-field)::after { content: ""; position: absolute; right: -8%; bottom: -12%; left: -8%; z-index: 0; height: 54%; pointer-events: none; background: repeating-linear-gradient(90deg, transparent 0, transparent 11.5%, rgba(96, 165, 250, .12) 11.6%, rgba(96, 165, 250, .12) 11.8%, transparent 11.9%, transparent 23.5%), repeating-linear-gradient(0deg, transparent 0, transparent 17%, rgba(96, 165, 250, .1) 17.2%, transparent 17.5%); transform: perspective(380px) rotateX(58deg) scaleY(1.5); transform-origin: center bottom; opacity: .72; }
        :global(.travel-map-grid), :global(.travel-map-orbit), :global(.travel-map-route) { z-index: 1; }
        :global(.travel-map-core), :global(.travel-map-node) { z-index: 2; }
        :global(.travel-map-grid) { position: absolute; inset: 0; background-image: linear-gradient(rgba(96, 165, 250, .09) 1px, transparent 1px), linear-gradient(90deg, rgba(96, 165, 250, .09) 1px, transparent 1px); background-size: 34px 34px; transform: perspective(500px) rotateX(48deg) scale(1.8); transform-origin: center bottom; opacity: .55; }
        :global(.travel-map-orbit) { position: absolute; left: 50%; top: 50%; border: 1px solid rgba(34, 211, 238, 0.3); border-radius: 50%; transform: translate(-50%, -50%) rotate(-24deg); }
        :global(.travel-map-orbit-one) { width: 66%; height: 38%; animation: travel-map-orbit 14s linear infinite; }
        :global(.travel-map-orbit-two) { width: 78%; height: 55%; border-color: rgba(167, 139, 250, 0.22); transform: translate(-50%, -50%) rotate(42deg); animation: travel-map-orbit 19s linear infinite reverse; }
        :global(.travel-map-route) { position: absolute; left: 50%; top: 50%; width: 44%; height: 1px; transform-origin: left center; background: linear-gradient(90deg, #22d3ee, transparent); opacity: .75; }
        :global(.travel-map-route-one) { transform: rotate(26deg); animation: travel-map-route 3s ease-in-out infinite alternate; }
        :global(.travel-map-route-two) { transform: rotate(198deg); background: linear-gradient(90deg, #a78bfa, transparent); animation: travel-map-route 4s ease-in-out 500ms infinite alternate-reverse; }
        :global(.travel-map-connection) { position: absolute; z-index: 1; height: 1px; transform-origin: left center; background: linear-gradient(90deg, rgba(34, 211, 238, .85), rgba(96, 165, 250, .35), transparent); opacity: .85; }
        :global(.travel-map-connection)::after { content: ""; position: absolute; left: 18%; top: -2px; height: 5px; width: 5px; border-radius: 50%; background: #22d3ee; box-shadow: 0 0 10px #22d3ee; animation: travel-map-connection-pulse 2.8s ease-in-out infinite; }
        :global(.travel-map-connection-move) { width: 37%; transform: rotate(-147deg); }
        :global(.travel-map-connection-stay) { width: 39%; transform: rotate(-37deg); background: linear-gradient(90deg, rgba(167, 139, 250, .85), rgba(96, 165, 250, .35), transparent); }
        :global(.travel-map-connection-stay)::after { background: #a78bfa; box-shadow: 0 0 10px #a78bfa; animation-delay: 900ms; }
        :global(.travel-map-core) { position: absolute; left: 50%; top: 50%; display: flex; height: 92px; width: 92px; transform: translate(-50%, -50%); flex-direction: column; align-items: center; justify-content: center; gap: 7px; border: 1px solid rgba(34, 211, 238, .72); border-radius: 50%; background: rgba(8, 18, 36, .82); color: #22d3ee; box-shadow: 0 0 0 12px rgba(34, 211, 238, .045), 0 0 38px rgba(34, 211, 238, .35); animation: travel-map-core 3.6s ease-in-out infinite; }
        :global(.travel-map-core svg) { width: 26px; height: 26px; stroke-width: 1.2; }
        :global(.travel-map-core span), :global(.travel-map-node span) { font-family: var(--font-mono); font-size: 8px; letter-spacing: .16em; }
        :global(.travel-map-node) { position: absolute; display: flex; height: 52px; width: 52px; flex-direction: column; align-items: center; justify-content: center; gap: 4px; border: 1px solid rgba(96, 165, 250, .55); background: rgba(8, 18, 36, .8); color: #60a5fa; box-shadow: 0 0 18px rgba(37, 99, 235, .18); animation: travel-map-node 3s ease-in-out infinite; }
        :global(.travel-map-node svg) { width: 17px; height: 17px; stroke-width: 1.5; }
        :global(.travel-map-node-one) { left: 13%; top: 24%; animation-delay: 200ms; }
        :global(.travel-map-node-two) { right: 12%; top: 20%; animation-delay: 800ms; color: #a78bfa; }
        :global(.travel-map-node-three) { right: 17%; bottom: 20%; animation-delay: 1400ms; color: #4ade80; }
        :global(.travel-map-footer) { border-bottom: 1px solid color-mix(in srgb, var(--foreground) 18%, transparent); padding-bottom: 14px; }
        :global(.about-journey-section) { position: relative; overflow: hidden; background: radial-gradient(circle at 42% 70%, rgba(34, 211, 238, 0.08), transparent 26%), linear-gradient(180deg, transparent 0 62%, rgba(30, 64, 175, 0.04) 62.1%, transparent 62.3%); }
        :global(.about-technology-section) { position: relative; overflow: hidden; background: radial-gradient(circle at 78% 50%, rgba(34, 211, 238, 0.09), transparent 34%), linear-gradient(90deg, transparent, rgba(30, 64, 175, 0.04)); }
        :global(html.dark .about-technology-section) { background: radial-gradient(circle at 78% 50%, rgba(34, 211, 238, 0.1), transparent 34%), linear-gradient(90deg, #05080d, #071426 52%, #05080d); }
        :global(.about-technology-shell) { position: relative; }
        :global(.about-technology-copy) { animation: technology-copy-enter 900ms cubic-bezier(.16, 1, .3, 1) both; }
        :global(.about-technology-title) { position: relative; max-width: 24ch; padding-bottom: 32px; border-bottom: 0; text-transform: uppercase; }
        :global(.about-technology-title)::after { content: ""; position: absolute; right: 0; bottom: 0; left: 0; height: 2px; background: linear-gradient(90deg, #38bdf8, #2563eb, #a78bfa, #c084fc, #60a5fa, #38bdf8); background-size: 300% 100%; animation: about-divider-shift 6s ease-in-out infinite; }
        :global(.about-technology-title .about-reactive-word), :global(.about-band-heading .about-reactive-word) { display: inline-block; color: transparent; background: linear-gradient(100deg, #315bd4 0%, #2563eb 22%, #22d3ee 43%, #4ade80 62%, #a78bfa 82%, #5144c7 100%); background-size: 300% 100%; background-clip: text; -webkit-background-clip: text; animation: about-word-shift 10s ease-in-out infinite; }
        :global([dir="rtl"] .about-technology-copy .text-left) { text-align: right; }
        :global(.about-signal-cycle) { position: relative; display: block; height: 1.4em; min-width: 100%; }
        :global(.about-signal-cycle > span) { position: absolute; left: 50%; white-space: nowrap; transform: translateX(-50%); animation: about-signal-current 8s ease-in-out infinite; }
        :global(.about-signal-cycle > span:nth-child(2)) { animation-name: about-signal-next; opacity: 0; }
        :global(.about-lens-cycle) { position: relative; display: block; height: 9.2em; width: 100%; }
        :global(.about-lens-cycle > span) { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 0 8px; animation: about-lens-current 8s ease-in-out infinite; }
        :global(.about-lens-cycle > span:nth-child(2)) { animation-name: about-lens-next; opacity: 0; }
        :global(.about-layer-machine) { animation: technology-machine-enter 1100ms cubic-bezier(.16, 1, .3, 1) 160ms both; }
        :global(.about-layer-machine-top), :global(.about-layer-machine-bottom) { display: flex; justify-content: space-between; font-family: var(--font-mono); font-size: 9px; letter-spacing: .15em; text-transform: uppercase; color: var(--muted-foreground); }
        :global(.about-layer-machine-top) { border-top: 1px solid rgba(34, 211, 238, .45); padding-top: 12px; }
        :global(.about-layer-readout) { color: #22d3ee; }
        :global(.about-layer-stage) { --layer-stage-base: rgba(3, 8, 14, .96); --layer-stage-mid: rgba(8, 18, 36, .78); --layer-stage-glow: rgba(30, 64, 175, .22); position: relative; isolation: isolate; height: 390px; margin: 16px 0; overflow: hidden; border: 1px solid rgba(34, 211, 238, .3); border-radius: 12px; background-color: var(--layer-stage-base); background-image: radial-gradient(ellipse at 49% 48%, var(--layer-stage-glow), transparent 38%), linear-gradient(90deg, var(--layer-stage-base), var(--layer-stage-mid) 50%, var(--layer-stage-base)); box-shadow: inset 0 0 70px rgba(3, 8, 14, .8), 0 0 45px rgba(34, 211, 238, .08); }
        :global(html.dark .about-layer-stage) { --layer-stage-base: rgba(3, 8, 14, .96); --layer-stage-mid: rgba(8, 18, 36, .78); --layer-stage-glow: rgba(30, 64, 175, .22); }
        :global(.about-flow-input), :global(.about-flow-output) { position: absolute; top: 14%; bottom: 14%; z-index: 1; display: flex; flex-direction: column; justify-content: center; gap: 0; overflow: hidden; mask-image: linear-gradient(90deg, transparent, #000 7%, #000 88%, transparent); }
        :global(.about-flow-input) { left: 0; width: 50%; padding-right: 12px; }
        :global(.about-flow-output) { right: 0; width: 50%; padding-left: 12px; }
        :global(.about-flow-input)::before, :global(.about-flow-output)::before { content: ""; position: absolute; inset: 8% 0; z-index: -1; pointer-events: none; background: repeating-linear-gradient(180deg, transparent 0 18%, rgba(96, 165, 250, .07) 18.2% 18.5%, transparent 18.7% 20%); }
        :global(.about-flow-output)::before { background: repeating-linear-gradient(180deg, transparent 0 31%, rgba(74, 222, 128, .08) 31.2% 31.6%, transparent 31.8% 34%); }
        :global(.about-flow-lane), :global(.about-output-lane) { display: flex; width: max-content; align-items: center; gap: 0; white-space: nowrap; will-change: transform; }
        :global(.about-flow-lane) { min-height: 24px; margin-top: -8px; line-height: .75; }
        :global(.about-flow-lane:first-child), :global(.about-output-lane:first-child) { margin-top: 0; }
        :global(.about-flow-lane:nth-child(2)) { margin-left: -110px; }
        :global(.about-flow-lane:nth-child(3)) { margin-left: -34px; }
        :global(.about-flow-lane:nth-child(4)) { margin-left: -150px; }
        :global(.about-flow-lane:nth-child(5)) { margin-left: -62px; }
        :global(.about-flow-lane:nth-child(6)) { margin-left: -130px; }
        :global(.about-flow-lane:nth-child(7)) { margin-left: -18px; }
        :global(.about-flow-lane:nth-child(8)) { margin-left: -95px; }
        :global(.about-flow-lane:nth-child(9)) { margin-left: -42px; }
        :global(.about-flow-lane) { animation: seamless-flow-right 18s linear infinite; }
        :global(.about-flow-lane:nth-child(2)) { animation-duration: 20s; }
        :global(.about-flow-lane:nth-child(3)) { animation-duration: 16s; }
        :global(.about-flow-lane:nth-child(4)) { animation-duration: 22s; }
        :global(.about-flow-lane:nth-child(5)) { animation-duration: 19s; }
        :global(.about-flow-lane:nth-child(6)) { animation-duration: 21s; }
        :global(.about-flow-lane:nth-child(7)) { animation-duration: 17s; }
        :global(.about-flow-lane:nth-child(8)) { animation-duration: 23s; }
        :global(.about-flow-lane:nth-child(9)) { animation-duration: 18.5s; }
        :global(.about-output-lane:nth-child(2)) { margin-left: -180px; }
        :global(.about-output-lane:nth-child(3)) { margin-left: -70px; }
        :global(.about-output-lane:nth-child(4)) { margin-left: -220px; }
        :global(.about-output-lane:nth-child(5)) { margin-left: -35px; }
        :global(.about-output-lane:nth-child(6)) { margin-left: -145px; }
        :global(.about-output-lane) { gap: 24px; animation: seamless-flow-right 22s linear infinite; }
        :global(.about-output-lane span:last-child)::after { content: ""; display: inline-block; width: 24px; }
        :global(.about-output-lane:nth-child(2)) { animation-duration: 24s; }
        :global(.about-output-lane:nth-child(3)) { animation-duration: 25s; }
        :global(.about-output-lane:nth-child(4)) { animation-duration: 23s; }
        :global(.about-output-lane:nth-child(5)) { animation-duration: 26s; }
        :global(.about-output-lane:nth-child(6)) { animation-duration: 24.5s; }
        :global(.about-output-lane:nth-child(7)) { animation-duration: 25.5s; }
        :global(.about-output-lane:nth-child(8)) { animation-duration: 23.5s; }
        :global(.about-output-lane:nth-child(9)) { animation-duration: 26.5s; }
        :global(.about-flow-lane:nth-child(2n) span) { opacity: .62; }
        :global(.about-flow-lane:nth-child(3n) span) { opacity: .34; }
        :global(.about-flow-input span), :global(.about-flow-output span) { display: block; flex: 0 0 auto; white-space: nowrap; font-family: var(--font-mono); letter-spacing: .08em; }
        :global(.about-flow-input span) { position: relative; font-size: 9px; color: #60a5fa; text-shadow: 1px 0 0 rgba(34, 211, 238, .5), -1px 0 0 rgba(30, 64, 175, .35), 0 0 8px rgba(34, 211, 238, .45); animation: raw-flow 5s ease-in-out infinite alternate; }
        :global(.about-flow-input span:not(:last-child))::after { content: "//"; margin-left: 2px; color: rgba(34, 211, 238, .28); }
        :global(.about-flow-output span) { font-size: 10px; color: #7ef7bd; opacity: 1; text-transform: uppercase; text-shadow: 0 0 5px rgba(74, 222, 128, .7), 0 0 14px rgba(34, 211, 238, .42); animation: none; }
        :global(.about-flow-output span:not(:last-child))::after { content: "  /  "; color: rgba(126, 247, 189, .52); }
        :global(.about-flow-output span:nth-child(2n)) { color: #67e8f9; }
        :global(.about-layer-stage > .card-scanner-gate) { pointer-events: none; }
        :global(html:not(.dark) .about-flow-input span) { color: #315bd4; text-shadow: 0 0 8px rgba(30, 64, 175, .24); }
        :global(html:not(.dark) .about-flow-output span) { color: #087f5b; text-shadow: 0 0 5px rgba(8, 127, 91, .38), 0 0 12px rgba(8, 145, 178, .2); }
        @keyframes raw-flow { from { opacity: .5; } to { opacity: .9; } }
        @keyframes seamless-flow-right { from { transform: translateX(-50%); } to { transform: translateX(0); } }
        @keyframes resolved-flow { from { opacity: .75; } to { opacity: 1; } }
        :global(.about-layer-stage)::before { content: ""; position: absolute; inset: 0; background: transparent; opacity: 0; display: none; }
        :global(.about-layer-depth) { position: absolute; pointer-events: none; border: 1px solid rgba(96, 165, 250, .1); transform: skewY(-12deg); }
        :global(.about-layer-depth-back) { inset: 13% 13% 17%; border-bottom-color: rgba(34, 211, 238, .18); }
        :global(.about-layer-depth-front) { inset: 21% 7% 9%; border-color: rgba(34, 211, 238, .08); }
        :global(.about-data-hose) { position: absolute; left: 5%; display: flex; width: 42%; flex-wrap: wrap; align-content: center; gap: 10px 14px; border: 1px solid rgba(96, 165, 250, .28); border-left: 0; background: linear-gradient(90deg, rgba(30, 64, 175, .12), transparent); padding: 20px 18px; }
        :global(.about-data-hose)::after { content: ""; position: absolute; right: -16%; top: 50%; width: 18%; height: 1px; background: linear-gradient(90deg, rgba(34, 211, 238, .5), transparent); }
        :global(.about-data-hose-one) { top: 22%; height: 24%; }
        :global(.about-data-hose-two) { top: 54%; height: 24%; border-color: rgba(167, 139, 250, .25); background: linear-gradient(90deg, rgba(109, 76, 194, .12), transparent); }
        :global(.about-data-hose span) { font-family: var(--font-mono); font-size: 10px; letter-spacing: .12em; color: #60a5fa; animation: data-scramble 2.6s steps(2) infinite; }
        :global(.about-data-hose-two span) { color: #a78bfa; }
        :global(.about-data-tunnel) { position: absolute; top: 19%; left: 3%; z-index: 2; width: 47%; height: 62%; overflow: hidden; border: 1px solid rgba(34, 211, 238, .4); border-right: 0; border-radius: 44% 0 0 44%; background: radial-gradient(ellipse at 92% 50%, rgba(34, 211, 238, .2), transparent 34%), linear-gradient(90deg, rgba(30, 64, 175, .1), rgba(34, 211, 238, .08)); box-shadow: inset 18px 0 35px rgba(3, 8, 14, .35), inset -18px 0 28px rgba(34, 211, 238, .16); }
        :global(.about-data-tunnel)::before { content: ""; position: absolute; inset: 0; z-index: 3; pointer-events: none; border-radius: inherit; background: radial-gradient(ellipse at center, transparent 28%, rgba(3, 8, 14, .28) 96%), linear-gradient(90deg, rgba(3, 8, 14, .48), transparent 24%, transparent 78%, rgba(34, 211, 238, .18)); }
        :global(.about-data-tunnel-wall) { position: absolute; left: -8%; width: 116%; height: 1px; border-top: 1px solid rgba(96, 165, 250, .24); transform: rotate(-8deg); transform-origin: center; }
        :global(.about-data-tunnel-wall-top) { top: 17%; }
        :global(.about-data-tunnel-wall-bottom) { bottom: 17%; transform: rotate(8deg); }
        :global(.about-data-stream) { position: absolute; left: -18%; display: flex; width: 150%; align-items: center; gap: 12px; white-space: nowrap; }
        :global(.about-data-stream-one) { top: 24%; animation: data-flow-one 8s linear infinite; }
        :global(.about-data-stream-two) { top: 45%; left: -35%; animation: data-flow-two 6.5s linear infinite; }
        :global(.about-data-stream-three) { top: 66%; left: -8%; animation: data-flow-three 9s linear infinite; }
        :global(.about-data-stream span) { flex: 0 0 auto; font-family: var(--font-mono); font-size: 10px; letter-spacing: .14em; color: rgba(96, 165, 250, .78); text-shadow: 0 0 8px rgba(34, 211, 238, .55); }
        :global(.about-data-stream-two span) { color: rgba(167, 139, 250, .82); }
        :global(.about-data-stream-three span) { color: rgba(34, 211, 238, .78); }
        :global(html:not(.dark) .about-data-tunnel) { border-color: rgba(30, 64, 175, .28); background: radial-gradient(ellipse at 92% 50%, rgba(34, 211, 238, .14), transparent 34%), linear-gradient(90deg, rgba(30, 64, 175, .06), rgba(34, 211, 238, .08)); box-shadow: inset 18px 0 35px rgba(30, 64, 175, .08), inset -18px 0 28px rgba(34, 211, 238, .1); }
        :global(html:not(.dark) .about-data-tunnel)::before { background: radial-gradient(ellipse at center, transparent 28%, rgba(255, 255, 255, .28) 96%), linear-gradient(90deg, rgba(30, 64, 175, .08), transparent 24%, transparent 78%, rgba(34, 211, 238, .12)); }
        :global(html:not(.dark) .about-data-stream span) { color: rgba(30, 64, 175, .68); text-shadow: 0 0 8px rgba(30, 64, 175, .28); }
        @keyframes data-flow-one { from { transform: translateX(0); } to { transform: translateX(-28%); } }
        @keyframes data-flow-two { from { transform: translateX(0); } to { transform: translateX(-24%); } }
        @keyframes data-flow-three { from { transform: translateX(0); } to { transform: translateX(-30%); } }
        :global(.about-layer-gate) { position: absolute; top: 25%; left: 45%; z-index: 0; height: 50%; width: 14%; overflow: hidden; border: none; background: transparent; box-shadow: none; display: none !important; }
        :global(.about-layer-gate)::before, :global(.about-layer-gate)::after { content: ""; position: absolute; left: 50%; z-index: 6; width: 18px; height: 18px; border: 1px solid #22d3ee; transform: translateX(-50%) rotate(45deg); }
        :global(.about-layer-gate)::before { top: -10px; }
        :global(.about-layer-gate)::after { bottom: -10px; }
        :global(.about-layer-gate span) { z-index: 1; font-family: var(--font-mono); font-size: 9px; line-height: 1.7; letter-spacing: .14em; text-align: center; }
        :global(.about-layer-gate i) { height: 8px; width: 8px; border: 1px solid #4ade80; border-radius: 50%; box-shadow: 0 0 14px #4ade80; animation: gate-pulse 1.7s ease-in-out infinite; }
        :global(.about-layer-gate-beam) { position: absolute; inset: 10px; border: 1px dashed rgba(34, 211, 238, .38); }
        :global(.about-layer-gate .card-scanner-gate) { position: absolute; inset: 0; z-index: 4; width: 100%; height: 100%; background: transparent; overflow: hidden; }
        :global(.about-layer-gate .card-scanner-gate .card-stream) { display: none; }
        :global(.about-layer-gate .card-scanner-gate #particleCanvas), :global(.about-layer-gate .card-scanner-gate #scannerCanvas) { top: 50%; left: 0; width: 100%; height: 100%; transform: translateY(-50%); }
        :global(.about-layer-gate .card-scanner-gate #particleCanvas) { opacity: .8; }
        :global(.about-layer-gate .card-scanner-gate #scannerCanvas) { z-index: 5; }
        :global(.about-resolved-stream) { position: absolute; top: 25%; right: 4%; display: flex; height: 50%; width: 34%; flex-direction: column; justify-content: space-around; overflow: hidden; border-right: 0; padding-left: 20px; }
        :global(.about-resolved-stream)::before { content: ""; position: absolute; top: 0; bottom: 0; left: 0; width: 1px; background: linear-gradient(to bottom, transparent, #4ade80, transparent); }
        :global(.about-resolved-stream span) { font-family: var(--font-display); font-size: clamp(1rem, 2vw, 1.6rem); letter-spacing: .08em; color: #4ade80; opacity: 0; animation: resolved-word 4s ease-out infinite; }
        :global(.about-resolved-stream span:nth-child(2n)) { color: #22d3ee; }
        :global(.about-layer-exit) { position: absolute; top: 49%; right: -3%; width: 28%; height: 1px; background: linear-gradient(90deg, rgba(74, 222, 128, .55), transparent); transform: rotate(-8deg); opacity: .55; }
        :global(.about-layer-machine-bottom) { border-bottom: 1px solid rgba(34, 211, 238, .32); padding-bottom: 12px; }
        :global(.about-layer-stage > .card-scanner-container) { position: absolute !important; inset: 0 !important; z-index: 5 !important; width: 100% !important; height: 100% !important; background: transparent !important; overflow: hidden !important; pointer-events: none !important; }
        :global(.about-layer-stage > .card-scanner-container .card-stream) { width: 100% !important; pointer-events: none !important; cursor: default !important; }
        :global(.about-layer-stage > .card-scanner-container .card-line), :global(.about-layer-stage > .card-scanner-container .card-wrapper) { pointer-events: none !important; cursor: default !important; }
        :global(.about-layer-stage > .card-scanner-container .card-normal), :global(.about-layer-stage > .card-scanner-container .card-ascii) { visibility: hidden !important; }
        :global(.about-layer-stage > .card-scanner-container #particleCanvas) { display: none !important; }
        :global(.about-layer-stage > .card-scanner-container #scannerCanvas) { top: 28.5% !important; left: 0 !important; width: 100% !important; height: 43% !important; transform: none !important; }
        :global(.about-layer-stage > .card-scanner-gate) { position: absolute !important; inset: 0 !important; z-index: 5 !important; width: 100% !important; height: 100% !important; background: transparent !important; overflow: visible !important; pointer-events: none !important; }
        :global(.about-layer-stage > .card-scanner-gate .card-scanner-container) { width: 100% !important; height: 100% !important; background: transparent !important; position: relative !important; }
        :global(.about-layer-stage > .card-scanner-gate canvas) { position: absolute !important; left: 0 !important; top: 0 !important; width: 100% !important; height: 100% !important; opacity: 1 !important; display: block !important; z-index: 10 !important; }
        :global(.about-layer-stage > .card-scanner-gate #scannerCanvas) { opacity: 1 !important; z-index: 11 !important; }
        :global(.about-layer-stage > .card-scanner-gate #particleCanvas) { opacity: 0.9 !important; z-index: 10 !important; }
        :global(html:not(.dark) .about-technology-section), :global(.light .about-technology-section) { background: #fff; }
        :global(html:not(.dark) .about-layer-stage), :global(.light .about-layer-stage) { --layer-stage-base: rgba(248, 252, 255, .98); --layer-stage-mid: rgba(255, 255, 255, .98); --layer-stage-glow: rgba(34, 211, 238, .2); border-color: rgba(30, 64, 175, .32); background-image: radial-gradient(ellipse at 50% 48%, rgba(34, 211, 238, .18), transparent 38%), radial-gradient(ellipse at 12% 10%, rgba(96, 165, 250, .16), transparent 34%), linear-gradient(90deg, rgba(239, 246, 255, .98), rgba(255, 255, 255, .99) 50%, rgba(239, 246, 255, .98)), linear-gradient(rgba(30, 64, 175, .045) 1px, transparent 1px), linear-gradient(90deg, rgba(30, 64, 175, .045) 1px, transparent 1px); background-size: auto, auto, auto, 32px 32px, 32px 32px; box-shadow: inset 0 0 70px rgba(30, 64, 175, .08), 0 18px 50px rgba(30, 64, 175, .1), 0 0 45px rgba(34, 211, 238, .1); }
        :global(html.dark .about-layer-stage), :global(.dark .about-layer-stage) { --layer-stage-base: rgba(3, 8, 14, .96); --layer-stage-mid: rgba(8, 18, 36, .78); --layer-stage-glow: rgba(30, 64, 175, .22); border-color: rgba(34, 211, 238, .3); background-image: radial-gradient(ellipse at 49% 48%, rgba(30, 64, 175, .22), transparent 38%), linear-gradient(90deg, rgba(3, 8, 14, .96), rgba(8, 18, 36, .78) 50%, rgba(3, 8, 14, .96)), linear-gradient(rgba(96, 165, 250, .045) 1px, transparent 1px), linear-gradient(90deg, rgba(96, 165, 250, .045) 1px, transparent 1px); background-size: auto, auto, auto, 32px 32px; box-shadow: inset 0 0 70px rgba(3, 8, 14, .8), 0 0 45px rgba(34, 211, 238, .08); }
        :global(html:not(.dark) .about-layer-stage > .card-scanner-container #scannerCanvas) { opacity: .2 !important; mix-blend-mode: multiply; }
        :global(html:not(.dark) .about-layer-stage > .card-scanner-container .card-stream) { opacity: .18; }
        :global(html:not(.dark) .about-layer-gate) { background: rgba(239, 246, 255, .9); color: #1e40af; }
        :global(html:not(.dark) .about-layer-gate .card-scanner-gate #particleCanvas), :global(html:not(.dark) .about-layer-gate .card-scanner-gate #scannerCanvas) { opacity: .55; }
        :global(html:not(.dark) .about-layer-machine-bottom) { border-color: rgba(30, 64, 175, .2); }
        :global(html:not(.dark) .about-human-lens) { background: rgba(255, 255, 255, .98) !important; border-color: rgba(37, 99, 235, .72); box-shadow: 0 0 0 7px rgba(37, 99, 235, .08), 0 0 0 11px rgba(37, 99, 235, .18), 0 0 42px rgba(34, 211, 238, .28), inset 0 0 36px rgba(34, 211, 238, .1); }
        :global(html:not(.dark) .about-human-lens-text) { color: #1e40af !important; text-shadow: 0 0 10px rgba(34, 211, 238, .22); }
        :global(html:not(.dark) .about-instrument-magnifier) { background: radial-gradient(circle at 50% 50%, rgba(34, 211, 238, .12), transparent 42%), repeating-linear-gradient(0deg, transparent 0 25px, rgba(30, 64, 175, .06) 26px, transparent 27px); }
        :global(html:not(.dark) .about-magnifier-data) { color: rgba(30, 64, 175, .3); }
        :global(html:not(.dark) .about-magnifier-lens) { border-color: rgba(37, 99, 235, .72); background: rgba(255, 255, 255, .98); box-shadow: 0 0 0 8px rgba(255, 255, 255, .72), 0 0 0 10px rgba(37, 99, 235, .18), 0 0 32px rgba(34, 211, 238, .26), inset 0 0 28px rgba(34, 211, 238, .1); }
        :global(html:not(.dark) .about-magnifier-lens::after) { border-color: rgba(37, 99, 235, .16); }
        :global(html:not(.dark) .about-magnifier-readable) { color: #1e40af; text-shadow: 0 0 8px rgba(34, 211, 238, .2); }
        :global(html:not(.dark) .about-magnifier-handle) { background: linear-gradient(180deg, #2563eb, #22d3ee); box-shadow: 0 0 18px rgba(34, 211, 238, .28); }
        @keyframes technology-copy-enter { from { opacity: 0; transform: translateY(22px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes technology-machine-enter { from { opacity: 0; transform: translateX(28px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes data-scramble { 0%, 100% { opacity: .45; transform: translateX(0); } 50% { opacity: 1; transform: translateX(5px); } }
        @keyframes gate-pulse { 0%, 100% { opacity: .35; transform: scale(.75); } 50% { opacity: 1; transform: scale(1.2); } }
        @keyframes resolved-word { 0%, 15% { opacity: 0; transform: translateX(-16px); filter: blur(4px); } 35%, 68% { opacity: 1; transform: translateX(0); filter: blur(0); } 88%, 100% { opacity: 0; transform: translateX(42px); filter: blur(5px); } }
        :global(.about-journey-shell) { position: relative; }
        :global(.about-journey-heading) { animation: journey-heading-enter 900ms cubic-bezier(.16, 1, .3, 1) both; }
        :global(.about-journey-title) { width: 100%; text-align: left; }
        :global([dir="rtl"] .about-journey-title) { text-align: right; }
        :global(.about-journey-title-line) { display: block; }
        :global(.about-journey-title-line + .about-journey-title-line) { margin-top: .08em; }
        :global(.about-journey-business-line) { position: relative; display: inline-block !important; padding-bottom: 28px; border-bottom: 0; }
        :global(.about-journey-business-line)::after { content: ""; position: absolute; right: 0; bottom: 0; left: 0; height: 2px; background: linear-gradient(90deg, #38bdf8, #2563eb, #a78bfa, #c084fc, #60a5fa, #38bdf8); background-size: 300% 100%; animation: about-divider-shift 6s ease-in-out infinite; }
        :global(.about-journey-title-line .about-reactive-word) { display: inline; }
        :global(.about-journey-title-line .about-reactive-word) { color: transparent; background: linear-gradient(100deg, #315bd4 0%, #2563eb 22%, #22d3ee 43%, #4ade80 62%, #a78bfa 82%, #5144c7 100%); background-size: 300% 100%; background-clip: text; -webkit-background-clip: text; animation: about-word-shift 10s ease-in-out infinite; }
        :global(.about-journey-title-line .about-reactive-business) { display: inline; color: transparent; background: linear-gradient(100deg, #7c3aed 0%, #a855f7 28%, #22d3ee 58%, #38bdf8 78%, #2563eb 100%); background-size: 300% 100%; background-clip: text; -webkit-background-clip: text; animation: about-word-shift 10s ease-in-out infinite reverse; }
        :global(.about-journey-road) { position: relative; min-height: 270px; margin-top: 84px; }
        :global(.about-road-line) { position: absolute; right: 4%; bottom: 38px; left: 2%; height: 10px; border-top: 1px solid rgba(34, 211, 238, 0.5); border-bottom: 1px solid rgba(30, 64, 175, 0.45); background: repeating-linear-gradient(90deg, transparent 0 18px, rgba(96, 165, 250, 0.22) 19px 20px); box-shadow: 0 0 24px rgba(34, 211, 238, 0.12); }
        :global(.about-road-line) { position: absolute; right: 4%; bottom: 34px; left: 2%; height: 18px; border-top: 2px solid rgba(34, 211, 238, 0.6); border-bottom: 2px solid rgba(30, 64, 175, 0.5); background: repeating-linear-gradient(90deg, transparent 0 18px, rgba(96, 165, 250, 0.28) 19px 21px); box-shadow: 0 0 30px rgba(34, 211, 238, 0.16); }
        :global(.about-road-line)::before, :global(.about-road-line)::after { content: ""; position: absolute; top: -5px; height: 18px; width: 1px; background: #22d3ee; }
        :global(.about-road-line)::before { left: 0; }
        :global(.about-road-line)::after { right: 0; }
        :global(.about-road-progress) { display: block; height: 100%; width: 72%; background: linear-gradient(90deg, rgba(34, 211, 238, 0.32), rgba(30, 64, 175, 0.05)); animation: journey-road-progress 2s cubic-bezier(.16, 1, .3, 1) both; }
        :global(.about-road-stop) { position: absolute; bottom: 0; height: 270px; width: 22%; animation: journey-stop-enter 800ms cubic-bezier(.16, 1, .3, 1) both; }
        :global(.about-road-stop-1) { left: 0; animation-delay: 180ms; }
        :global(.about-road-stop-2) { left: 24%; animation-delay: 300ms; }
        :global(.about-road-stop-3) { left: 48%; animation-delay: 420ms; }
        :global(.about-road-stop-4) { left: 72%; animation-delay: 540ms; }
        :global(.about-road-node) { position: absolute; z-index: 2; right: 0; bottom: 19px; display: flex; height: 48px; width: 48px; margin: 0; align-items: center; justify-content: center; border: 1px solid #22d3ee; border-radius: 50%; background: var(--background); color: #22d3ee; box-shadow: 0 0 0 8px color-mix(in srgb, #22d3ee 10%, transparent), 0 0 20px rgba(34, 211, 238, 0.3); }
        :global(.about-road-node) { position: absolute; z-index: 2; right: 0; bottom: 19px; display: flex; height: 62px; width: 62px; margin: 0; align-items: center; justify-content: center; border: 2px solid #22d3ee; border-radius: 50%; background: var(--background); color: #22d3ee; box-shadow: 0 0 0 10px color-mix(in srgb, #22d3ee 10%, transparent), 0 0 28px rgba(34, 211, 238, 0.36); }
        :global(.about-road-node)::after { content: ""; position: absolute; bottom: 100%; left: 50%; height: 16px; width: 1px; background: linear-gradient(to top, rgba(34, 211, 238, 0.7), transparent); }
        :global(.about-road-node)::after { content: ""; position: absolute; bottom: 100%; left: 50%; height: 16px; width: 2px; background: linear-gradient(to top, rgba(34, 211, 238, 0.7), transparent); }
        :global(.about-road-node svg) { height: 17px; width: 17px; }
        :global(.about-road-node span) { position: absolute; right: -2px; top: -8px; font-family: var(--font-mono); font-size: 8px; color: #1e40af; }
        :global(.about-road-card) { position: absolute; right: 0; bottom: 82px; width: 100%; min-height: 148px; border: 1px solid color-mix(in srgb, var(--foreground) 14%, transparent); border-bottom: 2px solid rgba(34, 211, 238, 0.45); background: color-mix(in srgb, var(--background) 76%, transparent); padding: 18px; transition: border-color 250ms ease, transform 250ms ease, background-color 250ms ease; }
        :global(.about-road-stop:hover .about-road-card) { transform: translateY(-5px); border-color: rgba(34, 211, 238, 0.55); background: color-mix(in srgb, var(--background) 88%, #22d3ee 12%); }
        :global(.about-road-card-kicker) { font-family: var(--font-mono); font-size: 9px; letter-spacing: .16em; color: #1e40af; }
        :global(.about-road-card h3) { margin-top: 18px; font-family: var(--font-mono); font-size: 12px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; }
        :global(.about-road-card p) { margin-top: 10px; font-size: 13px; line-height: 1.6; color: var(--muted-foreground); }
        :global(.about-road-destination) { position: absolute; right: -1%; bottom: 15px; display: flex; height: 56px; width: 110px; flex-direction: column; justify-content: center; border-left: 2px solid #4ade80; padding-left: 14px; background: linear-gradient(90deg, rgba(74, 222, 128, 0.1), transparent); }
        :global(.about-road-destination span), :global(.about-road-destination strong) { font-family: var(--font-mono); }
        :global(.about-road-destination span) { font-size: 8px; letter-spacing: .16em; color: var(--muted-foreground); }
        :global(.about-road-destination strong) { margin-top: 6px; font-size: 12px; letter-spacing: .12em; color: #4ade80; }
        :global(html:not(.dark) .about-road-card) { background: rgba(255, 255, 255, 0.56); box-shadow: 0 14px 30px rgba(30, 64, 175, 0.06); }
        :global(html:not(.dark) .about-road-node) { background: #f8fbff; }
        @keyframes journey-heading-enter { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes journey-stop-enter { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes journey-road-progress { from { width: 0; } to { width: 72%; } }
        :global(html:not(.dark) .travel-map-field) { border-color: rgba(30, 64, 175, 0.22); background: rgba(255, 255, 255, 0.42); box-shadow: inset 0 0 70px rgba(30, 64, 175, 0.06), 0 18px 45px rgba(30, 64, 175, 0.08); }
        :global(html:not(.dark) .travel-map-field)::before { background: linear-gradient(90deg, rgba(30, 64, 175, .1), transparent 18%, transparent 82%, rgba(30, 64, 175, .1)), linear-gradient(180deg, rgba(96, 165, 250, .13), transparent 30%, rgba(30, 64, 175, .08)); box-shadow: inset 0 0 90px rgba(30, 64, 175, .12), inset 0 -35px 55px rgba(30, 64, 175, .1); }
        :global(html:not(.dark) .travel-map-field)::after { background: repeating-linear-gradient(90deg, transparent 0, transparent 11.5%, rgba(30, 64, 175, .13) 11.6%, rgba(30, 64, 175, .13) 11.8%, transparent 11.9%, transparent 23.5%), repeating-linear-gradient(0deg, transparent 0, transparent 17%, rgba(30, 64, 175, .1) 17.2%, transparent 17.5%); opacity: .78; }
        :global(html:not(.dark) .travel-map-grid) { background-image: linear-gradient(rgba(30, 64, 175, .08) 1px, transparent 1px), linear-gradient(90deg, rgba(30, 64, 175, .08) 1px, transparent 1px); opacity: .7; }
        :global(html:not(.dark) .travel-map-core) { background: rgba(239, 246, 255, .88); color: #1e40af; box-shadow: 0 0 0 12px rgba(30, 64, 175, .05), 0 0 32px rgba(30, 64, 175, .22); }
        :global(html:not(.dark) .travel-map-node) { border-color: rgba(30, 64, 175, .35); background: rgba(239, 246, 255, .82); color: #1e40af; box-shadow: 0 8px 18px rgba(30, 64, 175, .12); }
        :global(html:not(.dark) .travel-map-node-two) { color: #6d4cc2; }
        :global(html:not(.dark) .travel-map-node-three) { color: #198754; }
        :global(html:not(.dark) .travel-map-orbit) { border-color: rgba(30, 64, 175, .22); }
        :global(html:not(.dark) .travel-map-orbit-two) { border-color: rgba(109, 76, 194, .2); }
        :global(html:not(.dark) .travel-map-route) { opacity: .7; }
        :global(html:not(.dark) .about-page-bg) { background-color: #ffffff; background-image: radial-gradient(circle at 78% 8%, rgba(96, 165, 250, 0.22), transparent 28%), radial-gradient(circle at 10% 42%, rgba(34, 211, 238, 0.12), transparent 26%), linear-gradient(rgba(30, 64, 175, 0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(30, 64, 175, 0.035) 1px, transparent 1px); }
        :global(html:not(.dark) .about-top-glow) { background: radial-gradient(ellipse 56% 45% at 76% 8%, rgba(37, 99, 235, 0.18), transparent 68%), radial-gradient(ellipse 44% 35% at 22% 20%, rgba(34, 211, 238, 0.14), transparent 72%); opacity: .9; }
        :global(html:not(.dark) .about-idea-section), :global(html:not(.dark) .about-journey-section), :global(html:not(.dark) .about-band) { background-color: #ffffff; }
        :global(html:not(.dark) .about-idea-section) { background-image: radial-gradient(circle at 72% 48%, rgba(37, 99, 235, 0.11), transparent 30%), linear-gradient(105deg, transparent 0 52%, rgba(34, 211, 238, 0.045) 52.1%, transparent 52.3%); }
        :global(html:not(.dark) .about-journey-section) { background-image: radial-gradient(circle at 42% 70%, rgba(34, 211, 238, 0.09), transparent 26%), linear-gradient(180deg, transparent 0 62%, rgba(30, 64, 175, 0.035) 62.1%, transparent 62.3%); }
        :global(html:not(.dark) .about-band::after) { opacity: .5; }
        :global(.about-idea-section) { position: relative; overflow: hidden; background: radial-gradient(circle at 72% 48%, rgba(30, 64, 175, 0.15), transparent 30%), linear-gradient(105deg, transparent 0 52%, rgba(34, 211, 238, 0.035) 52.1%, transparent 52.3%); }
        :global(.about-idea-copy) { animation: about-idea-copy-enter 1000ms cubic-bezier(.16, 1, .3, 1) both; }
        :global(.about-idea-meta) { animation: about-idea-copy-enter 800ms cubic-bezier(.16, 1, .3, 1) both; }
        :global(.about-idea-title) { max-width: 18ch; text-wrap: balance; font-weight: 400; }
        :global(.about-idea-rule) { height: 9px; }
        :global(.about-idea-rule span) { display: block; height: 1px; background: #1e40af; animation: about-rule-grow 900ms cubic-bezier(.16, 1, .3, 1) both; }
        :global(.about-idea-rule span:nth-child(1)) { width: 72px; }
        :global(.about-idea-rule span:nth-child(2)) { width: 22px; animation-delay: 120ms; opacity: .55; }
        :global(.about-idea-rule span:nth-child(3)) { width: 8px; animation-delay: 240ms; opacity: .35; }
        :global(.about-idea-text) { max-width: 52rem; animation: about-idea-copy-enter 1000ms cubic-bezier(.16, 1, .3, 1) 160ms both; }
        :global(.about-idea-text p) { max-width: 68ch; text-align: justify; text-justify: inter-word; }
        :global(.about-idea-text p + p) { border-left: 2px solid rgba(30, 64, 175, 0.34); padding-left: 22px; }
        :global(.about-idea-signals) { animation: about-idea-copy-enter 1000ms cubic-bezier(.16, 1, .3, 1) 260ms both; }
        :global(.about-idea-signals div) { border-left: 1px solid color-mix(in srgb, var(--foreground) 12%, transparent); }
        :global(.about-idea-signals div:first-child) { border-left: 0; }
        :global(.about-idea-signals span), :global(.about-idea-signals strong) { display: block; white-space: nowrap; }
        :global(.about-idea-signals span) { font-family: var(--font-mono); font-size: 9px; letter-spacing: .12em; text-transform: uppercase; color: var(--muted-foreground); }
        :global(.about-idea-signals strong) { margin-top: 8px; color: #1e40af; font-family: var(--font-display); font-size: 1.65rem; line-height: 1; }
        :global(.about-idea-copy > .about-pull-quote) { position: relative; width: 100%; max-width: 52rem; margin-top: 0.75rem; border-top: 1px solid rgba(30, 64, 175, 0.45); border-bottom: 0; padding: 14px 0 28px; font-size: clamp(1.8rem, 3.2vw, 2.8rem); line-height: 1.08; text-align: justify; text-align-last: left; text-justify: inter-word; }
        :global(.about-idea-copy > .about-pull-quote)::after { content: ""; position: absolute; right: 0; bottom: 0; left: 0; height: 2px; background: linear-gradient(90deg, #38bdf8, #2563eb, #a78bfa, #c084fc, #60a5fa, #38bdf8); background-size: 300% 100%; animation: about-divider-shift 6s ease-in-out infinite; }
        @keyframes about-divider-shift { 0%, 100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
        @keyframes about-idea-copy-enter { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes about-rule-grow { from { width: 0; opacity: 0; } to { opacity: 1; } }
        @keyframes travel-map-enter { from { opacity: 0; transform: translateX(30px) scale(.96); } to { opacity: 1; transform: translateX(0) scale(1); } }
        @keyframes travel-map-orbit { from { transform: translate(-50%, -50%) rotate(-24deg); } to { transform: translate(-50%, -50%) rotate(336deg); } }
        @keyframes travel-map-route { from { opacity: .2; transform: rotate(26deg) scaleX(.7); } to { opacity: 1; transform: rotate(26deg) scaleX(1); } }
        @keyframes travel-map-core { 0%, 100% { transform: translate(-50%, -50%) scale(.96); } 50% { transform: translate(-50%, -50%) scale(1.04); } }
        @keyframes travel-map-node { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
        @keyframes travel-map-scan { 0%, 100% { top: -15%; opacity: 0; } 15%, 75% { opacity: .8; } 85% { top: 110%; opacity: 0; } }
        @keyframes travel-map-blink { 0%, 100% { opacity: .35; } 50% { opacity: 1; } }
        @keyframes travel-map-connection-pulse { from { left: 8%; opacity: .25; } 50% { opacity: 1; } to { left: 82%; opacity: .25; } }

        .about-band {
          isolation: isolate;
          overflow: hidden;
          background-color: color-mix(in srgb, var(--background) 94%, #1e40af 6%);
        }

        .about-band::after {
          content: "";
          position: absolute;
          inset: 0;
          z-index: -1;
          pointer-events: none;
          background-image: linear-gradient(115deg, transparent 0 42%, rgba(30, 64, 175, 0.05) 42.1%, transparent 42.3%), linear-gradient(0deg, transparent 0 74%, rgba(34, 211, 238, 0.04) 74.1%, transparent 74.3%);
          opacity: 0.9;
        }

        .about-band-inner {
          min-height: calc(100svh - 232px);
          position: relative;
        }

        .about-band-topline {
          border-bottom: 1px solid color-mix(in srgb, var(--foreground) 12%, transparent);
          padding-bottom: 16px;
        }

        .about-band-track {
          display: flex;
          height: 1px;
          width: min(42vw, 420px);
          overflow: hidden;
          background: color-mix(in srgb, var(--foreground) 12%, transparent);
        }

        .about-band-track span {
          width: 26%;
          background: #22d3ee;
          animation: about-track-pulse 3.5s ease-in-out infinite;
        }

        .about-band-icon { flex: 0 0 auto; }
        .about-band-content {
          grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
          align-items: start;
          gap: 48px 72px;
        }

        .about-band-heading {
          min-height: 260px;
          padding-top: 8px;
          padding-bottom: 32px;
          border-bottom: 1px solid color-mix(in srgb, var(--foreground) 18%, transparent);
        }

        .about-band-heading h2 { max-width: 10ch; }
        .about-band-copy { max-width: 62ch; padding-top: 10px; }
        .about-band-copy > p:first-child { font-size: 1.08em; }
        .about-band-visual { margin-top: 10px; }
        .about-section-instrument { min-height: 300px; }

        .about-band-idea { background-image: radial-gradient(circle at 16% 72%, rgba(30, 64, 175, 0.16), transparent 25%); }
        .about-band-idea .about-band-heading { border-left: 3px solid #1e40af; padding-left: 24px; }
        .about-band-cycle { background-image: linear-gradient(115deg, rgba(34, 211, 238, 0.06), transparent 38%); }
        .about-band-cycle .about-band-copy { border-top: 1px solid rgba(34, 211, 238, 0.35); padding-top: 24px; }
        .about-band-system { background-image: radial-gradient(circle at 82% 35%, rgba(34, 211, 238, 0.12), transparent 30%); }
        .about-band-system .about-band-copy { border: 1px solid rgba(34, 211, 238, 0.25); padding: 24px; background: color-mix(in srgb, var(--background) 72%, transparent); }
        .about-band-human { background-image: radial-gradient(circle at 72% 28%, rgba(74, 222, 128, 0.08), transparent 26%); }
        .about-band-human .about-band-heading { transform: none; }
        .about-band-human .about-band-copy { border-left: 1px solid rgba(74, 222, 128, 0.45); padding-left: 24px; }
        .about-band-network { background-image: radial-gradient(circle at 50% 78%, rgba(167, 139, 250, 0.1), transparent 30%); }
        .about-band-network .about-band-heading { border-bottom: 1px dashed rgba(167, 139, 250, 0.5); }

        @keyframes about-track-pulse {
          0%, 100% { transform: translateX(-110%); opacity: 0.35; }
          50% { transform: translateX(420%); opacity: 1; }
        }
          .about-section-instrument { position: relative; display: flex; min-height: 270px; align-items: center; justify-content: center; overflow: hidden; border: 1px solid rgba(30, 64, 175, 0.2); background: linear-gradient(180deg, rgba(30, 64, 175, 0.04), rgba(255, 255, 255, 0.02)); box-shadow: inset 0 1px 0 rgba(255,255,255,0.15); }
          :global(html.dark) .about-section-instrument { border-color: rgba(96, 165, 250, .2); background: linear-gradient(180deg, rgba(8, 18, 36, .92), rgba(3, 9, 20, .82)); box-shadow: inset 0 1px 0 rgba(148, 197, 255, .08), 0 18px 48px rgba(2, 8, 23, .24); }
          .about-section-instrument::before { pointer-events: none; }
          .about-instrument-caption { position: absolute; top: 14px; left: 16px; z-index: 2; font-family: var(--font-mono); font-size: 9px; letter-spacing: .16em; text-transform: uppercase; color: color-mix(in srgb, var(--foreground) 52%, transparent); }

          .about-instrument-idea {
            justify-content: center; border-radius: 50%; aspect-ratio: 1; min-height: 0; width: min(100%, 270px); margin-right: auto; margin-left: auto;
            border-color: rgba(30, 64, 175, 0.35); background: radial-gradient(circle at center, rgba(30, 64, 175, 0.18), rgba(30, 64, 175, 0.04) 42%, transparent 68%);
          }
          .about-instrument-idea::before, .about-instrument-idea::after { content: ""; position: absolute; border: 1px solid rgba(30, 64, 175, 0.32); border-radius: 999px; animation: about-instrument-orbit 7s linear infinite; }
          .about-instrument-idea::before { width: 68px; height: 68px; }
          .about-instrument-idea::after { width: 108px; height: 108px; animation-direction: reverse; animation-duration: 11s; }
          .about-instrument-core { position: relative; z-index: 1; height: 16px; width: 16px; border-radius: 999px; background: linear-gradient(135deg, #1e40af, #60a5fa); box-shadow: 0 0 0 10px rgba(30, 64, 175, 0.08), 0 0 28px rgba(59, 130, 246, 0.9); }

          .about-instrument-cycle {
            justify-content: space-evenly; gap: 8px; padding: 0 16px; border: 0; border-top: 1px solid rgba(30, 64, 175, 0.25); border-bottom: 1px solid rgba(30, 64, 175, 0.25);
            background: linear-gradient(90deg, rgba(30,64,175,0.04), rgba(30,64,175,0.01) 30%, rgba(30,64,175,0.04));
          }
          .about-instrument-cycle::before { content: ""; position: absolute; right: 12%; left: 12%; height: 1px; background: linear-gradient(90deg, transparent, rgba(30, 64, 175, 0.35), transparent); }
          .about-instrument-node { position: relative; z-index: 1; height: 12px; width: 12px; border: 2px solid #1e40af; border-radius: 50%; background: var(--background); box-shadow: 0 0 0 4px rgba(30, 64, 175, 0.08); animation: about-instrument-node 2.4s ease-in-out infinite; }
          .about-instrument-node:nth-child(2) { animation-delay: 300ms; }
          .about-instrument-node:nth-child(3) { animation-delay: 600ms; }
          .about-instrument-node:nth-child(4) { animation-delay: 900ms; }

          .about-instrument-system { align-items: end; gap: 10px; padding: 36px 18px 22px; border-color: rgba(34, 211, 238, 0.32); background: linear-gradient(180deg, rgba(34, 211, 238, 0.08), transparent 65%), repeating-linear-gradient(0deg, transparent 0, transparent 31px, rgba(30, 64, 175, 0.08) 32px); }
          .about-instrument-system::before { content: "LIVE DATA / 03"; position: absolute; top: 14px; left: 16px; font-family: var(--font-mono); font-size: 9px; letter-spacing: .16em; color: color-mix(in srgb, var(--foreground) 52%, transparent); }
          .about-instrument-system::after { content: ""; position: absolute; right: 18px; bottom: 24px; left: 18px; border-bottom: 1px dashed rgba(30, 64, 175, 0.25); }
          .about-instrument-bar { width: 12%; border-radius: 999px 999px 0 0; background: linear-gradient(to top, #1e40af, #22d3ee); animation: about-instrument-bar 2.6s ease-in-out infinite alternate; }
          .about-instrument-bar:nth-child(1) { height: 34%; }
          .about-instrument-bar:nth-child(2) { height: 62%; animation-delay: 180ms; }
          .about-instrument-bar:nth-child(3) { height: 45%; animation-delay: 360ms; }
          .about-instrument-bar:nth-child(4) { height: 82%; animation-delay: 540ms; }
          .about-instrument-bar:nth-child(5) { height: 56%; animation-delay: 720ms; }

          .about-instrument-human { justify-content: center; border: 0; border-left: 1px solid rgba(30, 64, 175, 0.22); border-right: 1px solid rgba(30, 64, 175, 0.22); background: linear-gradient(90deg, rgba(30, 64, 175, 0.08), transparent 50%, rgba(30, 64, 175, 0.08)); }
          .about-instrument-human::before, .about-instrument-human::after { content: ""; position: absolute; border: 1px solid rgba(30, 64, 175, 0.4); border-radius: 999px; animation: about-instrument-pulse 3.2s ease-out infinite; }
          .about-instrument-human::before { width: 48px; height: 48px; }
          .about-instrument-human::after { width: 84px; height: 84px; animation-delay: 1.1s; }
          .about-instrument-person { position: relative; z-index: 1; height: 22px; width: 22px; border: 2px solid #1e40af; border-radius: 50% 50% 45% 45%; background: rgba(255,255,255,0.6); box-shadow: 0 0 0 10px rgba(30,64,175,0.06), 0 0 24px rgba(30,64,175,0.2); }
          :global(.about-instrument-magnifier) { position: absolute; inset: 0; overflow: hidden; background: radial-gradient(circle at 50% 50%, rgba(34, 211, 238, 0.08), transparent 42%), repeating-linear-gradient(0deg, transparent 0 25px, rgba(30, 64, 175, 0.08) 26px, transparent 27px); }
          :global(.about-magnifier-data) { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; gap: 14px; overflow: hidden; color: rgba(30, 64, 175, 0.46); font-family: var(--font-mono); font-size: 10px; letter-spacing: .14em; line-height: 1; white-space: nowrap; filter: blur(2.5px); opacity: .72; transform: rotate(-2deg) scale(1.08); }
          :global(.about-magnifier-data span) { display: block; animation: about-magnifier-drift 12s linear infinite; }
          :global(.about-magnifier-data span:nth-child(2)) { animation-duration: 15s; animation-delay: -4s; }
          :global(.about-magnifier-data span:nth-child(3)) { animation-duration: 18s; animation-delay: -8s; }
          :global(.about-magnifier-lens) { position: absolute; top: 50%; left: 50%; z-index: 2; display: flex; height: 170px; width: 170px; transform: translate(-50%, -50%); align-items: center; justify-content: center; overflow: hidden; border: 2px solid rgba(34, 211, 238, .82); border-radius: 50%; background: rgba(248, 252, 255, .88); box-shadow: 0 0 0 8px rgba(255,255,255,.48), 0 0 0 10px rgba(30,64,175,.28), 0 0 32px rgba(34,211,238,.32), inset 0 0 28px rgba(34,211,238,.12); }
          :global(.about-magnifier-lens::after) { content: ""; position: absolute; inset: 10px; border: 1px solid rgba(30, 64, 175, .18); border-radius: 50%; pointer-events: none; }
          :global(.about-magnifier-readable) { position: relative; z-index: 1; width: 150%; color: #1e40af; font-family: var(--font-mono); font-size: 10px; font-weight: 600; letter-spacing: .1em; line-height: 1.9; text-align: center; text-shadow: 0 0 8px rgba(34,211,238,.28); transform: rotate(-2deg); }
          :global(.about-magnifier-handle) { position: absolute; top: calc(50% + 106px); left: calc(50% + 104px); z-index: 1; height: 74px; width: 12px; border-radius: 999px; background: linear-gradient(180deg, #1e40af, #22d3ee); box-shadow: 0 0 18px rgba(34,211,238,.35); transform: rotate(-42deg); transform-origin: top center; }
          @keyframes about-magnifier-drift { from { transform: translateX(-8%); } to { transform: translateX(8%); } }

          .about-instrument-network { justify-content: space-around; padding: 0 18px; border-radius: 999px; background: radial-gradient(circle at 50% 50%, rgba(30, 64, 175, 0.16), transparent 62%); }
          :global(html.dark) .about-instrument-network { background: radial-gradient(circle at 28% 50%, rgba(34, 211, 238, .12), transparent 34%), radial-gradient(circle at 72% 50%, rgba(30, 64, 175, .18), transparent 62%); }
          .about-instrument-network::before { content: "CONNECTED ECOSYSTEM"; position: absolute; top: 14px; left: 16px; z-index: 2; font-family: var(--font-mono); font-size: 9px; letter-spacing: .16em; color: color-mix(in srgb, var(--foreground) 52%, transparent); }
          .about-instrument-network::after { display: none; }
          .about-instrument-network .about-instrument-node { border-radius: 50%; animation: about-instrument-node 2.8s ease-in-out infinite; }
          .about-network-chip { animation: about-network-chip-pulse 2.8s ease-in-out infinite; border-radius: 6px; }
          .about-network-chip::before, .about-network-chip::after { content: ""; position: absolute; top: 18px; bottom: 18px; width: 8px; background: repeating-linear-gradient(to bottom, #22d3ee 0 2px, transparent 2px 10px); opacity: .9; }
          .about-network-chip::before { left: -9px; }
          .about-network-chip::after { right: -9px; }
          .about-network-trace { position: absolute; z-index: 1; left: 18%; width: 70%; box-sizing: border-box; box-shadow: 0 0 8px rgba(34, 211, 238, .7); }
          .about-network-trace::after { content: ""; position: absolute; right: -4px; top: -4px; height: 6px; width: 6px; border: 1px solid #67e8f9; border-radius: 50%; background: #071426; box-shadow: 0 0 10px #22d3ee; }
          .about-network-trace-one { top: 15%; height: 35%; border-top: 1px solid #22d3ee; border-right: 1px solid #22d3ee; }
          .about-network-trace-two { top: 34%; height: 16%; border-top: 1px solid #22d3ee; border-right: 1px solid #22d3ee; }
          .about-network-trace-three { top: 50%; height: 16%; border-bottom: 1px solid #a78bfa; border-right: 1px solid #a78bfa; box-shadow: 0 0 8px rgba(167, 139, 250, .7); }
          .about-network-trace-four { top: 50%; height: 35%; border-bottom: 1px solid #22d3ee; border-right: 1px solid #22d3ee; }
          .about-network-trace-one::after, .about-network-trace-two::after { top: auto; bottom: -4px; }
          .about-network-trace-three::after, .about-network-trace-four::after { top: -4px; }
          .about-network-node { position: absolute; z-index: 2; display: flex; height: 34px; width: 92px; min-width: 92px; align-items: center; justify-content: center; border: 1px solid rgba(96, 165, 250, .65); background: rgba(8, 18, 36, .9); color: #60a5fa; font-family: var(--font-mono); font-size: 8px; letter-spacing: .12em; line-height: 1; white-space: nowrap; box-shadow: 0 0 14px rgba(37, 99, 235, .25); }
          .about-network-node-one { top: 15%; right: 1%; }
          .about-network-node-two { top: 34%; right: 1%; }
          .about-network-node-three { top: 53%; right: 1%; color: #c084fc; }
          .about-network-node-four { top: 72%; right: 1%; color: #67e8f9; }
          :global(html:not(.dark) .about-network-chip) { border-color: #2563eb; background: rgba(255, 255, 255, .98); color: #1e40af; box-shadow: 0 0 0 7px rgba(37, 99, 235, .06), 0 0 28px rgba(37, 99, 235, .2), inset 0 0 25px rgba(34, 211, 238, .1); }
          :global(html:not(.dark) .about-network-chip span) { color: #1e40af; }
          :global(html:not(.dark) .about-network-chip::before), :global(html:not(.dark) .about-network-chip::after) { background: repeating-linear-gradient(to bottom, #2563eb 0 2px, transparent 2px 10px); }
          :global(html:not(.dark) .about-network-trace) { border-color: #2563eb; box-shadow: 0 0 6px rgba(37, 99, 235, .3); }
          :global(html:not(.dark) .about-network-trace-three) { border-color: #7c3aed; }
          :global(html:not(.dark) .about-network-trace::after) { border-color: #2563eb; background: #fff; box-shadow: 0 0 8px rgba(37, 99, 235, .35); }
          :global(html:not(.dark) .about-network-node) { border-color: rgba(30, 64, 175, .35); background: rgba(255, 255, 255, .92); color: #1e40af; box-shadow: 0 6px 14px rgba(30, 64, 175, .12); }
          :global(html:not(.dark) .about-network-node-three) { color: #6d28d9; }
          :global(html:not(.dark) .about-network-node-four) { color: #087f5b; }
          :global(.about-instrument-network) { position: relative; display: flex; min-height: 270px; align-items: center; justify-content: center; overflow: hidden; margin-bottom: 28px; padding: 0 18px 48px !important; border: 1px solid rgba(96, 165, 250, .22) !important; border-radius: 14px; background: linear-gradient(135deg, rgba(8, 18, 36, .88), rgba(3, 9, 20, .96)) !important; box-shadow: 0 0 24px rgba(34, 211, 238, .05) !important; }
          :global(.about-network-circuit) { position: relative; width: 100%; max-width: none; height: 220px; transform: translateY(24px); border: 0 !important; background-image: linear-gradient(rgba(96, 165, 250, .06) 1px, transparent 1px), linear-gradient(90deg, rgba(96, 165, 250, .06) 1px, transparent 1px); background-size: 28px 28px; box-shadow: inset 0 0 34px rgba(34, 211, 238, .08); mask-image: linear-gradient(to bottom, transparent, #000 12%, #000 88%, transparent); -webkit-mask-image: linear-gradient(to bottom, transparent, #000 12%, #000 88%, transparent); }
          :global(.about-network-chip) { position: absolute; left: 3%; top: calc(50% + 48px); z-index: 10; display: flex; height: 112px; width: 128px; transform: translateY(-50%); flex-direction: column; align-items: center; justify-content: center; gap: 4px; border: 1px solid #22d3ee; border-radius: 6px; background: rgba(7, 20, 38, .96); color: #67e8f9; box-shadow: 0 0 0 7px rgba(34, 211, 238, .08), 0 0 28px rgba(34, 211, 238, .45), inset 0 0 25px rgba(34, 211, 238, .18); }
          :global(.about-network-wires) { position: absolute; inset: 0; z-index: 1; width: 100%; height: 100%; overflow: visible; }
          :global(.about-network-wire) { fill: none; stroke: #22d3ee; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 0 4px rgba(34, 211, 238, .8)); }
          :global(.about-network-wire-purple) { stroke: #a78bfa; filter: drop-shadow(0 0 4px rgba(167, 139, 250, .8)); }
          :global(.about-network-flow-dot) { fill: #e0fbff; stroke: #67e8f9; stroke-width: 1.5; filter: drop-shadow(0 0 4px rgba(103, 232, 249, .8)); }
          :global(.about-network-wire-dot) { fill: #071426; stroke: #67e8f9; stroke-width: 2; filter: drop-shadow(0 0 5px rgba(34, 211, 238, .9)); }
          :global(.about-network-trace) { position: absolute; left: 15%; z-index: 1; width: 81%; box-sizing: border-box; }
          :global(.about-network-trace-one), :global(.about-network-trace-two) { border-top: 2px solid #22d3ee; border-right: 2px solid #22d3ee; box-shadow: 0 0 8px rgba(34, 211, 238, .8); }
          :global(.about-network-trace-three), :global(.about-network-trace-four) { border-bottom: 2px solid #22d3ee; border-right: 2px solid #22d3ee; box-shadow: 0 0 8px rgba(34, 211, 238, .8); }
          :global(.about-network-trace-one) { top: 19%; left: 15%; width: 81%; height: 43%; }
          :global(.about-network-trace-two) { top: 38%; left: 18%; width: 78%; height: 24%; }
          :global(.about-network-trace-three) { top: 26%; left: 17%; width: 79%; height: 36%; border-top: 2px solid #a78bfa; border-bottom: 0; border-color: #a78bfa; box-shadow: 0 0 8px rgba(167, 139, 250, .8); }
          :global(.about-network-trace-four) { top: 62%; left: 15%; width: 81%; height: 15%; }
          :global(.about-network-trace::after) { content: ""; position: absolute; right: -5px; top: -5px; height: 7px; width: 7px; border: 1px solid #67e8f9; border-radius: 50%; background: #071426; box-shadow: 0 0 10px #22d3ee; }
          :global(.about-network-trace-three::after) { top: -5px; bottom: auto; }
          :global(.about-network-trace-four::after) { top: auto; bottom: -5px; }
          :global(.about-network-node) { position: absolute; right: 1%; z-index: 2; display: flex; height: 30px; width: 112px; min-width: 112px; align-items: center; justify-content: center; border: 1px solid rgba(96, 165, 250, .75); border-radius: 999px; background: rgba(8, 18, 36, .94); color: #60a5fa; font-family: var(--font-mono); font-size: 9px; letter-spacing: .12em; line-height: 1; white-space: nowrap; box-shadow: 0 0 14px rgba(37, 99, 235, .35); }
          :global(.about-network-node)::before { content: ""; position: absolute; left: -5px; height: 6px; width: 6px; border: 1px solid currentColor; border-radius: 50%; background: #071426; box-shadow: 0 0 6px currentColor; }
          :global(.about-network-node) { animation: about-network-node-receive 4.6s ease-out infinite; animation-delay: 4.18s; }
          :global(.about-network-node-two) { animation-delay: 4.36s; }
          :global(.about-network-node-three) { animation-delay: 4.54s; }
          :global(.about-network-node-four) { animation-delay: 4.72s; }
          @keyframes about-network-node-receive { 0%, 28%, 100% { box-shadow: 0 0 14px rgba(37, 99, 235, .35); } 8%, 18% { box-shadow: 0 0 0 2px currentColor, 0 0 24px currentColor, 0 0 42px currentColor; } }
          :global(.about-network-node-one) { top: 11%; }
          :global(.about-network-node-two) { top: 30%; }
          :global(.about-network-node-three) { top: 49%; color: #c084fc; }
          :global(.about-network-node-four) { top: 68%; color: #67e8f9; }
          :global(html:not(.dark) .about-instrument-network) { border: 1px solid rgba(30, 64, 175, .2) !important; background: linear-gradient(135deg, rgba(248, 252, 255, .96), rgba(232, 242, 255, .98)) !important; }
          :global(html:not(.dark) .about-network-circuit) { border: 0; background-image: linear-gradient(rgba(30, 64, 175, .055) 1px, transparent 1px), linear-gradient(90deg, rgba(30, 64, 175, .055) 1px, transparent 1px); box-shadow: inset 0 0 34px rgba(34, 211, 238, .08); }
          :global(html:not(.dark) .about-network-chip) { border-color: #2563eb; background: rgba(255, 255, 255, .98); color: #1e40af; }
          :global(html:not(.dark) .about-network-trace-one), :global(html:not(.dark) .about-network-trace-two), :global(html:not(.dark) .about-network-trace-four) { border-color: #2563eb; box-shadow: 0 0 7px rgba(37, 99, 235, .55); }
          :global(html:not(.dark) .about-network-trace-three) { border-color: #7c3aed; box-shadow: 0 0 7px rgba(124, 58, 237, .45); }
          :global(html:not(.dark) .about-network-node) { border-color: rgba(30, 64, 175, .45); background: rgba(255, 255, 255, .96); color: #1e40af; box-shadow: 0 6px 14px rgba(30, 64, 175, .16); }
          :global(html:not(.dark) .about-network-node)::before { background: #fff; }
          :global(html:not(.dark) .about-network-wire) { stroke: #2563eb; filter: drop-shadow(0 0 4px rgba(37, 99, 235, .45)); }
          :global(html:not(.dark) .about-network-wire-purple) { stroke: #7c3aed; }
          :global(html:not(.dark) .about-network-flow-dot) { fill: #2563eb; stroke: #93c5fd; filter: blur(.35px) drop-shadow(0 0 5px rgba(37, 99, 235, .65)); }
          :global(html:not(.dark) .about-network-wire-dot) { fill: #fff; stroke: #2563eb; }
          @keyframes about-brain-pulse { 0%, 100% { transform: translate(-50%, -50%) scale(.98); } 50% { transform: translate(-50%, -50%) scale(1.04); } }
          @keyframes about-network-chip-pulse { 0%, 100% { transform: translateY(-50%); } 50% { transform: translateY(-50%) scale(1.03); } }

          @keyframes about-instrument-orbit { from { transform: rotate(0deg) scale(.92); } to { transform: rotate(360deg) scale(1.04); } }
          @keyframes about-instrument-node { 0%, 100% { transform: scale(.8); opacity: .45; } 50% { transform: scale(1.45); opacity: 1; } }
          @keyframes about-instrument-bar { from { transform: scaleY(.72); transform-origin: bottom; opacity: .55; } to { transform: scaleY(1); opacity: 1; } }
          @keyframes about-instrument-pulse { 0% { opacity: .75; transform: scale(.5); } 80%, 100% { opacity: 0; transform: scale(1.25); } }
        .about-signal-line { position: relative; overflow: hidden; }
        .about-signal-line::after { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 18%; background: rgba(30, 64, 175, 0.14); animation: about-signal-sweep 4s ease-in-out infinite; }
        @keyframes about-page-enter { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes about-mark-enter { from { opacity: 0; transform: scale(.88); } to { opacity: 1; transform: scale(1); } }
        @keyframes about-logo-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
        @keyframes about-logo-orbit { from { transform: scale(.98); opacity: .45; } to { transform: scale(1.015); opacity: .9; } }
        @keyframes about-word-shift { 0%, 100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
        @keyframes about-cycle-enter { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes about-rail-grow { from { opacity: 0; transform: scaleY(0); } to { opacity: 1; transform: scaleY(1); } }
        @keyframes about-signal-sweep { 0%, 100% { transform: translateX(-120%); } 50% { transform: translateX(580%); } }
        @keyframes about-top-glow-shift { 0% { background-position: 72% 0%, 24% 24%; transform: scale(1); } 100% { background-position: 86% 12%, 14% 6%; transform: scale(1.04); } }
        @keyframes about-signal-current { 0%, 38% { opacity: 1; clip-path: inset(0 0 0 0); transform: translateX(-50%); } 45% { opacity: .72; clip-path: inset(35% 0 45% 0); transform: translateX(-48%); } 52% { opacity: 0; clip-path: inset(0 0 0 0); transform: translateX(-52%); } 90% { opacity: 0; transform: translateX(-52%); } 96%, 100% { opacity: 1; clip-path: inset(0 0 0 0); transform: translateX(-50%); } }
        @keyframes about-signal-next { 0%, 38% { opacity: 0; clip-path: inset(0 0 0 0); transform: translateX(-52%); } 45% { opacity: .28; clip-path: inset(45% 0 35% 0); transform: translateX(-54%); } 52% { opacity: 1; clip-path: inset(0 0 0 0); transform: translateX(-50%); } 90% { opacity: 1; transform: translateX(-50%); } 96%, 100% { opacity: 0; clip-path: inset(0 0 0 0); transform: translateX(-52%); } }
        @keyframes about-lens-current { 0%, 38% { opacity: 1; transform: scale(1); } 45% { opacity: .72; transform: scale(1.025) skewX(-2deg); } 52% { opacity: 0; transform: scale(1.04); } 90% { opacity: 0; transform: scale(1.025); } 96%, 100% { opacity: 1; transform: scale(1); } }
        @keyframes about-lens-next { 0%, 38% { opacity: 0; transform: scale(1.04); } 45% { opacity: .28; transform: scale(1.025) skewX(2deg); } 52% { opacity: 1; transform: scale(1); } 90% { opacity: 1; transform: scale(1); } 96%, 100% { opacity: 0; transform: scale(1.04); } }
        @media (max-width: 767px) {
          :global(.about-technology-shell) { min-height: 0; }
          :global(.about-technology-title) { max-width: 12ch; }
          :global(.about-layer-stage) { height: 320px; }
          :global(.about-flow-input) { left: 0; width: 50%; }
          :global(.about-flow-output) { right: 0; width: 50%; }
          :global(.about-flow-input span), :global(.about-flow-output span) { font-size: 8px; }
          :global(.about-flow-lane) { gap: 9px; }
          :global(.about-layer-gate) { left: 43%; transform: scale(.82); transform-origin: center; }
          :global(.about-data-stream span) { font-size: 8px; }
          :global(.about-data-hose) { left: 3%; width: 44%; gap: 7px 9px; padding: 14px 10px; }
          :global(.about-resolved-stream) { right: 2%; width: 38%; padding-left: 12px; }
          :global(.about-journey-road) { min-height: 0; margin-top: 48px; padding-left: 28px; }
          :global(.about-road-line) { top: 0; right: auto; bottom: 0; left: 7px; width: 8px; height: auto; border-top: 0; border-right: 1px solid rgba(30, 64, 175, 0.45); border-bottom: 0; border-left: 1px solid rgba(34, 211, 238, 0.5); background: repeating-linear-gradient(0deg, transparent 0 18px, rgba(96, 165, 250, 0.22) 19px 20px); }
          :global(.about-road-progress) { width: 100%; height: 72%; background: linear-gradient(to bottom, rgba(34, 211, 238, 0.32), rgba(30, 64, 175, 0.05)); }
          :global(.about-road-stop) { position: relative; left: auto; bottom: auto; height: 190px; width: 100%; margin-bottom: 28px; }
          :global(.about-road-stop-1), :global(.about-road-stop-2), :global(.about-road-stop-3), :global(.about-road-stop-4) { left: auto; }
          :global(.about-road-node) { top: 119px; right: auto; bottom: auto; left: -17px; margin: 0; transform: none; }
          :global(.about-road-node)::after { right: auto; bottom: auto; left: 100%; top: 50%; height: 1px; width: 16px; background: linear-gradient(to right, rgba(34, 211, 238, 0.7), transparent); }
          :global(.about-road-card) { position: relative; right: auto; bottom: auto; margin: 0 0 0 22px; min-height: 0; }
          :global(.about-road-destination) { position: relative; right: auto; bottom: auto; margin: 4px 0 0 22px; }
          :global(.about-idea-title) { max-width: 12ch; font-size: clamp(3.25rem, 15vw, 5rem); }
          :global(.about-idea-text p + p) { padding-left: 16px; }
          .about-idea-shell { min-height: 0; gap: 40px; }
          .about-idea-title { max-width: 12ch; font-size: clamp(3.25rem, 15vw, 5rem); }
          .about-idea-text p + p { padding-left: 16px; }
          .travel-map-field { aspect-ratio: 1 / .9; }
          .travel-map-node { transform: scale(.9); }
          .about-journey-nav { top: 58px; overflow-x: auto; padding-top: 18px; padding-bottom: 18px; }
          .about-journey-track { min-width: 720px; }
          .about-band-inner { min-height: 0; gap: 32px; }
          .about-band-content { grid-template-columns: 1fr; gap: 28px; }
          .about-band-heading { min-height: 0; }
          .about-band-heading h2 { max-width: 12ch; }
          .about-band-copy { padding-top: 0; }
          .about-band-visual { grid-column: auto; margin-top: 0; }
          .about-band-track { width: 34vw; }
          .about-section-instrument { min-height: 210px; }
          .about-instrument-idea { width: 210px; }
        }
        @media (min-width: 768px) {
          .about-band-idea .about-band-content {
            grid-template-columns: minmax(0, 1.15fr) minmax(280px, 0.85fr);
            align-items: center;
          }
          .about-band-idea .about-band-heading { min-height: 330px; display: flex; flex-direction: column; justify-content: center; }
          .about-band-idea .about-band-copy { padding: 28px 0 28px 32px; border-left: 1px solid rgba(30, 64, 175, 0.28); }
          .about-band-idea .about-band-visual { grid-column: 1 / -1; }

          .about-band-cycle .about-band-content {
            grid-template-columns: 1fr;
            gap: 28px;
          }
          .about-band-cycle .about-band-heading { display: grid; grid-template-columns: minmax(0, 0.72fr) minmax(0, 1.28fr); gap: 48px; align-items: end; min-height: 0; }
          .about-band-cycle .about-band-heading > div { margin-bottom: 0; }
          .about-band-cycle .about-band-heading h2 { max-width: 12ch; }
          .about-band-cycle .about-band-copy { max-width: none; }
          .about-band-cycle .about-band-copy > p:first-child { max-width: 54ch; border-left: 2px solid #22d3ee; padding-left: 20px; }
          .about-band-cycle .about-band-visual { margin-top: 12px; }

          .about-band-system .about-band-content { grid-template-columns: minmax(0, 0.7fr) minmax(0, 1.3fr); gap: 64px; }
          .about-band-system .about-band-heading { min-height: 320px; padding: 38px 0 0 28px; border-left: 1px solid #22d3ee; }
          .about-band-system .about-band-copy { align-self: center; }
          .about-band-system .about-band-visual { grid-column: 1 / -1; margin-top: 8px; }

          .about-band-human .about-band-content { grid-template-columns: 1fr; gap: 28px; }
          .about-band-human .about-band-heading { min-height: 0; display: flex; flex-direction: column; align-items: stretch; }
          .about-band-human .about-band-heading h2 { max-width: 10ch; font-size: clamp(3.25rem, 6vw, 6rem); line-height: 1.02; text-wrap: balance; }
          .about-band-human .about-band-copy { align-self: center; max-width: 58ch; margin-top: 12px; border: 0; border-top: 1px solid rgba(96, 165, 250, 0.45); padding: 26px 0 0; background: transparent; line-height: 1.75; }
          .about-band-human .about-band-visual { grid-column: 1 / -1; }

          .about-band-network .about-band-content { grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr); gap: 72px; }
          .about-band-network .about-band-heading { min-height: 0; display: flex; flex-direction: column; align-items: stretch; justify-content: flex-start; gap: 28px; }
          .about-band-network .about-band-copy { align-self: end; padding-bottom: 12px; }
          .about-band-network .about-band-visual { grid-column: 1 / -1; margin-top: 18px; }
        }
        @media (max-width: 767px) {
          .about-band-idea .about-band-copy { border-top: 1px solid rgba(30, 64, 175, 0.28); padding-top: 22px; }
          .about-band-human .about-band-copy { margin-top: 8px; border-top: 1px solid rgba(96, 165, 250, 0.45); padding: 22px 0 0; }
          .about-operator-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
          .about-operator-grid span { min-height: 40px; padding-inline: 8px; font-size: 8px; }
          .about-band-cycle .about-band-heading h2,
          .about-band-system .about-band-heading h2,
          .about-band-network .about-band-heading h2 { max-width: 11ch; }
        }
        @media (prefers-reduced-motion: reduce) { .about-page-hero, .about-page-hero-mark, .about-logo-panel, .about-logo-orbit, .about-cycle-item, .about-band-rail-line, .about-band-track span, .about-signal-line::after, .about-top-glow, .about-reactive-word, .about-idea-copy, .about-idea-meta, .about-idea-rule span, .about-idea-text, .about-idea-signals, .travel-intelligence-map, .travel-map-status i, .travel-map-orbit, .travel-map-route, .travel-map-core, .travel-map-node, .about-section-instrument *, .about-section-instrument::before, .about-section-instrument::after, :global(.travel-intelligence-map), :global(.travel-map-status i), :global(.travel-map-orbit), :global(.travel-map-route), :global(.travel-map-core), :global(.travel-map-node), :global(.travel-map-connection)::after, :global(.about-journey-heading), :global(.about-road-progress), :global(.about-road-stop), :global(.about-technology-copy), :global(.about-layer-machine), :global(.about-flow-lane), :global(.about-data-hose span), :global(.about-data-stream), :global(.about-flow-input span), :global(.about-flow-output span), :global(.about-layer-gate i), :global(.about-resolved-stream span) { animation: none; opacity: 1; } }
      `}</style>
    </main>
  );
}

function IdeaSection({ eyebrow, paragraphOne, paragraphTwo, statement, signals }: { eyebrow: string; paragraphOne: string; paragraphTwo: string; statement: string; signals: Array<{ key: string; label: string; value: string }> }) {
  return (
    <section id="about-section-01" className="about-idea-section snap-start scroll-mt-20 border-t border-foreground/10 pb-0 pt-0 lg:pb-1 lg:pt-0">
      <div className="about-idea-shell mx-auto grid min-h-[calc(100svh-232px)] w-full max-w-[1440px] items-center gap-12 px-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(420px,0.9fr)] lg:gap-20 lg:px-16">
        <div className="about-idea-copy">
          <div className="about-idea-meta mb-8 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            <span className="flex items-center gap-3"><span className="h-px w-10 bg-[#1E40AF]" />{eyebrow}</span>
            <span className="text-[#1E40AF]">01 / 05</span>
          </div>
          <div className="about-idea-rule mt-4 flex items-center gap-3"><span /><span /><span /></div>
          <PullQuote>{statement}</PullQuote>
          <div className="about-idea-text mt-8 max-w-2xl space-y-5 text-base leading-8 text-muted-foreground lg:text-lg">
            <p>{paragraphOne}</p>
            <p>{paragraphTwo}</p>
          </div>
          <div className="about-idea-signals mt-10 grid max-w-3xl grid-cols-3 border-y border-foreground/10">
            {signals.map((signal) => (
              <div key={signal.key} className="px-4 py-4 first:pl-0">
                <span>{signal.label}</span>
                <strong>{signal.value}</strong>
              </div>
            ))}
          </div>
        </div>
        <TravelIntelligenceMap />
      </div>
    </section>
  );
}

function TravelIntelligenceMap() {
  return (
    <div className="travel-intelligence-map w-full min-w-0" aria-label="Animated travel intelligence network">
      <div className="travel-map-header"><span>LIVE INTELLIGENCE</span><span className="travel-map-status"><i /> ACTIVE</span></div>
      <div className="travel-map-field relative block h-[420px] w-full min-w-0">
        <div className="travel-map-grid absolute inset-0" />
        <div className="travel-map-orbit travel-map-orbit-one absolute left-1/2 top-1/2" />
        <div className="travel-map-orbit travel-map-orbit-two absolute left-1/2 top-1/2" />
        <div className="travel-map-connection travel-map-connection-move absolute left-1/2 top-1/2" aria-hidden="true" />
        <div className="travel-map-connection travel-map-connection-stay absolute left-1/2 top-1/2" aria-hidden="true" />
        <div className="travel-map-route travel-map-route-one absolute left-1/2 top-1/2" />
        <div className="travel-map-route travel-map-route-two absolute left-1/2 top-1/2" />
        <div className="travel-map-core absolute left-1/2 top-1/2"><Globe2 /><span>DECIDE</span></div>
        <div className="travel-map-node travel-map-node-one absolute left-[13%] top-[24%]"><Plane /><span>MOVE</span></div>
        <div className="travel-map-node travel-map-node-two absolute right-[12%] top-[20%]"><MapPin /><span>STAY</span></div>
        <div className="travel-map-node travel-map-node-three absolute bottom-[20%] right-[17%]"><Activity /><span>READ</span></div>
        <div className="travel-map-scan absolute right-0 left-0 top-0" />
      </div>
      <div className="travel-map-footer"><span>TRAVEL SIGNALS</span><span>CONNECTED / 24:07:18</span></div>
    </div>
  );
}

function JourneyRoadSection({ eyebrow, title, description, uiText }: { eyebrow: string; title: string; description: string; uiText: (key: string, fallback: string) => string }) {
  return (
    <section id="about-section-02" className="about-journey-section min-h-[calc(100svh-72px)] snap-start scroll-mt-20 border-t border-foreground/10 py-20 lg:py-28">
      <div className="about-journey-shell mx-auto flex min-h-[calc(100svh-232px)] w-full max-w-[1240px] flex-col justify-center px-6 lg:px-12">
        <div className="about-journey-heading">
          <div className="mb-6 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            <span className="flex items-center gap-3"><span className="h-px w-10 bg-cyan-500" />{eyebrow}</span>
            <span className="text-[#1E40AF]">02 / 05</span>
          </div>
          <h2 className="about-journey-title max-w-6xl font-display text-5xl leading-[0.94] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
            {title.includes(". ") ? title.split(". ").map((line, index) => (
              <span key={line} className={`about-journey-title-line block ${index === 1 ? "about-journey-business-line" : ""}`}>
                {line.replace(/\.$/, "").split(" ").map((word, wordIndex, words) => (
                  <span key={`${line}-${word}`} className={/^journey$/i.test(word) ? "about-reactive-word" : /^business$/i.test(word) ? "about-reactive-business" : ""}>
                    {word}{wordIndex < words.length - 1 ? " " : ""}
                  </span>
                ))}
              </span>
            )) : title}
          </h2>
          <p className="mt-7 max-w-2xl text-base leading-8 text-muted-foreground lg:text-lg">{description}</p>
        </div>
        <div className="about-journey-road" aria-label="Journey from travel signals to decisions">
          <div className="about-road-line"><span className="about-road-progress" /></div>
          {cycleItems.map(({ key, icon: Icon }, index) => (
            <article key={key} className={`about-road-stop about-road-stop-${index + 1}`}>
              <div className="about-road-node"><Icon strokeWidth={1.5} /><span>0{index + 1}</span></div>
              <div className="about-road-card">
                <span className="about-road-card-kicker">SIGNAL / 0{index + 1}</span>
                <h3>{uiText(`aboutPage.approach.cycle.${key}.title`, ["Collect", "Connect", "Understand", "Optimize"][index])}</h3>
                <p>{uiText(`aboutPage.approach.cycle.${key}.description`, [
                  "Capture the raw travel activity across bookings, stays, suppliers, and service moments.",
                  "Unify customer, partner, and service context in one shared operating picture.",
                  "Reveal the patterns, friction, and opportunities hidden inside the flow.",
                  "Turn understanding into smarter workflows, ownership, and operational decisions.",
                ][index])}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function TechnologyLayerSection({ eyebrow, title, paragraphOne, paragraphTwo, signalLabel }: { eyebrow: string; title: string; paragraphOne: string; paragraphTwo: string; signalLabel: string }) {
  const rawSignals = ["DXB::LHR", "PAX_042", "7F:2A", "ROOM//18", "COST=94", "RTE?SB", "N8-44", "TR_204", "LAG>CDG", "Q2:19", "SUPPLR", "0xB7", "BOOK??", "GUEST#", "SYNC//", "ETA:--", "AUTH!", "NODE_7"];
  const resolvedStreams = [
    ["LONDON / EXECUTIVE", "hotel confirmed", "traveler context linked", "route optimized", "policy match found"],
    ["cost visible", "supplier signal cleared", "guest profile connected", "priority service ready", "booking pattern understood"],
    ["journey coordinated", "decision support active", "transfer window secured", "real-time insight delivered", "business trip aligned"],
    ["passenger preference recognized", "preferred supplier selected", "arrival window confirmed", "service level assigned", "itinerary synchronized"],
    ["travel policy aligned", "expense path predicted", "support desk notified", "risk signal resolved", "next action prepared"],
    ["one connected journey", "every detail in context", "operations moving clearly", "insight ready to act", "business travel improved"],
    ["destination intelligence active", "booking details clarified", "service request routed", "arrival support prepared", "journey status updated"],
    ["supplier performance visible", "traveler needs understood", "schedule change absorbed", "cost opportunity identified", "next step coordinated"],
    ["business context connected", "every signal accounted for", "travel experience aligned", "live assistance available", "decision made simpler"],
  ];

  return (
    <section id="about-section-03" className="about-technology-section min-h-[calc(100svh-72px)] snap-start scroll-mt-20 border-t border-foreground/10 py-20 lg:py-28">
      <div className="about-technology-shell mx-auto flex min-h-[calc(100svh-232px)] w-full max-w-[1240px] flex-col items-center justify-center gap-12 px-6 lg:px-12">
        <div className="about-layer-machine w-full max-w-5xl" lang="en" dir="ltr" translate="no" aria-label="Travel data intelligence layer">
          <div className="about-layer-machine-top"><span>RAW TRAVEL SIGNALS</span><span className="about-layer-readout">STREAM / 04.28</span></div>
          <div className="about-layer-stage">
            <div className="about-flow-input" aria-hidden="true">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((lane) => <div key={lane} className="about-flow-lane">
                {[...rawSignals, ...rawSignals].map((signal, index) => <span key={`${lane}-${index}`}>{signal}</span>)}
              </div>)}
            </div>
            <CardScanner />
            <div className="about-flow-output" aria-hidden="true">
              {resolvedStreams.map((stream, lane) => <div key={lane} className="about-output-lane">
                {[...stream, ...stream].map((signal, index) => <span key={`${lane}-${index}`}>{signal}</span>)}
              </div>)}
            </div>
          </div>
          <div className="about-layer-machine-bottom"><span>CONTEXTUALIZE</span><span>OUTPUT / SIGNAL CLEARED</span></div>
        </div>
        <div className="about-technology-copy w-full max-w-5xl text-center">
          <div className="mb-7 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground"><span className="flex items-center gap-3"><span className="h-px w-10 bg-cyan-500" />{eyebrow}</span><span className="text-[#1E40AF]">03 / 05</span></div>
          <h2 className="about-technology-title mx-auto max-w-4xl font-display text-5xl leading-[0.95] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
            {title.split(/(intelligence)/i).map((part, index) => /^intelligence$/i.test(part) ? <span key={`${part}-${index}`} className="about-reactive-word">{part}</span> : part)}
          </h2>
          <div className="mx-auto mt-8 max-w-4xl space-y-5 text-left text-base leading-8 text-muted-foreground lg:text-lg"><p>{paragraphOne}</p><p>{paragraphTwo}</p></div>
          <div className="mx-auto mt-10 flex max-w-4xl items-center gap-3 border-y border-foreground/10 py-4 text-left font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground"><span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_12px_currentColor]" />{signalLabel}</div>
        </div>
      </div>
    </section>
  );
}

function AboutBand({ number, eyebrow, title, accentIcon, variant, children }: { number: string; eyebrow: string; title: string; accentIcon?: React.ReactNode; variant: "idea" | "cycle" | "system" | "human" | "network"; children: React.ReactNode }) {
  return (
    <section id={`about-section-${number}`} className={`about-band about-band-${variant} min-h-[calc(100svh-72px)] snap-start scroll-mt-20 border-t border-foreground/10 py-20 lg:py-28`}>
      <div className="about-band-inner mx-auto flex w-full max-w-[1200px] flex-col gap-12 px-6 lg:px-12">
        <div className="about-band-topline flex items-center justify-between">
          <span className="about-band-index font-mono text-xs tracking-[0.2em] text-[#1E40AF]">{number} / 05</span>
          <span className="about-band-track" aria-hidden="true"><span /></span>
          <span className="about-band-icon flex h-11 w-11 items-center justify-center border border-[#1E40AF]/45 bg-[#1E40AF]/[0.06] text-[#1E40AF]">
            {accentIcon || <Lightbulb className="h-5 w-5" />}
          </span>
        </div>
        <div className="about-band-content">
          {(variant === "human" || variant === "network") && <div className="about-band-visual col-span-full"><SectionInstrument variant={variant} /></div>}
          <div className="about-band-heading">
            <div className="mb-5 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground"><span className="h-px w-8 bg-[#1E40AF]" />{eyebrow}</div>
            <h2 className="font-display text-4xl uppercase leading-[1.02] tracking-tight sm:text-5xl lg:text-7xl">
              {title.split(/(intelligence)/i).map((part, index) => /^intelligence$/i.test(part) ? <span key={`${part}-${index}`} className="about-reactive-word">{part}</span> : part)}
            </h2>
            {(variant === "human" || variant === "network") && (
              <div
                aria-hidden="true"
                style={{
                  display: "block",
                  width: "100%",
                  height: "2px",
                  marginTop: "28px",
                  marginBottom: "28px",
                  background: "linear-gradient(90deg, #38bdf8, #2563eb, #a78bfa, #c084fc, #60a5fa, #38bdf8)",
                  backgroundSize: "300% 100%",
                  animation: "about-divider-shift 6s ease-in-out infinite",
                }}
              />
            )}
          </div>
          <div className="about-band-copy space-y-5 text-base leading-8 text-muted-foreground lg:text-lg">
            {children}
          </div>
          {variant !== "human" && variant !== "network" && <div className="about-band-visual"><SectionInstrument variant={variant} /></div>}
        </div>
      </div>
    </section>
  );
}

function PullQuote({ children }: { children: React.ReactNode }) {
  return <p className="about-pull-quote font-display text-xl leading-snug text-foreground sm:text-2xl">{children}</p>;
}

function SignalLine({ label }: { label: string }) {
  return <div className="about-signal-line mt-10 flex items-center gap-3 border-y border-foreground/10 py-4 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground"><span className="relative z-10 h-2 w-2 rounded-full bg-[#1E40AF] shadow-[0_0_12px_currentColor]" /><span className="relative z-10">{label}</span><span className="relative z-10 h-px flex-1 bg-[#1E40AF]/30" /></div>;
}

function SectionInstrument({ variant }: { variant: "idea" | "cycle" | "system" | "human" | "network" }) {
  if (variant === "idea") {
    return (
      <div className="about-section-instrument about-instrument-idea" aria-hidden="true">
        <span className="about-instrument-caption">THE IDEA / 01</span>
        <span className="about-instrument-core" />
      </div>
    );
  }

  if (variant === "cycle") {
    return (
      <div className="about-section-instrument about-instrument-cycle" aria-hidden="true">
        <span className="about-instrument-caption">FROM SIGNAL TO DECISION</span>
        {[1, 2, 3, 4].map((item) => <span key={item} className="about-instrument-node" />)}
      </div>
    );
  }

  if (variant === "system") {
    return (
      <div className="about-section-instrument about-instrument-system" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((item) => <span key={item} className="about-instrument-bar" />)}
      </div>
    );
  }

  if (variant === "human") {
    return (
      <div className="relative isolate flex min-h-[300px] items-center justify-center overflow-hidden bg-transparent" aria-hidden="true">
        <span className="absolute left-4 top-4 z-10 font-mono text-[9px] uppercase tracking-[0.16em] text-foreground/55">CONTEXT / 04</span>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 overflow-hidden font-mono text-base tracking-[0.12em] text-[#60a5fa]/40 blur-[4px]" lang="en" dir="ltr" translate="no">
          {[
            ["BOOKING / COST / ROUTE / SUPPLIER / GUEST CONTEXT", "PASSENGER / ITINERARY / HOTEL / TRANSFER / CONFIRMED"],
            ["ETA 08:40 / POLICY MATCH / SERVICE READY / RISK LOW", "COST CENTER / SUPPLIER SCORE / SERVICE WINDOW / CLEAR"],
            ["TRAVEL SIGNALS / HUMAN REVIEW / DECISION SUPPORT ACTIVE", "BOOKING FLOW / TRAVEL POLICY / GUEST NEED / CONNECTED"],
            ["DESTINATION / PREFERENCE / ARRIVAL / SERVICE LEVEL / RESOLVED", "ROUTE CHANGE / ARRIVAL SUPPORT / PRIORITY / ACTIVE"],
            ["OPERATIONS / COMMERCIAL / FINANCE / HUMAN REVIEW", "CONTEXT FOUND / PATTERN CLEAR / NEXT ACTION PREPARED"],
            ["TRAVEL SIGNAL / DECISION LAYER / EXPERIENCE ALIGNED", "LIVE DATA / PREFERENCE MATCH / SUPPORT DESK NOTIFIED"],
          ].map(([current, next]) => <span key={current} className="about-signal-cycle"><span>{current}</span><span>{next}</span></span>)}
        </div>
        <div className="about-human-lens relative z-10 flex h-52 w-52 animate-pulse items-center justify-center overflow-hidden rounded-full border-2 border-cyan-200/95 bg-[#071426]/80 shadow-[0_0_0_7px_rgba(34,211,238,0.08),0_0_0_11px_rgba(30,64,175,0.42),0_0_42px_rgba(34,211,238,0.5),inset_0_0_36px_rgba(34,211,238,0.22)]" lang="en" dir="ltr" translate="no">
          <span className="absolute inset-2 rounded-full border border-white/25" />
          <span className="absolute inset-0 bg-[radial-gradient(circle_at_35%_25%,rgba(255,255,255,0.22),transparent_18%),linear-gradient(120deg,transparent_35%,rgba(34,211,238,0.14),transparent_62%)]" />
          <span className="about-human-lens-text relative z-10 w-[170%] text-center font-mono text-[12px] font-semibold uppercase leading-[1.8] tracking-[0.08em] text-cyan-50 drop-shadow-[0_0_10px_rgba(34,211,238,0.8)] [transform:scale(1.3)_rotate(-2deg)]"><span className="about-lens-cycle"><span>BOOKING / COST / ROUTE<br />POLICY MATCH / SERVICE READY<br />GUEST CONTEXT / RESOLVED<br />PREFERENCE FOUND / ETA 08:40<br />HUMAN REVIEW / ACTION READY</span><span>TRAVEL SIGNAL / HOTEL CONFIRMED<br />SUPPLIER SCORE / 98.4<br />ARRIVAL SUPPORT / ACTIVE<br />SERVICE LEVEL / PRIORITY<br />DECISION SUPPORT / READY</span></span></span>
          <span className="absolute inset-[17px] rounded-full border border-cyan-100/20" />
        </div>
        <span className="absolute left-[calc(50%+73px)] top-[calc(50%+73px)] z-0 h-20 w-3 animate-pulse origin-top rotate-[-42deg] rounded-full bg-gradient-to-b from-blue-600 via-cyan-300 to-white shadow-[0_0_20px_rgba(34,211,238,0.55)]" />
      </div>
    );
  }

  return (
    <div className="about-section-instrument about-instrument-network" aria-hidden="true">
      <span className="absolute left-4 top-4 z-10 font-mono text-[9px] uppercase tracking-[0.16em] text-foreground/55">CONNECTED ECOSYSTEM / 05</span>
      <div className="about-network-circuit relative mx-auto h-[220px] w-full max-w-[760px]">
        <svg className="about-network-wires" viewBox="0 0 1000 220" preserveAspectRatio="none" aria-hidden="true">
          <path className="about-network-wire" d="M150 145 H230 Q235 145 235 140 V44 Q235 39 240 39 H878" />
          <path className="about-network-wire" d="M150 145 H270 Q275 145 275 140 V86 Q275 81 280 81 H878" />
          <path className="about-network-wire about-network-wire-purple" d="M150 145 H310 Q315 145 315 140 V128 Q315 123 320 123 H878" />
          <path className="about-network-wire" d="M150 145 H250 Q255 145 255 150 V160 Q255 165 260 165 H878" />
          <circle className="about-network-flow-dot" cx="150" cy="145" r="3"><animateMotion calcMode="paced" dur="4.6s" repeatCount="indefinite" path="M0 0 H80 Q85 0 85 -5 V-101 Q85 -106 90 -106 H728" /></circle>
          <circle className="about-network-flow-dot" cx="150" cy="145" r="3"><animateMotion calcMode="paced" dur="4.6s" begin="1.53s" repeatCount="indefinite" path="M0 0 H80 Q85 0 85 -5 V-101 Q85 -106 90 -106 H728" /></circle>
          <circle className="about-network-flow-dot" cx="150" cy="145" r="3"><animateMotion calcMode="paced" dur="4.6s" begin="3.06s" repeatCount="indefinite" path="M0 0 H80 Q85 0 85 -5 V-101 Q85 -106 90 -106 H728" /></circle>
          <circle className="about-network-flow-dot" cx="150" cy="145" r="3"><animateMotion calcMode="paced" dur="4.6s" begin=".18s" repeatCount="indefinite" path="M0 0 H120 Q125 0 125 -5 V-59 Q125 -64 130 -64 H728" /></circle>
          <circle className="about-network-flow-dot" cx="150" cy="145" r="3"><animateMotion calcMode="paced" dur="4.6s" begin="1.71s" repeatCount="indefinite" path="M0 0 H120 Q125 0 125 -5 V-59 Q125 -64 130 -64 H728" /></circle>
          <circle className="about-network-flow-dot" cx="150" cy="145" r="3"><animateMotion calcMode="paced" dur="4.6s" begin="3.24s" repeatCount="indefinite" path="M0 0 H120 Q125 0 125 -5 V-59 Q125 -64 130 -64 H728" /></circle>
          <circle className="about-network-flow-dot" cx="150" cy="145" r="3"><animateMotion calcMode="paced" dur="4.6s" begin=".36s" repeatCount="indefinite" path="M0 0 H160 Q165 0 165 -5 V-17 Q165 -22 170 -22 H728" /></circle>
          <circle className="about-network-flow-dot" cx="150" cy="145" r="3"><animateMotion calcMode="paced" dur="4.6s" begin="1.89s" repeatCount="indefinite" path="M0 0 H160 Q165 0 165 -5 V-17 Q165 -22 170 -22 H728" /></circle>
          <circle className="about-network-flow-dot" cx="150" cy="145" r="3"><animateMotion calcMode="paced" dur="4.6s" begin="3.42s" repeatCount="indefinite" path="M0 0 H160 Q165 0 165 -5 V-17 Q165 -22 170 -22 H728" /></circle>
          <circle className="about-network-flow-dot" cx="150" cy="145" r="3"><animateMotion calcMode="paced" dur="4.6s" begin=".54s" repeatCount="indefinite" path="M0 0 H100 Q105 0 105 5 V15 Q105 20 110 20 H728" /></circle>
          <circle className="about-network-flow-dot" cx="150" cy="145" r="3"><animateMotion calcMode="paced" dur="4.6s" begin="2.07s" repeatCount="indefinite" path="M0 0 H100 Q105 0 105 5 V15 Q105 20 110 20 H728" /></circle>
          <circle className="about-network-flow-dot" cx="150" cy="145" r="3"><animateMotion calcMode="paced" dur="4.6s" begin="3.6s" repeatCount="indefinite" path="M0 0 H100 Q105 0 105 5 V15 Q105 20 110 20 H728" /></circle>
          <circle className="about-network-wire-dot" cx="878" cy="39" r="4" />
          <circle className="about-network-wire-dot" cx="878" cy="81" r="4" />
          <circle className="about-network-wire-dot" cx="878" cy="123" r="4" />
          <circle className="about-network-wire-dot" cx="878" cy="165" r="4" />
        </svg>
        <div className="about-network-chip absolute left-[4%] top-1/2 z-10 flex h-28 w-32 -translate-y-1/2 flex-col items-center justify-center gap-1 border border-cyan-300 bg-[#071426]/95 text-cyan-300 shadow-[0_0_0_7px_rgba(34,211,238,0.08),0_0_28px_rgba(34,211,238,0.45),inset_0_0_25px_rgba(34,211,238,0.18)]">
          <Cpu className="h-12 w-12" strokeWidth={1.2} />
          <span className="font-mono text-[8px] tracking-[0.18em] text-cyan-300">TRAVEL AI</span>
        </div>
        <span className="about-network-node about-network-node-one">HOTELS</span>
        <span className="about-network-node about-network-node-two">AIRLINES</span>
        <span className="about-network-node about-network-node-three">DMCS</span>
        <span className="about-network-node about-network-node-four">SUPPLIERS</span>
      </div>
    </div>
  );
}