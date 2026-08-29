import { ContactSection } from "@/components/landing/contact-section";
import { FooterSection } from "@/components/landing/footer-section";
import { Navigation } from "@/components/landing/navigation";
import { AboutPageContent } from "@/components/landing/about-page-content";

export default function AboutPage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden noise-overlay">
      <Navigation />
      <AboutPageContent />
      <ContactSection />
      <FooterSection />
    </main>
  );
}