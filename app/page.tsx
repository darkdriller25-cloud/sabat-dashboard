"use client";

import { useState } from "react";
import { Navigation } from "@/components/landing/navigation";
import { LogoShowcaseHero } from "@/components/landing/logo-showcase-hero";
import { HeroSection } from "@/components/landing/hero-section";
import { FeaturesSection } from "@/components/landing/features-section";
import { MetricsSection } from "@/components/landing/metrics-section";
import { IndustriesSection } from "@/components/landing/industries-section";
import { TravelNetworkSection } from "@/components/landing/travel-network-section";
import { AboutSabatSection } from "@/components/landing/about-sabat-section";
import { FAQSection } from "@/components/landing/faq-section";
import { ContactSection } from "@/components/landing/contact-section";
import { FooterSection } from "@/components/landing/footer-section";
import { ContactModal } from "@/components/landing/contact-modal";

export default function Home() {
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);

  return (
    <main className="relative min-h-screen overflow-x-hidden noise-overlay">
      <Navigation onConsultationClick={() => setIsContactModalOpen(true)} />
      <LogoShowcaseHero />
      <HeroSection onConsultationClick={() => setIsContactModalOpen(true)} />
      <MetricsSection />
      <FeaturesSection />
      <IndustriesSection />
      <TravelNetworkSection />
      <AboutSabatSection />
      <FAQSection />
      <ContactSection />
      <FooterSection />
      <ContactModal open={isContactModalOpen} onOpenChange={setIsContactModalOpen} />
    </main>
  );
}

