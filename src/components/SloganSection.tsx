"use client";

import { useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import { useIdlePrewarm } from "@/lib/devicePerf";
import { LazySpringChoreographyShowcase } from "./VgpuShowcases";

export function SloganSection() {
  const sectionRef = useRef<HTMLElement>(null);
  // Pre-warm quietly during post-LCP idle (or 1200px ahead on fast scroll) so 262K shader compile
  // & buffer setup finish off-screen while the GPU loop stays paused at 0% until visible.
  const shouldMountSpring = useIdlePrewarm(sectionRef, "1200px 0px", 2400);

  return (
    <section
      id="slogan"
      ref={sectionRef}
      className="relative overflow-hidden border-b border-black/25 bg-[#06070C] px-3 py-20 text-white min-[380px]:px-4 sm:px-8 sm:py-28 lg:px-12 lg:py-32"
      aria-labelledby="slogan-heading"
    >
      {/* Live 262K GPU Particle Spring Choreography Backdrop (pre-warmed ahead of arrival + auto-pauses off-screen) */}
      <div className="absolute inset-0 z-0">
        {shouldMountSpring && <LazySpringChoreographyShowcase showControls />}
      </div>

      {/* Subtle Edge Contrast Vignette so Typography & Card Stay Crisp Without Blocking Pointer Interaction */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(ellipse_at_20%_50%,rgba(6,7,12,0.74)_0%,rgba(6,7,12,0.18)_52%,rgba(6,7,12,0.52)_100%)]"
      />

      <div className="pointer-events-none relative z-10 mx-auto max-w-[1440px]">
        <div className="relative flex min-h-[380px] flex-col justify-center py-6 sm:min-h-[520px] sm:py-8">
          <div className="grid min-w-0 items-end gap-8 sm:gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)]">
            <div data-anim="mask-group" className="min-w-0">
              <p className="reveal-up mb-3 font-mono text-[10px] tracking-[0.22em] text-[#6EA6FF] uppercase sm:mb-4 sm:text-[11px]">
                02 / SLOGAN
              </p>
              <h2
                id="slogan-heading"
                className="font-display text-[clamp(1.9rem,6.8vw,6.2rem)] leading-[0.9] font-extrabold tracking-[-0.04em] text-white uppercase [text-shadow:0_10px_32px_rgba(0,0,0,0.65)] sm:leading-[0.88]"
              >
                <span className="block">
                  <span className="slogan-word-left mask-line inline-block">
                    ENDLESS
                  </span>
                </span>
                <span className="block">
                  <span className="slogan-word-right mask-line inline-block text-white/95">
                    NO LIMIT
                  </span>
                </span>
              </h2>
            </div>

            {/* Compact Frosted Obsidian Glass Card */}
            <div className="slogan-glass-float pointer-events-auto min-w-0 lg:mb-4">
              <div className="reveal-up glass-obsidian space-y-3 rounded-2xl border-l-2 border-l-[#3B82F6] p-5 text-white sm:p-6">
                <p className="text-base font-bold tracking-tight text-white sm:text-lg">
                  構造とコードの無限の可能性
                </p>
                <p className="text-[13px] leading-relaxed text-white/75 sm:text-sm">
                  Structural discipline meets software scale — built without
                  boundaries.
                </p>
                <motion.a
                  href="#skill"
                  whileHover={{ scale: 1.03, y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: "spring", stiffness: 420, damping: 24 }}
                  className="group inline-flex items-center gap-2 rounded-lg border border-[#4E7CFF]/60 bg-[#0038FF]/30 px-3.5 py-2 whitespace-nowrap font-mono text-[10px] font-semibold tracking-[0.16em] text-white uppercase backdrop-blur-md transition-colors hover:bg-[#0038FF] sm:px-4 sm:py-2.5 sm:text-[11px]"
                >
                  <span className="text-trim">SKILLS</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </motion.a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
