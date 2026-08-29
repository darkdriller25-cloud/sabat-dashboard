"use client";

import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Menu, X, User, LogIn, UserPlus, LogOut, Settings } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { LanguageSwitcher } from "@/components/language-switcher";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { authAPI } from "@/lib/auth-client";
import { TalkToSabatButton } from "@/components/sabat-ai-agent";

interface NavigationProps {
  onConsultationClick?: () => void;
}

export function Navigation({ onConsultationClick }: NavigationProps) {
  const { t, i18n } = useTranslation();
  const [activeLang, setActiveLang] = useState(i18n.language || 'en');
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();
  
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const savedLang = localStorage.getItem('language') || i18n.language || 'en';
    if (savedLang !== activeLang) {
      setActiveLang(savedLang);
    }
  }, [i18n.language, activeLang]);

  const navLinks = [
    { name: t('nav.solutions'), href: "/#services" },
    { name: t('nav.industries').toUpperCase(), href: "/#industries" },
    { name: t('nav.about').toUpperCase(), href: "/#about" },
    { name: t('travelNetwork.eyebrow'), href: "/#travel-network" },
    { name: t('nav.faq'), href: "/#faq" },
  ];
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isMobileProfileOpen, setIsMobileProfileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = async () => {
    await logout();
    setIsProfileMenuOpen(false);
    router.push("/");
  };

  return (
    <header
      className={`fixed z-50 transition-all duration-500 ${
        isScrolled 
          ? "top-4 left-4 right-4" 
          : "top-0 left-0 right-0"
      }`}
      dir="ltr"
    >
      <nav 
        className={`mx-auto transition-all duration-500 ${
          isScrolled || isMobileMenuOpen
            ? "bg-background/40 backdrop-blur-2xl border border-foreground/15 rounded-2xl shadow-xl shadow-background/20 max-w-[1200px]"
            : "bg-transparent max-w-[1400px]"
        }`}
      >
        <div 
          className={`flex items-center justify-between transition-all duration-500 px-6 lg:px-8 ${
            isScrolled ? "h-14" : "h-20"
          }`}
        >
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <Image 
              src="/sabat-logo.png" 
              alt={`${t('brand.name')} Logo`} 
              width={32} 
              height={32}
              className={`transition-all duration-500 ${isScrolled ? "w-7 h-7" : "w-8 h-8"}`}
            />
            <span className={`font-display tracking-tight transition-all duration-500 ${isScrolled ? "text-lg" : "text-xl"} font-bold`}>{t('brand.name')}</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6 lg:gap-8">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                className="whitespace-nowrap text-xs lg:text-sm text-foreground/70 hover:text-foreground transition-colors duration-300 relative group"
              >
                {link.name}
                <span className="absolute -bottom-1 left-0 w-0 h-px bg-foreground transition-all duration-300 group-hover:w-full" />
              </a>
            ))}
          </div>

          {/* Desktop CTA */}
          <div className="hidden md:flex items-center gap-4">
            <LanguageSwitcher />
            <ThemeToggle />
            
            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                className="p-2 hover:bg-foreground/10 rounded-lg transition-colors"
                aria-label="Profile menu"
              >
                <User className="w-5 h-5" />
              </button>
              
              {isProfileMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-background border border-foreground/10 rounded-lg shadow-lg z-50">
                  {isAuthenticated && user ? (
                    <>
                      <div className="px-4 py-3 border-b border-foreground/10">
                        <p className="text-sm font-medium">{user.name}</p>
                        <p className="text-xs text-foreground/60">{user.email}</p>
                      </div>
                      <Link
                        href="/dashboard/profile"
                        className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-foreground/5 transition-colors border-b border-foreground/10"
                        onClick={() => setIsProfileMenuOpen(false)}
                      >
                        <Settings className="w-4 h-4" />
                        {t('nav.profile', { lng: activeLang })}
                      </Link>
                      <Link
                        href="/dashboard"
                        className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-foreground/5 transition-colors border-b border-foreground/10"
                        onClick={() => setIsProfileMenuOpen(false)}
                      >
                        <User className="w-4 h-4" />
                        {t('nav.dashboard', { lng: activeLang })}
                      </Link>
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-foreground/5 transition-colors text-red-500"
                      >
                        <LogOut className="w-4 h-4" />
                        {t('nav.logout', { lng: activeLang })}
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/auth/signin"
                        className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-foreground/5 transition-colors border-b border-foreground/10"
                        onClick={() => setIsProfileMenuOpen(false)}
                      >
                        <LogIn className="w-4 h-4" />
                        {t('nav.sign_in')}
                      </Link>
                      <Link
                        href="/auth/signup"
                        className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-foreground/5 transition-colors"
                        onClick={() => setIsProfileMenuOpen(false)}
                      >
                        <UserPlus className="w-4 h-4" />
                        {t('nav.sign_up')}
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>
            
          </div>

          {/* Mobile Menu Controls */}
          <div className="md:hidden flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            {/* Account icon visible on mobile for quick access */}
            <button
              type="button"
              onClick={() => {
                setIsMobileProfileOpen(!isMobileProfileOpen);
                setIsMobileMenuOpen(false);
              }}
              className="p-2 rounded-md hover:bg-foreground/5 transition-colors"
              aria-label="Account"
            >
              <User className="w-5 h-5" />
            </button>
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2"
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>

      </nav>
      
      {/* Mobile Menu - Full Screen Overlay */}
      <div
        className={`md:hidden fixed inset-0 bg-background/95 backdrop-blur-sm z-40 transition-all duration-500 ${
          isMobileMenuOpen 
            ? "opacity-100 pointer-events-auto" 
            : "opacity-0 pointer-events-none"
        }`}
        style={{ top: isScrolled ? "4rem" : "5rem" }}
        onClick={() => setIsMobileMenuOpen(false)}
      >
        <div 
          className="flex flex-col h-full px-8 py-8 pb-8"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Navigation Links */}
          <div className="flex-1 flex flex-col justify-start gap-8 pt-12">
            {navLinks.map((link, i) => (
              <a
                key={link.name}
                href={link.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`text-3xl font-display text-foreground hover:text-muted-foreground transition-all duration-500 ${
                  isMobileMenuOpen 
                    ? "opacity-100 translate-y-0" 
                    : "opacity-0 translate-y-4"
                }`}
                style={{ transitionDelay: isMobileMenuOpen ? `${i * 75}ms` : "0ms" }}
              >
                {link.name}
              </a>
            ))}
          </div>
          
        </div>
      </div>

      {/* Mobile Profile Overlay */}
      <div
        className={`md:hidden fixed inset-0 bg-background/80 backdrop-blur-sm z-40 transition-all duration-500 ${
          isMobileProfileOpen 
            ? "opacity-100 pointer-events-auto" 
            : "opacity-0 pointer-events-none"
        }`}
        style={{ top: isScrolled ? "4rem" : "5rem" }}
        onClick={() => setIsMobileProfileOpen(false)}
      >
        <div
          className="absolute right-4 top-4 w-[90vw] max-w-sm rounded-3xl border border-foreground/10 bg-background shadow-2xl p-4"
          onClick={(e) => e.stopPropagation()}
        >
          {isAuthenticated && user ? (
            <>
              <div className="px-4 py-3 border-b border-foreground/10">
                <p className="text-sm font-medium">{user.name}</p>
                <p className="text-xs text-foreground/60">{user.email}</p>
              </div>
              <Link
                href="/dashboard/profile"
                className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-foreground/5 transition-colors border-b border-foreground/10"
                onClick={() => setIsMobileProfileOpen(false)}
              >
                <Settings className="w-4 h-4" />
                {t('nav.profile', { lng: activeLang })}
              </Link>
              <Link
                href="/dashboard"
                className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-foreground/5 transition-colors border-b border-foreground/10"
                onClick={() => setIsMobileProfileOpen(false)}
              >
                <User className="w-4 h-4" />
                {t('nav.dashboard', { lng: activeLang })}
              </Link>
              <button
                onClick={() => {
                  handleLogout();
                  setIsMobileProfileOpen(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-foreground/5 transition-colors text-red-500"
              >
                <LogOut className="w-4 h-4" />
                {t('nav.logout', { lng: activeLang })}
              </button>
            </>
          ) : (
            <>
              <Link
                href="/auth/signin"
                className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-foreground/5 transition-colors border-b border-foreground/10"
                onClick={() => setIsMobileProfileOpen(false)}
              >
                <LogIn className="w-4 h-4" />
                {t('nav.sign_in')}
              </Link>
              <Link
                href="/auth/signup"
                className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-foreground/5 transition-colors"
                onClick={() => setIsMobileProfileOpen(false)}
              >
                <UserPlus className="w-4 h-4" />
                {t('nav.sign_up')}
              </Link>
            </>
          )}
        </div>
      </div>

      <TalkToSabatButton label="Talk to SABAT" />
    </header>
  );
}
