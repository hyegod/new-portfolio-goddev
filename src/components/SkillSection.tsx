import { SKILL_PILLARS } from "@/data/portfolio";

const STANDARDS = [
  "SNI 1726 & 2847",
  "ACI 318",
  "AISC 360",
  "ISO 19650",
  "WGS84",
  "WEBGPU",
  "REST / GRAPHQL",
];

export function SkillSection() {
  return (
    <section
      id="skill"
      className="deferred-section relative border-b border-black/15 px-3 py-16 min-[380px]:px-4 sm:px-8 sm:py-24 lg:px-12 lg:py-28"
      aria-labelledby="skill-heading"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Quiet Editorial Header */}
        <div className="mb-10 border-b border-black/12 pb-6 sm:mb-12">
          <div data-anim="mask-group" className="min-w-0">
            <p className="reveal-up font-mono text-[10px] tracking-[0.22em] text-[#0038FF] uppercase sm:text-[11px]">
              03 / SKILLS
            </p>
            <h2
              id="skill-heading"
              className="mt-2 font-display text-[clamp(1.55rem,6vw,3.75rem)] leading-[0.98] font-extrabold tracking-tight text-[#0D0E12] uppercase"
            >
              <span className="mask-line block">
                ENGINEERING <span className="text-[#0038FF]">SKILLS</span>
              </span>
            </h2>
          </div>
        </div>

        {/* Open Minimalist 3-Column Hairline Spec Index (all 15 skills & tools preserved, zero card/badge clutter) */}
        <div
          data-anim="stagger-group"
          className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-3 lg:gap-12"
        >
          {SKILL_PILLARS.map((pillar) => (
            <div key={pillar.id} className="stagger-item min-w-0">
              <div className="flex items-baseline justify-between gap-2 border-b border-black/20 pb-3">
                <h3 className="font-display text-base font-extrabold tracking-tight text-[#0D0E12] uppercase sm:text-lg">
                  <span className="mr-2 font-mono text-xs text-[#0038FF]">
                    {pillar.num}
                  </span>
                  {pillar.title}
                </h3>
                <span className="shrink-0 font-mono text-[10px] text-[#505562]">
                  {pillar.jp}
                </span>
              </div>

              <ul className="divide-y divide-black/10">
                {pillar.skills.map((skill) => (
                  <li key={skill.name} className="group py-3.5">
                    <p className="text-[13.5px] font-bold tracking-tight text-[#0D0E12] transition-colors group-hover:text-[#0038FF] sm:text-sm">
                      {skill.name}
                    </p>
                    <p className="mt-1 font-mono text-[10.5px] leading-relaxed tracking-[0.03em] text-[#505562]">
                      {skill.tools.join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Single-Line Architectural Standards Hairline */}
        <div className="reveal-up mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-black/12 pt-5 font-mono text-[10px] tracking-[0.16em] text-[#505562] uppercase sm:mt-12">
          <span className="font-bold text-[#0038FF]">STANDARDS</span>
          <span className="text-black/20" aria-hidden="true">/</span>
          <span>{STANDARDS.join(" · ")}</span>
        </div>
      </div>
    </section>
  );
}
