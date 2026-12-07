import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { LazyGitHubWorksPanel } from "./LazyHeavyModules";

const ARCHIVE_LINKS = [
  {
    num: "01",
    href: "/works",
    title: "SELECTED WORKS & 3D LAB",
    meta: "CASE STUDIES · WEBGPU · LIDAR",
  },
  {
    num: "02",
    href: "/gallery",
    title: "PHOTO GALLERY",
    meta: "EDITORIAL BENTO ARCHIVE",
  },
] as const;

export function HomeGitHubHubSection() {
  return (
    <section
      id="github"
      className="deferred-section relative border-b border-black/15 px-3 py-16 min-[380px]:px-4 sm:px-8 sm:py-24 lg:px-12 lg:py-28"
      aria-labelledby="github-hub-heading"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Quiet Section Header */}
        <div className="mb-8 sm:mb-10">
          <div data-anim="mask-group" className="min-w-0">
            <p className="reveal-up font-mono text-[10px] tracking-[0.22em] text-[#0038FF] uppercase sm:text-[11px]">
              04 / WORK &amp; CODE
            </p>
            <h2
              id="github-hub-heading"
              className="mt-2 font-display text-[clamp(1.55rem,6vw,3.75rem)] leading-[0.98] font-extrabold tracking-tight text-[#0D0E12] uppercase"
            >
              <span className="mask-line block">
                ARCHIVES <span className="text-[#0038FF]">&amp; GITHUB</span>
              </span>
            </h2>
          </div>
        </div>

        {/* seyi.dev-style Oversized Flat Hairline Archive Links (zero card bloat) */}
        <div
          data-anim="slide-group"
          className="mb-12 divide-y divide-black/15 border-y border-black/15 sm:mb-14"
        >
          {ARCHIVE_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="slide-row group flex flex-col justify-between gap-2 py-6 transition-colors hover:bg-white/35 sm:flex-row sm:items-center sm:gap-6 sm:py-8"
            >
              <div className="flex min-w-0 items-baseline gap-4 sm:gap-6">
                <span className="font-mono text-xs font-semibold tracking-[0.16em] text-[#0038FF]">
                  {item.num}
                </span>
                <span className="font-display text-[clamp(1.2rem,3.6vw,2.65rem)] leading-[1.02] font-extrabold tracking-tight text-[#0D0E12] uppercase transition-colors group-hover:text-[#0038FF]">
                  {item.title}
                </span>
              </div>

              <div className="flex shrink-0 items-center justify-between gap-4 pl-8 sm:justify-end sm:pl-0">
                <span className="font-mono text-[10px] tracking-[0.16em] text-[#505562] uppercase">
                  {item.meta}
                </span>
                <ArrowUpRight className="h-5 w-5 shrink-0 text-[#0D0E12] transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-[#0038FF]" />
              </div>
            </Link>
          ))}
        </div>

        {/* Live GitHub Contributions & Compact Public Repos */}
        <LazyGitHubWorksPanel embedded />
      </div>
    </section>
  );
}
