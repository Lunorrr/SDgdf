import React, { useEffect, useState } from 'react';
import { ArrowLeft, Clapperboard, ExternalLink, Film, Play, Search } from 'lucide-react';

interface ArchiveMovieItem {
  id: string;
  title: string;
  year: string;
  runtime: string;
  genre: string;
  description: string;
  posterUrl: string;
}

interface ResolvedStream {
  id: string;
  title: string;
  year: string;
  runtime: string;
  description: string;
  videoUrl: string;
  embedUrl: string;
  posterUrl: string;
}

interface MoviesViewProps {
  onOpenExternalUrl: (url: string, title: string) => void;
}

const FREE_STREAMING_SERVICES = [
  {
    id: 'tubi',
    name: 'Tubi',
    detail: 'Free ad-supported movies & shows',
    url: 'https://tubitv.com/',
  },
  {
    id: 'pluto',
    name: 'Pluto TV',
    detail: 'Live channels & on-demand cinema',
    url: 'https://pluto.tv/',
  },
  {
    id: 'plex',
    name: 'Plex Free',
    detail: 'Thousands of free studio titles',
    url: 'https://watch.plex.tv/',
  },
  {
    id: 'yt-free',
    name: 'YouTube Free',
    detail: 'Official free-with-ads studio films',
    url: 'https://www.youtube.com/feed/storefront?bp=ogUCKAI%3D',
  },
  {
    id: 'archive',
    name: 'Internet Archive',
    detail: 'Public domain cinema catalog',
    url: 'https://archive.org/details/feature_films',
  },
];

export function MoviesView({ onOpenExternalUrl }: MoviesViewProps) {
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [movies, setMovies] = useState<ArchiveMovieItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [selectedStream, setSelectedStream] = useState<ResolvedStream | null>(null);
  const [loadingStream, setLoadingStream] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [useEmbedFallback, setUseEmbedFallback] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingCatalog(true);
    const endpoint = submittedQuery
      ? `/api/movies/catalog?q=${encodeURIComponent(submittedQuery)}`
      : '/api/movies/catalog';

    fetch(endpoint)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; items?: ArchiveMovieItem[] } | null) => {
        if (active && data?.ok && Array.isArray(data.items)) {
          setMovies(data.items);
        }
      })
      .catch(() => {
        // leave current list on transient failure
      })
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });

    return () => {
      active = false;
    };
  }, [submittedQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedQuery(query.trim());
  };

  const handleWatchMovie = async (movie: ArchiveMovieItem) => {
    setLoadingStream(true);
    setStreamError(null);
    setUseEmbedFallback(false);

    try {
      const res = await fetch(`/api/movies/stream?id=${encodeURIComponent(movie.id)}`);
      const data = (await res.json().catch(() => null)) as
        | (ResolvedStream & { ok?: boolean; error?: string })
        | null;

      if (!res.ok || !data?.ok) {
        setStreamError(data?.error || 'Unable to load stream metadata.');
        return;
      }

      setSelectedStream(data);
      if (!data.videoUrl) {
        setUseEmbedFallback(true);
      }
    } catch {
      setStreamError('Unable to reach cinema resolver.');
    } finally {
      setLoadingStream(false);
    }
  };

  return (
    <section
      aria-label="Lux Free Movies"
      className="lux-enter flex-1 w-full max-w-[1240px] mx-auto px-5 md:px-8 py-8 flex flex-col gap-8"
    >
      {/* Active Movie Theater */}
      {selectedStream ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedStream(null);
                setStreamError(null);
              }}
              className="lux-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Movies</span>
            </button>

            <div className="flex items-center gap-2">
              {selectedStream.videoUrl && (
                <button
                  type="button"
                  onClick={() => setUseEmbedFallback((prev) => !prev)}
                  className="lux-btn-ghost rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
                >
                  {useEmbedFallback ? 'Switch to Direct Video' : 'Switch to Archive Player'}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onOpenExternalUrl(
                    `https://archive.org/details/${selectedStream.id}`,
                    selectedStream.title,
                  )
                }
                className="lux-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Page</span>
              </button>
            </div>
          </div>

          <div className="lux-card rounded-xl overflow-hidden bg-black aspect-video w-full">
            {useEmbedFallback || !selectedStream.videoUrl ? (
              <iframe
                src={selectedStream.embedUrl}
                title={selectedStream.title}
                allowFullScreen
                className="w-full h-full border-0 block"
              />
            ) : (
              <video
                key={selectedStream.videoUrl}
                src={selectedStream.videoUrl}
                poster={selectedStream.posterUrl}
                controls
                autoPlay
                playsInline
                onError={() => setUseEmbedFallback(true)}
                className="w-full h-full bg-black"
              />
            )}
          </div>

          <div className="lux-card rounded-xl p-5 flex flex-col gap-1.5">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h2 className="text-xl font-semibold text-[#F4F4F6]">
                {selectedStream.title}
              </h2>
              {selectedStream.year && (
                <span className="font-mono-tabular text-xs text-[#787882]">
                  {selectedStream.year}
                </span>
              )}
              {selectedStream.runtime && (
                <span className="font-mono-tabular text-xs text-[#787882]">
                  · {selectedStream.runtime}
                </span>
              )}
            </div>
            {selectedStream.description && (
              <p className="text-xs text-[#A1A1AA] leading-relaxed max-w-3xl">
                {selectedStream.description}
              </p>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Header & Search */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-[#F4F4F6]">
                Free Cinema
              </h2>
              <p className="text-xs text-[#787882] mt-1">
                Stream modern open-source &amp; indie films directly inside Lux, or launch free ad-supported platforms.
              </p>
            </div>

            <form
              onSubmit={handleSearch}
              className="lux-search-glow w-full sm:w-[340px] rounded-lg px-3 py-1.5 flex items-center gap-2"
            >
              <Search className="w-4 h-4 text-[#787882] shrink-0" />
              <label htmlFor="movies-search-input" className="sr-only">
                Search free movies
              </label>
              <input
                id="movies-search-input"
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (!e.target.value.trim() && submittedQuery) {
                    setSubmittedQuery('');
                  }
                }}
                placeholder="Search Charge, Sprite Fright, SCP, Sintel..."
                className="w-full bg-transparent text-xs sm:text-sm text-[#F4F4F6] placeholder:text-[#787882] focus:outline-none"
              />
              <button
                type="submit"
                className="lux-btn-primary rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer shrink-0"
              >
                Search
              </button>
            </form>
          </div>

          {streamError && (
            <div role="alert" className="lux-card rounded-xl px-4 py-3 text-xs text-red-400">
              {streamError}
            </div>
          )}

          {/* Legal Free Streaming Platforms Strip */}
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-medium text-[#787882] tracking-wide">
              Free Ad-Supported Streaming Platforms
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {FREE_STREAMING_SERVICES.map((svc) => (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => onOpenExternalUrl(svc.url, svc.name)}
                  className="lux-surface-interactive rounded-xl p-3.5 text-left flex flex-col justify-between gap-2 cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#F4F4F6] group-hover:text-white">
                      {svc.name}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#787882] group-hover:text-[var(--lux-accent)] transition-colors shrink-0" />
                  </div>
                  <p className="text-[11px] text-[#787882] leading-snug">
                    {svc.detail}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Direct Play Public Domain Library */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clapperboard className="w-4 h-4 text-[#A1A1AA]" />
                <h3 className="text-sm font-semibold text-[#F4F4F6]">
                  {submittedQuery
                    ? `Results for "${submittedQuery}"`
                    : 'Direct In-App Cinema'}
                </h3>
              </div>
              {submittedQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSubmittedQuery('');
                  }}
                  className="text-xs text-[#787882] hover:text-[#F4F4F6] cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>

            {loadingCatalog ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="lux-surface rounded-xl h-64 animate-pulse"
                  />
                ))}
              </div>
            ) : movies.length === 0 ? (
              <div className="lux-surface rounded-xl p-10 text-center">
                <p className="text-sm text-[#787882]">
                  No films matched &ldquo;{submittedQuery}&rdquo;. Try Charge, Sprite Fright, SCP Overlord, or Sintel.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {movies.map((movie) => (
                  <article
                    key={movie.id}
                    className="lux-surface-interactive rounded-xl overflow-hidden flex flex-col justify-between group"
                  >
                    <div>
                      <div className="relative aspect-[16/10] bg-black/60 border-b border-white/[0.06] overflow-hidden flex items-center justify-center">
                        <Film className="w-7 h-7 text-white/15" />
                        <img
                          src={movie.posterUrl}
                          alt={movie.title}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          onError={(ev) => {
                            ev.currentTarget.style.display = 'none';
                          }}
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-3.5 pb-2">
                        <h4 className="text-sm font-semibold text-[#F4F4F6] truncate">
                          {movie.title}
                        </h4>
                        <p className="text-xs text-[#787882] truncate mt-0.5 font-mono-tabular">
                          {movie.year} · {movie.genre}
                        </p>
                        <p className="text-xs text-[#A1A1AA] line-clamp-2 mt-2 leading-relaxed">
                          {movie.description}
                        </p>
                      </div>
                    </div>

                    <div className="p-3.5 pt-2">
                      <button
                        type="button"
                        disabled={loadingStream}
                        onClick={() => void handleWatchMovie(movie)}
                        className="lux-btn-primary w-full inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>{loadingStream ? 'Loading...' : 'Watch Free'}</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
