'use client';

import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { i18n } = useTranslation();

  const handleLanguageChange = (lang: string) => {
    i18n.changeLanguage(lang);
  };

  return (
    <div className={`${className} flex items-center gap-1 bg-background/50 rounded-full p-1 border border-foreground/10`}>
      <Button
        variant={i18n.language === 'en' ? 'default' : 'ghost'}
        size="sm"
        onClick={() => handleLanguageChange('en')}
        className="h-6 md:h-8 px-2 md:px-3 text-[10px] md:text-xs font-medium rounded-full"
      >
        EN
      </Button>
      <Button
        variant={i18n.language === 'fa' ? 'default' : 'ghost'}
        size="sm"
        onClick={() => handleLanguageChange('fa')}
        className="h-6 md:h-8 px-2 md:px-3 text-[10px] md:text-xs font-medium rounded-full"
      >
        فا
      </Button>
    </div>
  );
}
