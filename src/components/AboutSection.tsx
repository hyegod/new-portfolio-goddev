import {
  ABOUT_STATS,
  EXPERIENCE,
  PORTFOLIO_PROFILE,
} from "@/data/portfolio";
import { SpraySignature } from "./SprayArtworks";

export function AboutSection() {
  return (
    <section
      id="about"
      className="deferred-section relative overflow-hidden border-b border-black/15 px-3 py-16 min-[380px]:px-4 sm:px-8 sm:py-24 lg:px-12 lg:py-28"
      aria-labelledby="about-heading"
    >
      <div className="mx-auto max-w-[1440px]">
        <p className="reveal-up mb-6 font-mono text-[10px] tracking-[0.22em] text-[#0038FF] uppercase sm:mb-8 sm:text-[11px]">
          01 / ABOUT
        </p>

        {/* Oversized Editorial Statement + Compact Profile Card + Cobalt Spray Signature */}
        <div className="relative pb-8 sm:pb-12">
          <div className="grid min-w-0 gap-6 sm:gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:items-start">
            <div
              data-anim="mask-group"
              className="min-w-0 font-display text-[clamp(1.38rem,4.8vw,4.55rem)] leading-[0.96] font-extrabold tracking-[-0.035em] text-[#0D0E12] uppercase sm:leading-[0.94]"
            >
              <h2 id="about-heading">
                <span className="mask-line block">ENGINEER</span>
                <span className="mask-line block">REAL STRUCTURES</span>
              </h2>
            </div>

            <div className="reveal-up glass-vellum min-w-0 space-y-2.5 rounded-2xl border-l-2 border-l-[#0038FF] p-4 sm:p-6 lg:mt-2">
              <p className="text-[14px] font-semibold leading-snug text-[#0D0E12] sm:text-[15px]">
                {PORTFOLIO_PROFILE.fullName} — Civil Engineering at Bosowa
                University &amp; Full-Stack Developer.
              </p>
              <p className="text-[13px] leading-relaxed text-[#454A57] sm:text-sm">
                Seismic structures, BIM workflows, full-stack web &amp; mobile,
                and interactive 3D — plus music &amp; photography off the clock.
              </p>
            </div>
          </div>

          <div
            data-anim="mask-group"
            className="relative mt-4 min-w-0 font-display text-[clamp(1.38rem,4.8vw,4.55rem)] leading-[0.96] font-extrabold tracking-[-0.035em] text-[#0D0E12] uppercase sm:mt-2 sm:leading-[0.94]"
          >
            <p className="relative z-10">
              <span className="mask-line block">AND WRITE SOFTWARE</span>
              <span className="mask-line block">FULL OF</span>
              <span className="mask-line block">
                &ldquo;PRECISION&rdquo; AND &ldquo;DEPTH&rdquo;.
              </span>
            </p>

            {/* Sweeping Electric Cobalt Spray Signature — draws across on scroll */}
            <div className="anim-spray-draw pointer-events-none absolute right-0 -bottom-5 z-0 w-[85%] max-w-[640px] opacity-95 sm:-bottom-10">
              <SpraySignature className="w-full" />
            </div>
          </div>
        </div>

        {/* Open Cardless Architectural Telemetry Strip */}
        <div
          data-anim="stagger-group"
          className="mt-8 grid grid-cols-2 border-y border-black/15 sm:mt-10 lg:grid-cols-4"
        >
          {ABOUT_STATS.map((stat, idx) => (
            <div
              key={stat.label}
              className={`stagger-item min-w-0 py-4 sm:py-6 ${
                idx < 2 ? "border-b border-black/12 lg:border-b-0" : ""
              } ${
                idx % 2 === 1
                  ? "border-l border-black/12 pl-4 sm:pl-6"
                  : "pr-4 sm:pr-6"
              } ${
                idx === 0
                  ? "lg:border-l-0 lg:pl-0 lg:pr-8"
                  : idx === ABOUT_STATS.length - 1
                    ? "lg:border-l lg:border-black/12 lg:pl-8 lg:pr-0"
                    : "lg:border-l lg:border-black/12 lg:px-8"
              }`}
            >
              <p className="font-mono text-[9.5px] tracking-[0.18em] text-[#505562] uppercase">
                {stat.label}
              </p>
              <p className="mt-1.5 font-display text-base font-extrabold tracking-tight text-[#0038FF] sm:text-xl xl:text-[1.4rem]">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Minimalist Scannable Experience Ledger (seyi.dev-style flat hairline rows) */}
        <div className="mt-10 sm:mt-12">
          <p className="reveal-up mb-4 font-mono text-[10px] tracking-[0.22em] text-[#505562] uppercase">
            TIMELINE
          </p>
          <div
            data-anim="slide-group"
            className="divide-y divide-black/12 border-y border-black/12"
          >
            {EXPERIENCE.map((exp) => (
              <div
                key={exp.period}
                className="slide-row grid min-w-0 gap-1 py-3.5 transition-colors hover:bg-white/35 sm:grid-cols-[150px_minmax(0,1fr)_auto] sm:items-baseline sm:gap-6 sm:py-4"
              >
                <span className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#0038FF]">
                  {exp.period}
                </span>
                <p className="min-w-0 font-display text-sm font-extrabold tracking-tight text-[#0D0E12] uppercase sm:text-base">
                  {exp.role}
                </p>
                <p className="font-mono text-[10px] tracking-[0.14em] text-[#505562] uppercase sm:text-right sm:text-[11px]">
                  {exp.company}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
