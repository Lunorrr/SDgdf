import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Clapperboard,
  Command,
  Cpu,
  Dices,
  Film,
  Gamepad2,
  Globe,
  Monitor,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import type { PortalTab, QuickTile } from '../utils/portalLogic';
import {
  buildHeroTypewriterPhrases,
  stepTypewriter,
  type TypewriterStepState,
} from '../utils/typewriter';
import { InteractiveBackdrop } from './InteractiveBackdrop';

interface HomeViewProps {
  tiles: QuickTile[];
  gamesCount: number;
  hasGta3?: boolean;
  onSubmitSearch: (rawInput: string) => void;
  onLaunchTile: (tile: QuickTile) => void;
  onOpenNewTileModal: () => void;
  onOpenWinVm: () => void;
  onPlayGta3: () => void;
  onOpenGames: () => void;
  onOpenRandomGame: () => void;
  onNavigateTab: (tab: PortalTab) => void;
  onOpenCommandPalette: () => void;
  onOpenExternalUrl: (url: string, title: string) => void;
}

function TileGlyph({ kind, label }: { kind: QuickTile['kind']; label: string }) {
  switch (kind) {
    case 'google':
      return <span className="text-[13px] font-semibold tracking-tight">G</span>;
    case 'movies':
      return <Clapperboard className="w-3.5 h-3.5" />;
    case 'winvm':
      return <Monitor className="w-3.5 h-3.5" />;
    case 'discord':
      return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M19.27 5.33C17.94 4.71 16.5 4.26 15 4a.09.09 0 0 0-.07.03c-.18.33-.39.76-.53 1.09a16.09 16.09 0 0 0-4.8 0c-.14-.34-.35-.76-.54-1.09-.01-.02-.04-.03-.07-.03-1.5.26-2.93.71-4.27 1.33-.01 0-.02.01-.03.02-2.72 4.07-3.47 8.03-3.1 11.95 0 .02.01.04.03.05 1.8 1.32 3.53 2.12 5.24 2.65.03.01.06 0 .07-.02.4-.55.76-1.13 1.07-1.74.02-.04 0-.08-.04-.09-.57-.22-1.11-.48-1.64-.78-.04-.02-.04-.08-.01-.11.11-.08.22-.17.33-.25.02-.02.05-.02.07-.01 3.44 1.57 7.15 1.57 10.55 0 .02-.01.05-.01.07.01.11.09.22.17.33.26.04.03.04.09-.01.11-.52.31-1.07.56-1.64.78-.04.01-.05.06-.04.09.32.61.68 1.19 1.07 1.74.03.02.06.03.09.02 1.72-.53 3.45-1.33 5.25-2.65.02-.01.03-.03.03-.05.44-4.53-.73-8.46-3.1-11.95-.01-.01-.02-.02-.04-.02zM8.52 14.91c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.84 2.12-1.89 2.12zm6.97 0c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.83 2.12-1.89 2.12z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.73a8.19 8.19 0 0 0 4.76 1.52V6.8a4.84 4.84 0 0 1-1-.11z" />
        </svg>
      );
    case 'github':
      return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.35 1.12 2.92.85.09-.66.35-1.12.63-1.38-2.22-.26-4.55-1.14-4.55-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.31.1-2.73 0 0 .84-.28 2.75 1.05A9.38 9.38 0 0 1 12 6.84c.85 0 1.71.12 2.51.34 1.91-1.33 2.75-1.05 2.75-1.05.55 1.42.2 2.47.1 2.73.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.59.69.49A10.26 10.26 0 0 0 22 12.26C22 6.58 17.52 2 12 2z" />
        </svg>
      );
    default:
      return (
        <span className="text-[11px] font-semibold tracking-tight">
          {label.slice(0, 2).toUpperCase()}
        </span>
      );
  }
}

export function HomeView({
  tiles,
  gamesCount,
  hasGta3 = true,
  onSubmitSearch,
  onLaunchTile,
  onOpenNewTileModal,
  onOpenWinVm,
  onPlayGta3,
  onOpenGames,
  onOpenRandomGame,
  onNavigateTab,
  onOpenCommandPalette,
  onOpenExternalUrl,
}: HomeViewProps) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const phrases = useMemo(() => buildHeroTypewriterPhrases(gamesCount), [gamesCount]);
  const [twState, setTwState] = useState<TypewriterStepState>({
    phraseIndex: 0,
    charIndex: 0,
    phase: 'typing',
  });

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion || query.length > 0 || focused) return;

    const { nextState, delayMs } = stepTypewriter(twState, phrases);
    const timer = window.setTimeout(() => {
      setTwState(nextState);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [twState, phrases, query, focused]);

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (
        ev.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        ev.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    if (trimmed.toLowerCase() === 'lux://admin') {
      setQuery('');
    }
    onSubmitSearch(trimmed);
  };

  const activePhrase = phrases[twState.phraseIndex % phrases.length] || '';
  const typedPreview = activePhrase.slice(0, twState.charIndex);

  return (
    <div className="relative flex-1 flex flex-col">
      {/* Above-the-Fold Hero Stage */}
      <section
        aria-label="Lux Unblocker Home"
        className="relative lux-enter min-h-[calc(100vh-3.5rem)] flex flex-col items-center justify-center px-5 py-12 overflow-hidden"
      >
        <InteractiveBackdrop />

        <div className="relative z-10 w-full max-w-[700px] flex flex-col items-center">
          <p className="text-xs font-medium tracking-wide text-[#8E8B84] mb-3.5 select-none text-center">
            Public Beta · Free &amp; Unblocked Everywhere
          </p>

          <h1 className="lux-hero-title text-center text-[clamp(3.1rem,7.2vw,5.15rem)] leading-[0.95] font-bold tracking-[-0.045em] text-balance mb-4 select-none">
            Lux Unblocker
          </h1>

          <p className="text-center text-sm sm:text-[15.5px] text-[#9E9B94] max-w-[540px] mb-9 select-none leading-[1.6]">
            Reverse stealth gateway, real Windows x86 VM &amp; .exe execution,{' '}
            <span className="tabular-nums text-[#E5E1D8]">
              {gamesCount.toLocaleString()}+
            </span>{' '}
            browser games including GTA 3, free cinema, and Lux AI.
          </p>

          {/* Sculpted Double-Bevel Command Bar with Animated Typewriter */}
          <form
            onSubmit={handleSubmit}
            className="lux-search-glow w-full max-w-[580px] rounded-2xl pl-4 pr-2.5 py-2.5 flex items-center gap-3 mb-5"
          >
            <Search className="w-4 h-4 text-[#8E8B84] shrink-0" />

            <label htmlFor="hero-search-input" className="sr-only">
              Search the web or enter URL
            </label>

            <div className="relative flex-1 min-w-0 flex items-center">
              {!query && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center text-sm text-[#7B7872] truncate"
                >
                  <span className="truncate">
                    {focused ? 'Enter any URL or search query...' : typedPreview}
                  </span>
                  {!focused && (
                    <span className="inline-block w-[1.5px] h-4 ml-0.5 bg-[var(--lux-accent)] opacity-75 shrink-0" />
                  )}
                </div>
              )}

              <input
                ref={inputRef}
                id="hero-search-input"
                type="text"
                value={query}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onChange={(e) => setQuery(e.target.value)}
                placeholder=""
                className="relative z-10 w-full bg-transparent text-sm text-[#F5F3EF] focus:outline-none py-0.5"
              />
            </div>

            <button
              type="button"
              onClick={onOpenCommandPalette}
              title="Command Palette (Ctrl/Cmd + K)"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono-tabular text-[#8E8B84] hover:text-[#F5F3EF] border border-white/[0.08] rounded-lg select-none cursor-pointer transition-colors whitespace-nowrap"
            >
              <Command className="w-2.5 h-2.5" />
              <span>K</span>
            </button>

            <button
              type="submit"
              aria-label="Submit search or URL"
              className="lux-btn-primary w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-white/50"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Compact Machined Shortcut Dock */}
          <div className="w-full max-w-[448px] rounded-xl border border-white/[0.085] bg-[var(--lux-surface)]/92 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.055)] overflow-hidden grid grid-cols-3 sm:grid-cols-6 divide-x divide-y sm:divide-y-0 divide-white/[0.06] mb-6">
            {tiles.map((tile) => (
              <button
                key={tile.id}
                type="button"
                onClick={() => onLaunchTile(tile)}
                className="group flex flex-col items-center justify-center gap-1 py-2 px-1.5 hover:bg-[var(--lux-surface-hover)] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-white/40"
              >
                <span className="text-[#9E9B94] group-hover:text-[var(--lux-accent)] transition-colors duration-150">
                  <TileGlyph kind={tile.kind} label={tile.label} />
                </span>
                <span className="text-[10.5px] font-medium text-[#7C7972] group-hover:text-[#F5F3EF] transition-colors max-w-[68px] truncate whitespace-nowrap">
                  {tile.label}
                </span>
              </button>
            ))}

            <button
              type="button"
              onClick={onOpenNewTileModal}
              className="group flex flex-col items-center justify-center gap-1 py-2 px-1.5 hover:bg-[var(--lux-surface-hover)] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-white/40"
            >
              <Plus className="w-3.5 h-3.5 text-[#7C7972] group-hover:text-[var(--lux-accent)] transition-colors duration-150" />
              <span className="text-[10.5px] font-medium text-[#7C7972] group-hover:text-[#F5F3EF] transition-colors whitespace-nowrap">
                Add
              </span>
            </button>
          </div>

          {/* Minimalist Action Row */}
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-[#8E8B84]">
            <button
              type="button"
              onClick={onOpenWinVm}
              className="inline-flex items-center gap-1.5 hover:text-[var(--lux-accent)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>Real Windows VM &amp; .EXE</span>
            </button>

            {hasGta3 && (
              <button
                type="button"
                onClick={onPlayGta3}
                className="inline-flex items-center gap-1.5 hover:text-[var(--lux-accent)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>Play GTA 3</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenGames}
              className="inline-flex items-center gap-1.5 hover:text-[var(--lux-accent)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span className="font-mono-tabular text-[#E5E1D8]">
                {gamesCount.toLocaleString()}
              </span>
              <span>Games &amp; Ports</span>
            </button>

            <button
              type="button"
              onClick={onOpenRandomGame}
              className="inline-flex items-center gap-1.5 hover:text-[var(--lux-accent)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Dices className="w-3.5 h-3.5" />
              <span>Random Game</span>
            </button>
          </div>
        </div>
      </section>

      {/* Architectural Bento Workspace Showcase Below the Fold */}
      <section
        aria-label="Lux Featured Capabilities"
        className="relative z-10 w-full max-w-[1180px] mx-auto px-5 md:px-8 pb-16 pt-2 flex flex-col gap-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-white/[0.08] pt-9">
          <div>
            <p className="text-xs font-medium text-[#84858D]">
              01. Studio Capabilities
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F5F3EF] mt-1 text-balance">
              Everything unblocked in one obsidian studio
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="lux-btn-ghost inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            <Command className="w-3.5 h-3.5" />
            <span>Quick Launcher (Ctrl+K)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Marquee Bento Card 1: Real Windows VM & .EXE Runner */}
          <div className="lg:col-span-7 lux-card rounded-2xl overflow-hidden flex flex-col justify-between group">
            <div className="relative h-60 sm:h-68 overflow-hidden bg-[#06070a]">
              <img
                src="/src/assets/images/win11_bloom_obsidian_1797071255914.jpg"
                alt="Dark obsidian hardware backdrop for Windows x86 Virtual Machine and EXE execution"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0b0c0f] via-[#0b0c0f]/55 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-[#B5B2AA]">
                    Windows 2000 x86 VM · Win32 Wine WASM · Custom ISO Boot
                  </p>
                  <h3 className="text-xl sm:text-2xl font-semibold text-white mt-0.5">
                    Real Windows VM &amp; .EXE Runner
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onOpenWinVm}
                  className="lux-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Cpu className="w-3.5 h-3.5" />
                  <span>Boot VM &amp; .EXE</span>
                </button>
              </div>
            </div>

            <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/[0.06]">
              <p className="text-xs text-[#9E9B94] leading-relaxed">
                Real x86 Windows 2000, Windows 98 SE &amp; ReactOS in WebAssembly, plus BoxedWine Win32 .exe execution.
              </p>
              <button
                type="button"
                onClick={() =>
                  onOpenExternalUrl('https://www.easyfun.gg/games/roblox.html', 'Roblox Cloud')
                }
                className="lux-btn-ghost rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                Launch Roblox Cloud
              </button>
            </div>
          </div>

          {/* Bento Card 2: Grand Theft Auto 3 Spotlight */}
          <div className="lg:col-span-5 lux-card rounded-2xl overflow-hidden flex flex-col justify-between group">
            <div className="relative h-60 sm:h-68 overflow-hidden bg-[#08090c]">
              <img
                src="/src/assets/images/spotlight_gta3_noir_1797071254471.jpg"
                alt="Liberty City midnight rain street scene"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0b0c0f] via-[#0b0c0f]/50 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5">
                <p className="text-xs text-[#B5B2AA] tabular-nums">
                  Ports &amp; Retro · {gamesCount.toLocaleString()}+ Playable Titles
                </p>
                <h3 className="text-xl font-semibold text-white mt-0.5">
                  Grand Theft Auto 3
                </h3>
              </div>
            </div>

            <div className="p-5 flex items-center justify-between gap-3 border-t border-white/[0.06]">
              <button
                type="button"
                onClick={onPlayGta3}
                className="lux-btn-primary flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>Play GTA 3</span>
              </button>
              <button
                type="button"
                onClick={onOpenRandomGame}
                className="lux-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Dices className="w-3.5 h-3.5" />
                <span>Random</span>
              </button>
            </div>
          </div>

          {/* Bento Card 3: Free Modern Cinema */}
          <div className="lg:col-span-5 lux-card rounded-2xl overflow-hidden flex flex-col justify-between group">
            <div className="relative h-52 overflow-hidden bg-[#07080b]">
              <img
                src="/src/assets/images/spotlight_cinema_dark_1797071257263.jpg"
                alt="Dark obsidian cinema screening room"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0b0c0f] via-[#0b0c0f]/50 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5">
                <p className="text-xs text-[#B5B2AA] tabular-nums">
                  Free Cinema · 2008–2023 Releases
                </p>
                <h3 className="text-xl font-semibold text-white mt-0.5">
                  Modern Open &amp; Indie Film
                </h3>
              </div>
            </div>

            <div className="p-5 flex items-center justify-between gap-3 border-t border-white/[0.06]">
              <p className="text-xs text-[#9E9B94] truncate">
                Wing It! (2023) · Charge (2022) · Sprite Fright · SCP: Overlord
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('movies')}
                className="lux-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Film className="w-3.5 h-3.5" />
                <span>Watch Free</span>
              </button>
            </div>
          </div>

          {/* Bento Card 4: Stealth Gateway, AI & Live Room */}
          <div className="lg:col-span-7 lux-card rounded-2xl overflow-hidden flex flex-col justify-between">
            <div className="p-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06]">
              <div>
                <p className="text-xs text-[#84858D]">
                  Gateway · AI · Community
                </p>
                <h3 className="text-xl font-semibold text-[#F5F3EF] mt-0.5">
                  Instant Platforms &amp; Intelligence
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('ai')}
                className="lux-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Open Lux AI</span>
              </button>
            </div>

            <div className="flex-1 grid grid-cols-2 divide-x divide-y divide-white/[0.06]">
              {[
                {
                  title: 'TikTok Feed',
                  sub: 'Full gateway video & explore stream',
                  action: () => onOpenExternalUrl('https://www.tiktok.com/explore', 'TikTok'),
                },
                {
                  title: 'GeForce Now',
                  sub: 'Free remote Windows cloud GPU PC',
                  action: () => onOpenExternalUrl('https://play.geforcenow.com', 'GeForce Now'),
                },
                {
                  title: 'Discord Web',
                  sub: 'Voice channels & servers in tab',
                  action: () => onOpenExternalUrl('https://discord.com/app', 'Discord'),
                },
                {
                  title: 'Live #general Room',
                  sub: 'Real-time community chat & handles',
                  action: () => onNavigateTab('chat'),
                },
              ].map((card) => (
                <button
                  key={card.title}
                  type="button"
                  onClick={card.action}
                  className="group p-5 text-left flex flex-col justify-between gap-2 hover:bg-[var(--lux-surface-hover)] transition-colors duration-150 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#F5F3EF] group-hover:text-white">
                      {card.title}
                    </span>
                    <Globe className="w-3.5 h-3.5 text-[#84858D] group-hover:text-[var(--lux-accent)] transition-colors shrink-0" />
                  </div>
                  <span className="text-xs text-[#84858D] group-hover:text-[#9E9B94] leading-snug">
                    {card.sub}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
