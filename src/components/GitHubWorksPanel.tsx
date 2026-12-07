"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, ExternalLink, Star } from "lucide-react";
import { motion } from "motion/react";
import type {
  GitHubContributionDay,
  GitHubRepoSummary,
  GitHubTelemetryResponse,
} from "@/app/api/github/route";
import { PORTFOLIO_PROFILE } from "@/data/portfolio";
import { useNearViewport } from "@/lib/devicePerf";

type HeatmapSurface = "light" | "dark";

const COBALT_RAMPS: Record<
  HeatmapSurface,
  readonly [string, string, string, string, string]
> = {
  light: ["#E5E9F0", "#B9CDFF", "#7098FF", "#285DFF", "#0038FF"],
  dark: ["#151A26", "#0E2973", "#0B41CC", "#2363FF", "#6DA4FF"],
};

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Svelte: "#ff3e00",
  Python: "#3572a5",
  "C#": "#178600",
  Go: "#00add8",
  Dart: "#00b4ab",
  Kotlin: "#a97bff",
  Swift: "#f05138",
  Java: "#b07219",
  PHP: "#4f5d95",
  Ruby: "#701516",
  Vue: "#41b883",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Rust: "#dea584",
  Shell: "#89e051",
};

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// Client-side request deduplication & 10-minute session cache (prevents duplicate /api/github calls across routes)
const GITHUB_CACHE_TTL_MS = 10 * 60 * 1000;
let cachedTelemetry: {
  username: string;
  fetchedAtMs: number;
  data: GitHubTelemetryResponse;
} | null = null;
let inFlightTelemetry: {
  username: string;
  promise: Promise<GitHubTelemetryResponse | null>;
} | null = null;

function getFreshCachedTelemetry(
  username: string
): GitHubTelemetryResponse | null {
  if (
    cachedTelemetry &&
    cachedTelemetry.username === username &&
    Date.now() - cachedTelemetry.fetchedAtMs < GITHUB_CACHE_TTL_MS
  ) {
    return cachedTelemetry.data;
  }
  return null;
}

function fetchGitHubTelemetryDeduped(
  username: string
): Promise<GitHubTelemetryResponse | null> {
  const fresh = getFreshCachedTelemetry(username);
  if (fresh) return Promise.resolve(fresh);

  if (inFlightTelemetry && inFlightTelemetry.username === username) {
    return inFlightTelemetry.promise;
  }

  const promise = fetch(`/api/github?username=${encodeURIComponent(username)}`)
    .then((res) =>
      res.ok ? (res.json() as Promise<GitHubTelemetryResponse>) : null
    )
    .then((payload) => {
      if (payload) {
        cachedTelemetry = {
          username,
          fetchedAtMs: Date.now(),
          data: payload,
        };
      }
      return payload;
    })
    .catch(() => null)
    .finally(() => {
      if (inFlightTelemetry?.promise === promise) {
        inFlightTelemetry = null;
      }
    });

  inFlightTelemetry = { username, promise };
  return promise;
}

function formatIsoDate(iso: string): string {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (
    !Number.isFinite(year) ||
    monthIdx < 0 ||
    monthIdx > 11 ||
    !Number.isFinite(day)
  ) {
    return iso;
  }
  return `${MONTH_SHORT[monthIdx]} ${day}, ${year}`;
}

interface CalendarGrid {
  weeks: Array<Array<GitHubContributionDay | null>>;
  monthLabels: Array<{ label: string; col: number }>;
}

function buildCalendarGrid(days: GitHubContributionDay[]): CalendarGrid {
  if (days.length === 0) {
    return { weeks: [], monthLabels: [] };
  }

  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const firstDate = new Date(`${sorted[0].date}T00:00:00Z`);
  const leadingPad = Number.isNaN(firstDate.getTime())
    ? 0
    : firstDate.getUTCDay();

  const padded: Array<GitHubContributionDay | null> = [
    ...Array.from({ length: leadingPad }, () => null),
    ...sorted,
  ];

  const weeks: Array<Array<GitHubContributionDay | null>> = [];
  for (let i = 0; i < padded.length; i += 7) {
    const slice = padded.slice(i, i + 7);
    while (slice.length < 7) slice.push(null);
    weeks.push(slice);
  }

  const monthLabels: Array<{ label: string; col: number }> = [];
  let prevMonth = -1;

  weeks.forEach((week, col) => {
    const firstValid = week.find((d): d is GitHubContributionDay => d !== null);
    if (!firstValid) return;
    const monthNum = Number(firstValid.date.slice(5, 7)) - 1;
    if (monthNum !== prevMonth && monthNum >= 0 && monthNum < 12) {
      const lastLabel = monthLabels[monthLabels.length - 1];
      if (!lastLabel || col - lastLabel.col >= 3) {
        monthLabels.push({ label: MONTH_SHORT[monthNum], col });
      } else if (col <= 2) {
        monthLabels[monthLabels.length - 1] = {
          label: MONTH_SHORT[monthNum],
          col,
        };
      }
      prevMonth = monthNum;
    }
  });

  return { weeks, monthLabels };
}

function GitHubIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.07.78 2.15 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

/**
 * Memoized Contribution Heatmap: isolates hover & surface state so hovering across
 * 371 SVG day cells never re-renders the repository list below.
 */
const GitHubHeatmapCard = memo(function GitHubHeatmapCard({
  loading,
  username,
  profileUrl,
  totalContributions,
  longestStreak,
  contributions,
}: {
  loading: boolean;
  username: string;
  profileUrl: string;
  totalContributions: number;
  longestStreak: number;
  contributions: GitHubContributionDay[];
}) {
  const [surface, setSurface] = useState<HeatmapSurface>("light");
  const [hoveredDay, setHoveredDay] = useState<GitHubContributionDay | null>(
    null
  );
  const scrollWrapRef = useRef<HTMLDivElement>(null);

  const calendar = useMemo(
    () => buildCalendarGrid(contributions),
    [contributions]
  );

  useEffect(() => {
    const el = scrollWrapRef.current;
    if (!el || calendar.weeks.length === 0) return;
    if (el.scrollWidth > el.clientWidth + 4) {
      el.scrollLeft = el.scrollWidth - el.clientWidth;
    }
  }, [calendar.weeks.length]);

  const colors = COBALT_RAMPS[surface];
  const isLight = surface === "light";
  const cellSize = 11;
  const cellGap = 3.5;
  const step = cellSize + cellGap;
  const leftAxisW = 34;
  const topAxisH = 20;
  const colCount = Math.max(calendar.weeks.length, 53);
  const svgW = leftAxisW + colCount * step;
  const svgH = topAxisH + 7 * step + 2;

  return (
    <div
      className={`reveal-up min-w-0 overflow-hidden rounded-2xl border p-4 transition-colors duration-300 sm:p-5 ${
        isLight
          ? "border-black/12 bg-white/80 text-[#0D0E12] shadow-[0_14px_34px_-18px_rgba(13,14,18,0.1)]"
          : "border-black/20 bg-[#0B0E14] text-[#E6EDF3] shadow-[0_20px_48px_-18px_rgba(6,8,16,0.36)]"
      }`}
    >
      {/* Compact Header */}
      <div
        className={`mb-3.5 flex flex-wrap items-center justify-between gap-2.5 border-b pb-3 ${
          isLight ? "border-black/10" : "border-white/10"
        }`}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[10.5px] tracking-[0.14em] uppercase">
          <a
            href={profileUrl}
            target="_blank"
            rel="noreferrer"
            className={`group inline-flex items-center gap-1.5 font-semibold transition-colors ${
              isLight
                ? "text-[#0D0E12] hover:text-[#0038FF]"
                : "text-white hover:text-[#6DA4FF]"
            }`}
          >
            <GitHubIcon
              className={`h-3.5 w-3.5 ${isLight ? "text-[#0038FF]" : "text-white/90"}`}
            />
            <span>@{username}</span>
            <ArrowUpRight className="h-3 w-3 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
          </a>
          <span
            className={isLight ? "text-black/20" : "text-white/20"}
            aria-hidden="true"
          >
            /
          </span>
          <span className={isLight ? "text-[#505562]" : "text-white/60"}>
            {loading
              ? "SYNCING..."
              : `${totalContributions.toLocaleString("en-US")} CONTRIBUTIONS`}
          </span>
          {!loading && longestStreak > 0 && (
            <span
              className={`hidden sm:inline ${isLight ? "text-[#505562]" : "text-white/50"}`}
            >
              · {longestStreak}D STREAK
            </span>
          )}
        </div>

        <div
          role="group"
          aria-label="Contribution graph surface mode"
          className={`inline-flex items-center rounded-lg border p-0.5 font-mono text-[9px] tracking-[0.14em] uppercase ${
            isLight
              ? "border-black/12 bg-[#ECEEF0]/85"
              : "border-white/12 bg-white/[0.04]"
          }`}
        >
          <button
            type="button"
            onClick={() => setSurface("light")}
            className={`rounded-md px-2 py-0.5 transition-colors ${
              isLight
                ? "bg-[#0038FF] font-semibold text-white"
                : "text-white/55 hover:text-white"
            }`}
          >
            LIGHT
          </button>
          <button
            type="button"
            onClick={() => setSurface("dark")}
            className={`rounded-md px-2 py-0.5 transition-colors ${
              !isLight
                ? "bg-[#0038FF] font-semibold text-white"
                : "text-[#505562] hover:text-[#0D0E12]"
            }`}
          >
            DARK
          </button>
        </div>
      </div>

      {/* 53-Week SVG Matrix */}
      <div
        ref={scrollWrapRef}
        className="no-scrollbar w-full overflow-x-auto pb-1"
      >
        {loading ? (
          <div
            aria-label="Loading GitHub contribution heatmap"
            className={`h-[132px] min-w-[660px] animate-pulse rounded-xl ${
              isLight ? "bg-black/[0.05]" : "bg-white/[0.04]"
            }`}
          />
        ) : calendar.weeks.length > 0 ? (
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            role="img"
            aria-label={`GitHub contribution graph for ${username} showing ${totalContributions} contributions in the last year`}
            className="block h-auto w-full min-w-[680px]"
            onMouseLeave={() => setHoveredDay(null)}
          >
            {calendar.monthLabels.map((m) => (
              <text
                key={`${m.label}-${m.col}`}
                x={leftAxisW + m.col * step}
                y={12}
                fill={isLight ? "#505562" : "#8B949E"}
                fontSize="10"
                fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
              >
                {m.label}
              </text>
            ))}

            {[
              { label: "Mon", row: 1 },
              { label: "Wed", row: 3 },
              { label: "Fri", row: 5 },
            ].map((d) => (
              <text
                key={d.label}
                x={0}
                y={topAxisH + d.row * step + 9}
                fill={isLight ? "#505562" : "#8B949E"}
                fontSize="10"
                fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
              >
                {d.label}
              </text>
            ))}

            {calendar.weeks.map((week, col) =>
              week.map((day, row) => {
                if (!day) return null;
                const isActive = hoveredDay?.date === day.date;
                return (
                  <rect
                    key={day.date}
                    x={leftAxisW + col * step}
                    y={topAxisH + row * step}
                    width={cellSize}
                    height={cellSize}
                    rx={2.4}
                    ry={2.4}
                    fill={colors[day.level]}
                    stroke={
                      isActive
                        ? isLight
                          ? "#0D0E12"
                          : "#ffffff"
                        : isLight
                          ? day.level === 0
                            ? "rgba(13,14,18,0.06)"
                            : "rgba(0,56,255,0.14)"
                          : day.level === 0
                            ? "rgba(255,255,255,0.04)"
                            : "rgba(255,255,255,0.08)"
                    }
                    strokeWidth={isActive ? 1.25 : 0.6}
                    className="cursor-pointer transition-opacity duration-150 hover:opacity-85"
                    onMouseEnter={() => setHoveredDay(day)}
                    onClick={() => setHoveredDay(day)}
                  >
                    <title>{`${formatIsoDate(day.date)}: ${day.count} ${
                      day.count === 1 ? "contribution" : "contributions"
                    }`}</title>
                  </rect>
                );
              })
            )}
          </svg>
        ) : (
          <div
            className={`flex h-[110px] items-center justify-center rounded-xl border font-mono text-xs ${
              isLight
                ? "border-black/10 text-[#505562]"
                : "border-white/10 text-white/55"
            }`}
          >
            github.com/{username}
          </div>
        )}
      </div>

      {/* Minimal Footer Readout + Legend */}
      <div
        className={`mt-2.5 flex items-center justify-between gap-2 border-t pt-2.5 font-mono text-[9.5px] tracking-[0.14em] uppercase ${
          isLight
            ? "border-black/10 text-[#505562]"
            : "border-white/8 text-[#8B949E]"
        }`}
      >
        <span className="min-w-0 truncate">
          {hoveredDay ? (
            <span className={isLight ? "text-[#0D0E12]" : "text-white"}>
              {formatIsoDate(hoveredDay.date)} —{" "}
              <strong className={isLight ? "text-[#0038FF]" : "text-[#6da4ff]"}>
                {hoveredDay.count}
              </strong>
            </span>
          ) : (
            <span>LAST 12 MONTHS</span>
          )}
        </span>

        <div className="inline-flex shrink-0 items-center gap-1.5">
          <span>LESS</span>
          {colors.map((hex, idx) => (
            <span
              key={hex}
              className={`inline-block h-2.5 w-2.5 rounded-[2.5px] border ${
                isLight ? "border-black/10" : "border-white/10"
              }`}
              style={{ backgroundColor: hex }}
              aria-label={`Intensity level ${idx}`}
            />
          ))}
          <span>MORE</span>
        </div>
      </div>
    </div>
  );
});

export function GitHubWorksPanel({ embedded = false }: { embedded?: boolean }) {
  const defaultUsername = PORTFOLIO_PROFILE.githubUsername;
  const [data, setData] = useState<GitHubTelemetryResponse | null>(() =>
    getFreshCachedTelemetry(defaultUsername)
  );
  const [loading, setLoading] = useState<boolean>(
    () => !getFreshCachedTelemetry(defaultUsername)
  );
  const [selectedLang, setSelectedLang] = useState<string>("ALL");
  const panelRef = useRef<HTMLDivElement>(null);
  const isNearPanel = useNearViewport(panelRef, "650px 0px");

  useEffect(() => {
    if (!isNearPanel || data) return;
    let active = true;
    fetchGitHubTelemetryDeduped(defaultUsername)
      .then((payload) => {
        if (!active) return;
        if (payload) setData(payload);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isNearPanel, data, defaultUsername]);

  const languages = useMemo(() => {
    if (!data?.repos) return [];
    const set = new Set<string>();
    data.repos.forEach((r) => {
      if (r.language) set.add(r.language);
    });
    return Array.from(set);
  }, [data?.repos]);

  const filteredRepos: GitHubRepoSummary[] = useMemo(() => {
    const repos = data?.repos ?? [];
    if (selectedLang === "ALL") return repos;
    return repos.filter((r) => r.language === selectedLang);
  }, [data?.repos, selectedLang]);

  const username = data?.username ?? defaultUsername;
  const profileUrl = data?.profileUrl ?? `https://github.com/${defaultUsername}`;

  return (
    <div
      ref={panelRef}
      id="github-works"
      className={
        embedded
          ? "pt-1"
          : "mt-16 border-t border-black/12 pt-12 sm:mt-20 sm:pt-16"
      }
    >
      {!embedded && (
        <div className="reveal-up mb-6 sm:mb-8">
          <p className="font-mono text-[10px] tracking-[0.22em] text-[#0038FF] uppercase sm:text-[11px]">
            GITHUB / @{username.toUpperCase()}
          </p>
          <h3 className="mt-2 font-display text-[clamp(1.15rem,3.6vw,2.35rem)] leading-[1.04] font-extrabold tracking-tight text-[#0D0E12] uppercase">
            OPEN-SOURCE <span className="text-[#0038FF]">REPOSITORIES</span>
          </h3>
        </div>
      )}

      {/* Isolated Memoized Contribution Heatmap */}
      <GitHubHeatmapCard
        loading={loading}
        username={username}
        profileUrl={profileUrl}
        totalContributions={data?.totalContributions ?? 0}
        longestStreak={data?.longestStreak ?? 0}
        contributions={data?.contributions ?? []}
      />

      {/* Compact seyi.dev-style Flat Hairline Repository Index */}
      <div className="mt-8 sm:mt-10">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
          <p className="font-mono text-[10px] tracking-[0.2em] text-[#505562] uppercase">
            REPOSITORIES{data ? ` (${data.publicReposCount})` : ""}
          </p>

          <div className="flex flex-wrap items-center gap-1.5">
            {languages.length > 1 && (data?.repos.length ?? 0) > 4 && (
              <div className="flex flex-wrap items-center gap-1 font-mono text-[9.5px] tracking-[0.12em] uppercase">
                {["ALL", ...languages].map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setSelectedLang(lang)}
                    className={`rounded-md border px-2 py-0.5 transition-colors ${
                      selectedLang === lang
                        ? "border-[#0038FF] bg-[#0038FF] text-white"
                        : "border-black/12 bg-white/70 text-[#454A57] hover:border-[#0038FF] hover:text-[#0038FF]"
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div className="divide-y divide-black/10 border-y border-black/12">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-[58px] animate-pulse bg-white/30"
              />
            ))}
          </div>
        ) : filteredRepos.length > 0 ? (
          <div className="grid grid-cols-1 border-y border-black/12 md:grid-cols-2 md:gap-x-10">
            {filteredRepos.map((repo, idx) => {
              const langColor = repo.language
                ? LANGUAGE_COLORS[repo.language] ?? "#0038FF"
                : "#8B949E";

              return (
                <motion.div
                  key={repo.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{
                    duration: 1.8,
                    delay: Math.min(idx * 0.14, 0.7),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="group flex min-w-0 items-center justify-between gap-4 border-b border-black/10 py-3.5 transition-colors last:border-b-0 hover:bg-white/35 md:[&:nth-last-child(2):nth-child(odd)]:border-b-0"
                >
                  <div className="min-w-0 flex-1">
                    <a
                      href={repo.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate font-display text-[15px] font-extrabold tracking-tight text-[#0D0E12] transition-colors group-hover:text-[#0038FF]"
                    >
                      {repo.name}
                    </a>
                    {repo.description && (
                      <p className="mt-0.5 truncate text-xs text-[#505562]">
                        {repo.description}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-3 font-mono text-[10px] tracking-[0.1em] text-[#505562]">
                    {repo.language && (
                      <span className="hidden items-center gap-1.5 sm:inline-flex">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: langColor }}
                          aria-hidden="true"
                        />
                        <span>{repo.language}</span>
                      </span>
                    )}

                    {repo.stars > 0 && (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Star className="h-3 w-3" />
                        {repo.stars}
                      </span>
                    )}

                    {repo.homepage ? (
                      <a
                        href={repo.homepage}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open live demo for ${repo.name}`}
                        className="inline-flex items-center gap-0.5 font-semibold text-[#0038FF] uppercase hover:underline"
                      >
                        <span>LIVE</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <a
                        href={repo.htmlUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${repo.name} on GitHub`}
                        className="text-[#0D0E12] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0038FF]"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <div className="border-y border-black/12 py-5 font-mono text-xs text-[#505562]">
            <a
              href={profileUrl}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[#0038FF] hover:underline"
            >
              github.com/{username} ↗
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
