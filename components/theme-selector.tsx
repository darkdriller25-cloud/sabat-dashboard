'use client';

import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from '@/hooks/use-theme-selector';
import { Palette, X, Sparkles, Plus, Check } from 'lucide-react';
import { buildCustomTheme, saveCustomTheme } from '@/lib/themes';

const BUILT_IN_THEME_NAMES = new Set([
  'SABAT Blue Light',
  'Emerald Garden',
  'Rose Sunset',
  'Indigo Dreams',
  'Amber Glow',
  'SABAT Blue Dark',
  'Midnight Black',
  'Deep Purple',
  'Forest Night',
  'Ocean Depth',
]);

const isBuiltInTheme = (themeName: string) => BUILT_IN_THEME_NAMES.has(themeName);

const DEFAULT_CUSTOM_THEME = {
  name: 'My Custom Theme',
  primary: '#3B82F6',
  secondary: '#06B6D4',
  accent: '#8B5CF6',
  background: '#0F172A',
  surface: '#1E293B',
  border: '#334155',
  text: '#F8FAFC',
  textMuted: '#CBD5E1',
};

const makeGradient = (...colors: string[]) => `linear-gradient(135deg, ${colors.join(', ')})`;

export default function ThemeSelector() {
  const { currentTheme, setTheme, themes } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customTheme, setCustomTheme] = useState(DEFAULT_CUSTOM_THEME);
  const [editingThemeName, setEditingThemeName] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const portalRoot = typeof document !== 'undefined' ? document.body : null;

  const closePanel = () => {
    setIsClosing(true);
    window.setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
      setShowCustomForm(false);
    }, 200);
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        isOpen &&
        !isClosing &&
        panelRef.current &&
        !panelRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        closePanel();
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, isClosing]);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && isOpen) {
        closePanel();
      }
    }

    if (isOpen) document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen]);

  const builtInThemes = themes.filter((theme) => isBuiltInTheme(theme.name));
  const lightThemes = builtInThemes.filter((theme) => theme.mode === 'light');
  const darkThemes = builtInThemes.filter((theme) => theme.mode === 'dark');
  const savedCustomThemes = themes.filter((theme) => !isBuiltInTheme(theme.name));

  const handleCustomSave = () => {
    const normalizedName = customTheme.name.trim() || 'My Custom Theme';
    const nextTheme = buildCustomTheme(normalizedName, {
      ...customTheme,
      name: normalizedName,
    });

    saveCustomTheme(nextTheme, editingThemeName ?? undefined);
    setTheme(nextTheme);
    setCustomTheme(DEFAULT_CUSTOM_THEME);
    setEditingThemeName(null);
    setShowCustomForm(false);
    setIsOpen(false);
  };

  const updateColor = (field: keyof typeof DEFAULT_CUSTOM_THEME, value: string) => {
    setCustomTheme((prev) => ({ ...prev, [field]: value }));
  };

  const previewShellStyle = {
    background: makeGradient(customTheme.surface, customTheme.background, customTheme.surface),
    borderColor: customTheme.border,
    boxShadow: `0 18px 40px ${customTheme.primary}22`,
  };

  const beginEditTheme = (theme: (typeof savedCustomThemes)[number]) => {
    setEditingThemeName(theme.name);
    setCustomTheme({
      name: theme.name,
      primary: theme.colors.primary,
      secondary: theme.colors.secondary,
      accent: theme.colors.accent,
      background: theme.colors.background,
      surface: theme.colors.surface,
      border: theme.colors.border,
      text: theme.colors.text,
      textMuted: theme.colors.textMuted,
    });
    setShowCustomForm(true);
  };

  const deleteTheme = (themeName: string) => {
    const currentName = themeName.trim();
    if (!currentName) return;

    const list = themes.filter((theme) => theme.name !== currentName && !isBuiltInTheme(theme.name));
    const fallbackTheme = list[0] ?? builtInThemes[0] ?? currentTheme;

    const storageKey = localStorage.getItem('user');
    const parsedUser = storageKey ? JSON.parse(storageKey) : null;
    const userId = parsedUser?.id ? Number(parsedUser.id) : null;

    const themeToRemove = currentTheme.name === currentName ? fallbackTheme : currentTheme;
    if (themeToRemove) setTheme(themeToRemove);

    if (typeof window !== 'undefined') {
      const customKey = userId ? `custom-themes-user-${userId}` : 'custom-themes-guest';
      const existing = JSON.parse(localStorage.getItem(customKey) || '[]');
      const updated = existing.filter((theme: { name: string }) => theme.name !== currentName);
      localStorage.setItem(customKey, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('custom-themes-updated'));
    }
  };

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          if (isOpen) {
            closePanel();
            return;
          }
          setIsClosing(false);
          setIsOpen(true);
        }}
        className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        <Palette className="h-4 w-4" />
        <span className="hidden sm:inline">{currentTheme.name}</span>
      </button>

      {(isOpen || isClosing) && portalRoot
        ? createPortal(
            <div className={`fixed inset-0 z-[9999] flex items-center justify-center p-4 transition-opacity duration-200 ease-out ${isClosing ? 'opacity-0' : 'opacity-100'}`}>
              <div
                className="absolute inset-0 bg-slate-950/30 backdrop-blur-md"
                onMouseDown={(e) => {
                  if (e.target === e.currentTarget) closePanel();
                }}
              />
              <div
                ref={panelRef}
                className={`relative pointer-events-auto w-[min(88vw,980px)] max-w-full max-h-[85vh] overflow-hidden rounded-[28px] border border-slate-200 bg-white/95 shadow-[0_18px_45px_rgba(15,23,42,0.18)] ring-1 ring-slate-200/60 transition-all duration-200 ease-out dark:border-slate-700 dark:bg-slate-900/95 dark:ring-slate-700/60 ${
                  isClosing ? 'scale-95 opacity-0' : 'scale-100 opacity-100'
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/90 px-5 py-4 dark:border-slate-700 dark:bg-slate-800/80">
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">Theme library</p>
                    <h3 className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-50">Choose your dashboard style</h3>
                  </div>
                  <button
                    type="button"
                    onClick={closePanel}
                    className="rounded-full border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid max-h-[calc(85vh-92px)] gap-5 overflow-y-auto p-5 lg:grid-cols-[1.25fr_0.75fr]">
                  <div className="rounded-[24px] border border-slate-200 bg-slate-100/60 p-4 dark:border-slate-700 dark:bg-slate-800/60">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">Built-in themes</p>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Light</p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {lightThemes.map((theme) => (
                            <button
                              key={theme.name}
                              type="button"
                              onClick={() => {
                                setTheme(theme);
                                setIsOpen(false);
                              }}
                              className={`rounded-2xl border p-3 text-left transition ${
                                currentTheme.name === theme.name
                                  ? 'border-sky-400 bg-sky-50 shadow-sm dark:border-sky-500 dark:bg-sky-950/30'
                                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600'
                              }`}
                            >
                              <div className="mb-2 h-8 rounded-xl border border-white/20" style={{ background: makeGradient(theme.colors.primary, theme.colors.secondary, theme.colors.accent) }} />
                              <div className="flex items-center gap-2">
                                <div className="flex gap-1">
                                  <span className="h-4 w-4 rounded-full" style={{ backgroundColor: theme.colors.primary }} />
                                  <span className="h-4 w-4 rounded-full" style={{ backgroundColor: theme.colors.secondary }} />
                                  <span className="h-4 w-4 rounded-full" style={{ backgroundColor: theme.colors.accent }} />
                                </div>
                                <span className="text-sm font-medium text-slate-800 dark:text-slate-100">{theme.name}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Dark</p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {darkThemes.map((theme) => (
                            <button
                              key={theme.name}
                              type="button"
                              onClick={() => {
                                setTheme(theme);
                                setIsOpen(false);
                              }}
                              className={`rounded-2xl border p-3 text-left transition ${
                                currentTheme.name === theme.name
                                  ? 'border-sky-400 bg-sky-50 shadow-sm dark:border-sky-500 dark:bg-sky-950/30'
                                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600'
                              }`}
                            >
                              <div className="mb-2 h-8 rounded-xl border border-white/20" style={{ background: makeGradient(theme.colors.primary, theme.colors.secondary, theme.colors.accent) }} />
                              <div className="flex items-center gap-2">
                                <div className="flex gap-1">
                                  <span className="h-4 w-4 rounded-full" style={{ backgroundColor: theme.colors.primary }} />
                                  <span className="h-4 w-4 rounded-full" style={{ backgroundColor: theme.colors.secondary }} />
                                  <span className="h-4 w-4 rounded-full" style={{ backgroundColor: theme.colors.accent }} />
                                </div>
                                <span className="text-sm font-medium text-slate-800 dark:text-slate-100">{theme.name}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      {savedCustomThemes.length > 0 && (
                        <div>
                          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Saved custom</p>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {savedCustomThemes.map((theme) => (
                              <div
                                key={theme.name}
                                className={`rounded-2xl border p-3 text-left transition ${
                                  currentTheme.name === theme.name
                                    ? 'border-sky-400 bg-sky-50 shadow-sm dark:border-sky-500 dark:bg-sky-950/30'
                                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTheme(theme);
                                    setIsOpen(false);
                                  }}
                                  className="w-full text-left"
                                >
                                  <div className="mb-2 h-8 rounded-xl border border-white/20" style={{ background: makeGradient(theme.colors.primary, theme.colors.secondary, theme.colors.accent) }} />
                                  <div className="flex items-center gap-2">
                                    <div className="flex gap-1">
                                      <span className="h-4 w-4 rounded-full" style={{ backgroundColor: theme.colors.primary }} />
                                      <span className="h-4 w-4 rounded-full" style={{ backgroundColor: theme.colors.secondary }} />
                                      <span className="h-4 w-4 rounded-full" style={{ backgroundColor: theme.colors.accent }} />
                                    </div>
                                    <span className="text-sm font-medium text-slate-800 dark:text-slate-100">{theme.name}</span>
                                  </div>
                                </button>
                                <div className="mt-3 flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => beginEditTheme(theme)}
                                    className="flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteTheme(theme.name)}
                                    className="flex-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
                    {!showCustomForm ? (
                      <button
                        type="button"
                        onClick={() => setShowCustomForm(true)}
                        className="flex h-full min-h-[260px] w-full flex-col items-center justify-center rounded-[22px] border border-dashed border-slate-300 bg-white/70 p-4 text-center transition hover:border-sky-400 hover:bg-slate-100/80 dark:border-slate-600 dark:bg-slate-900/40 dark:hover:border-sky-500 dark:hover:bg-slate-800/60"
                      >
                        <div className="mb-3 rounded-full bg-slate-900 p-3 text-white dark:bg-sky-500 dark:text-slate-950">
                          <Plus className="h-5 w-5" />
                        </div>
                        <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">Build a custom palette</p>
                        <p className="mt-2 max-w-xs text-sm text-slate-500 dark:text-slate-400">Create your own look and save it to your theme list.</p>
                      </button>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">Custom</p>
                            <h4 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-50">Create your own</h4>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setShowCustomForm(false);
                              setEditingThemeName(null);
                              setCustomTheme(DEFAULT_CUSTOM_THEME);
                            }}
                            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-slate-600 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300"
                          >
                            Close
                          </button>
                        </div>

                        <div>
                          <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Theme name</label>
                          <input
                            value={customTheme.name}
                            onChange={(event) => updateColor('name', event.target.value)}
                            placeholder="Name your theme"
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-sky-400 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-50"
                          />
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
                          Pick the main colors for your dashboard. Start with the primary color and the background, then fine-tune the rest.
                        </div>

                        <div className="grid gap-2 sm:grid-cols-2">
                          {[
                            ['primary', 'Primary'],
                            ['secondary', 'Secondary'],
                            ['accent', 'Accent'],
                            ['background', 'Background'],
                            ['surface', 'Surface'],
                            ['border', 'Border'],
                            ['text', 'Text'],
                            ['textMuted', 'Muted text'],
                          ].map(([field, label]) => (
                            <label key={field} className="space-y-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                              <span>{label}</span>
                              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-600 dark:bg-slate-900">
                                <input
                                  type="color"
                                  value={(customTheme as Record<string, string>)[field]}
                                  onChange={(event) => updateColor(field as keyof typeof DEFAULT_CUSTOM_THEME, event.target.value)}
                                  className="h-10 w-12 cursor-pointer rounded border-0 bg-transparent p-0"
                                />
                                <span className="text-[11px] font-medium lowercase tracking-normal text-slate-700 dark:text-slate-200">
                                  {(customTheme as Record<string, string>)[field]}
                                </span>
                              </div>
                            </label>
                          ))}
                        </div>

                        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-2.5 dark:border-slate-600 dark:bg-slate-900/30">
                          <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                            <Sparkles className="h-3.5 w-3.5" />
                            Live preview
                          </div>

                          <div
                            className="overflow-hidden rounded-[22px] border p-2.5"
                            style={previewShellStyle}
                          >
                            <div className="rounded-[18px] border border-white/10 bg-black/10 p-3 backdrop-blur-sm" style={{ borderColor: customTheme.border }}>
                              <div className="mb-3 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-sm font-bold" style={{ background: makeGradient(customTheme.primary, customTheme.secondary), color: '#fff' }}>
                                    {customTheme.name.slice(0, 1).toUpperCase()}
                                  </span>
                                  <div>
                                    <div className="text-xs font-medium uppercase tracking-[0.2em]" style={{ color: customTheme.textMuted }}>Dashboard</div>
                                    <div className="text-sm font-semibold" style={{ color: customTheme.text }}>{customTheme.name}</div>
                                  </div>
                                </div>
                                <span className="inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-medium uppercase tracking-[0.16em]" style={{ borderColor: customTheme.border, color: customTheme.text }}>
                                  <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: customTheme.primary }} />
                                  Live
                                </span>
                              </div>

                              <div className="grid gap-2 sm:grid-cols-3">
                                {[
                                  { label: 'New leads', value: '1.8k', color: customTheme.primary },
                                  { label: 'Revenue', value: '$32.4k', color: customTheme.secondary },
                                  { label: 'Conversion', value: '24.7%', color: customTheme.accent },
                                ].map((stat) => (
                                  <div key={stat.label} className="rounded-xl border p-2" style={{ backgroundColor: customTheme.surface, borderColor: customTheme.border }}>
                                    <div className="text-[10px] uppercase tracking-[0.18em]" style={{ color: customTheme.textMuted }}>{stat.label}</div>
                                    <div className="mt-2 flex items-center justify-between">
                                      <span className="text-lg font-bold" style={{ color: customTheme.text }}>{stat.value}</span>
                                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: stat.color }} />
                                    </div>
                                  </div>
                                ))}
                              </div>

                              <div className="mt-4 grid gap-3 sm:grid-cols-[110px_1fr]">
                                <div className="space-y-2 rounded-xl border p-2" style={{ backgroundColor: customTheme.surface, borderColor: customTheme.border }}>
                                  {['Overview', 'Bookings', 'Tasks', 'Reports'].map((item, index) => (
                                    <div key={item} className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs" style={{ background: index === 0 ? makeGradient(customTheme.primary, customTheme.secondary) : 'transparent', color: index === 0 ? '#fff' : customTheme.textMuted }}>
                                      {item}
                                    </div>
                                  ))}
                                </div>

                                <div className="rounded-xl border p-2.5" style={{ backgroundColor: customTheme.surface, borderColor: customTheme.border }}>
                                  <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-[0.18em]" style={{ color: customTheme.textMuted }}>
                                    <span>Performance</span>
                                    <span>+18.2%</span>
                                  </div>
                                  <div className="flex h-20 items-end gap-2">
                                    {[30, 45, 35, 60, 55, 78, 92].map((height, index) => (
                                      <div
                                        key={height + index}
                                        className="flex-1 rounded-t-xl"
                                        style={{
                                          height: `${height}%`,
                                          background: index % 2 === 0 ? makeGradient(customTheme.primary, customTheme.secondary) : makeGradient(customTheme.secondary, customTheme.accent),
                                        }}
                                      />
                                    ))}
                                  </div>
                                  <div className="mt-3 flex items-center justify-between rounded-lg border px-2 py-1.5 text-xs" style={{ borderColor: customTheme.border, color: customTheme.textMuted }}>
                                    <span>Bookings this week</span>
                                    <span className="font-semibold" style={{ color: customTheme.text }}>84/100</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleCustomSave}
                          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-sky-400"
                        >
                          <Check className="h-4 w-4" />
                          Save theme
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>,
            portalRoot,
          )
        : null}
    </div>
  );
}
