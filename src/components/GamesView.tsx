import { useMemo, useRef, useState } from 'react';
import { Bookmark, ChevronLeft, ChevronRight, Play, Search } from 'lucide-react';
import {
  GAME_CATEGORIES,
  filterCatalogGames,
  type CatalogGame,
  type GameCategory,
} from '../utils/gamesCatalog';
import { GameIcon } from './GameIcon';

interface GamesViewProps {
  games: CatalogGame[];
  pinnedGames?: CatalogGame[];
  bookmarkIds?: string[];
  onPlayGame: (game: CatalogGame) => void;
  onToggleBookmark?: (game: CatalogGame) => void;
}

const CAROUSEL_SLICE_LIMIT = 18;
const PAGE_INCREMENT = 48;

export function GamesView({
  games,
  pinnedGames = [],
  bookmarkIds = [],
  onPlayGame,
  onToggleBookmark,
}: GamesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    GameCategory | 'All' | 'Bookmarked'
  >('All');
  const [expandedCategory, setExpandedCategory] = useState<GameCategory | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_INCREMENT);
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const bookmarkSet = useMemo(() => new Set(bookmarkIds), [bookmarkIds]);

  const filtered = useMemo(
    () => filterCatalogGames(games, searchQuery),
    [games, searchQuery],
  );
  const bookmarkedGames = useMemo(
    () => games.filter((g) => bookmarkSet.has(g.id)),
    [games, bookmarkSet],
  );
  const isSearching = searchQuery.trim().length > 0;

  const groupedByCategory = useMemo(() => {
    const map: Record<GameCategory, CatalogGame[]> = {
      Popular: [],
      'Ports & Retro': [],
      Action: [],
      Adventure: [],
      Arcade: [],
      Puzzle: [],
      Sports: [],
      'Skill & Physics': [],
    };
    for (const g of games) {
      map[g.category].push(g);
    }
    return map;
  }, [games]);

  const scrollRow = (category: string, direction: -1 | 1) => {
    const el = rowRefs.current[category];
    if (!el) return;
    el.scrollBy({
      left: direction * 520,
      behavior: 'smooth',
    });
  };

  const renderGameCard = (game: CatalogGame, fluid = false) => {
    const isBookmarked = bookmarkSet.has(game.id);
    return (
      <article
        key={game.id}
        className={`lux-surface-interactive rounded-xl overflow-hidden flex flex-col justify-between group ${
          fluid ? 'w-full' : 'w-[208px] sm:w-[224px] shrink-0'
        }`}
      >
        <div className="relative z-10">
          <div className="relative overflow-hidden border-b border-white/[0.06] bg-black/50">
            <GameIcon
              title={game.title}
              src={game.coverUrl}
              className="transition-transform duration-300 ease-out group-hover:scale-[1.045]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-65 group-hover:opacity-35 transition-opacity duration-200"
            />
            {onToggleBookmark && (
              <button
                type="button"
                aria-label={
                  isBookmarked
                    ? `Remove bookmark for ${game.title}`
                    : `Bookmark ${game.title}`
                }
                aria-pressed={isBookmarked}
                onClick={() => onToggleBookmark(game)}
                className={`absolute top-2.5 right-2.5 w-7 h-7 rounded-lg flex items-center justify-center border transition-all cursor-pointer ${
                  isBookmarked
                    ? 'bg-[var(--lux-accent)] text-[var(--lux-accent-fg)] border-transparent opacity-100'
                    : 'bg-black/65 text-[#A1A1AA] border-white/10 opacity-75 group-hover:opacity-100 hover:text-white'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
              </button>
            )}
          </div>
          <div className="p-3.5 pb-2">
            <h3 className="text-sm font-semibold text-[#F4F4F6] group-hover:text-white truncate transition-colors">
              {game.title}
            </h3>
            <p className="text-xs text-[#71717A] group-hover:text-[#A1A1AA] truncate mt-0.5 transition-colors">
              {game.category}
              {game.author ? ` · ${game.author}` : ''}
            </p>
          </div>
        </div>

        <div className="relative z-10 px-3.5 pb-3.5 pt-1">
          <button
            type="button"
            onClick={() => onPlayGame(game)}
            aria-label={`Play ${game.title}`}
            className="lux-btn-primary w-full inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-white/50"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>Play</span>
          </button>
        </div>
      </article>
    );
  };

  const visibleCategories = GAME_CATEGORIES.filter((cat) => {
    if (expandedCategory !== null) return expandedCategory === cat;
    if (selectedCategory === 'Bookmarked') return false;
    if (selectedCategory !== 'All') return selectedCategory === cat;
    return true;
  });

  const filterTabs: Array<GameCategory | 'All' | 'Bookmarked'> = [
    'All',
    'Bookmarked',
    ...GAME_CATEGORIES,
  ];

  return (
    <section
      aria-label="Lux Unblocker Games"
      className="lux-enter flex-1 w-full max-w-[1320px] mx-auto px-5 md:px-8 py-7 flex flex-col gap-6"
    >
      {/* Search & Category Controls */}
      <div className="flex flex-col items-center gap-4">
        <div className="lux-search-glow w-full max-w-[540px] rounded-xl px-4 py-2 flex items-center gap-3">
          <Search className="w-4 h-4 text-[#787882] shrink-0" />
          <label htmlFor="games-search-input" className="sr-only">
            Search {games.length.toLocaleString()} games and ports
          </label>
          <input
            id="games-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setVisibleLimit(PAGE_INCREMENT);
            }}
            placeholder={`Search ${games.length.toLocaleString()} games & ports...`}
            className="w-full bg-transparent text-sm text-[#F4F4F6] placeholder:text-[#71717A] focus:outline-none"
          />
        </div>

        {!isSearching && (
          <div
            role="tablist"
            aria-label="Filter game categories"
            className="flex flex-wrap items-center justify-center gap-1.5"
          >
            {filterTabs.map((cat) => {
              const active =
                expandedCategory !== null
                  ? expandedCategory === cat
                  : selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setExpandedCategory(null);
                    setSelectedCategory(cat);
                    setVisibleLimit(PAGE_INCREMENT);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'lux-btn-primary font-semibold'
                      : 'lux-btn-ghost text-[#A1A1AA]'
                  }`}
                >
                  {cat === 'Bookmarked' ? `Bookmarked (${bookmarkedGames.length})` : cat}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Instant Search Results */}
      {isSearching ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#F4F4F6]">
              Results{' '}
              <span className="font-mono-tabular text-sm font-normal text-[#71717A]">
                ({filtered.length.toLocaleString()})
              </span>
            </h2>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="lux-btn-ghost rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
            >
              Clear search
            </button>
          </div>

          {filtered.length === 0 ? (
            <div className="lux-surface rounded-xl p-10 text-center">
              <p className="text-sm text-[#71717A]">
                No games matched &ldquo;{searchQuery}&rdquo;. Try OvO, Slope, Minecraft, or Retro Bowl.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {filtered.slice(0, visibleLimit).map((game) => renderGameCard(game, true))}
              </div>
              {filtered.length > visibleLimit && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((n) => n + PAGE_INCREMENT)}
                    className="lux-btn-ghost rounded-lg px-5 py-2 text-xs font-medium cursor-pointer"
                  >
                    Load more ({filtered.length - visibleLimit} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      ) : selectedCategory === 'Bookmarked' ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#F4F4F6]">
              Bookmarked{' '}
              <span className="font-mono-tabular text-sm font-normal text-[#71717A]">
                ({bookmarkedGames.length})
              </span>
            </h2>
          </div>

          {bookmarkedGames.length === 0 ? (
            <div className="lux-surface rounded-2xl p-10 text-center">
              <p className="text-sm text-[#71717A]">
                No bookmarked games yet. Tap the bookmark icon on any title to save it here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {bookmarkedGames.map((game) => renderGameCard(game, true))}
            </div>
          )}
        </div>
      ) : (
        /* Category Carousels */
        <div className="flex flex-col gap-8">
          {pinnedGames.length > 0 && selectedCategory === 'All' && expandedCategory === null && (
            <div className="flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-semibold tracking-tight text-[#F4F4F6]">
                    Featured
                  </h2>
                  <span className="font-mono-tabular text-xs text-[#71717A]">
                    {pinnedGames.length} pinned
                  </span>
                </div>
              </div>
              <div className="no-scrollbar flex items-stretch gap-4 overflow-x-auto pb-1">
                {pinnedGames.map((game) => renderGameCard(game, false))}
              </div>
            </div>
          )}

          {visibleCategories.map((category) => {
            const categoryGames = groupedByCategory[category];
            if (categoryGames.length === 0) return null;
            const isExpanded =
              expandedCategory === category || selectedCategory === category;
            const visibleGames = isExpanded
              ? categoryGames.slice(0, visibleLimit)
              : categoryGames.slice(0, CAROUSEL_SLICE_LIMIT);

            return (
              <div key={category} className="flex flex-col gap-3.5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <h2 className="text-lg font-semibold tracking-tight text-[#F4F4F6]">
                      {category}
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        if (isExpanded) {
                          setExpandedCategory(null);
                          setSelectedCategory('All');
                        } else {
                          setExpandedCategory(category);
                          setVisibleLimit(PAGE_INCREMENT);
                        }
                      }}
                      className="text-xs font-medium text-[#71717A] hover:text-[#F4F4F6] transition-colors cursor-pointer"
                    >
                      {isExpanded
                        ? 'Show all rows'
                        : `View all ${categoryGames.length}`}
                    </button>
                  </div>

                  {!isExpanded && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => scrollRow(category, -1)}
                        aria-label={`Scroll ${category} left`}
                        className="lux-btn-ghost w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollRow(category, 1)}
                        aria-label={`Scroll ${category} right`}
                        className="lux-btn-ghost w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {isExpanded ? (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                      {visibleGames.map((game) => renderGameCard(game, true))}
                    </div>
                    {categoryGames.length > visibleLimit && (
                      <div className="flex justify-center pt-2">
                        <button
                          type="button"
                          onClick={() => setVisibleLimit((n) => n + PAGE_INCREMENT)}
                          className="lux-btn-ghost rounded-lg px-5 py-2 text-xs font-medium cursor-pointer"
                        >
                          Load more ({categoryGames.length - visibleLimit} remaining)
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div
                    ref={(el) => {
                      rowRefs.current[category] = el;
                    }}
                    className="no-scrollbar flex items-stretch gap-4 overflow-x-auto pb-1"
                  >
                    {visibleGames.map((game) => renderGameCard(game, false))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
