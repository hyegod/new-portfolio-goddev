"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { scheduleBackgroundTask } from "@/lib/devicePerf";
import { emitMasterFrame, setMasterTickerActive } from "@/lib/gpuCoordinator";
import { LazyRoamingBotsOverlay } from "./VgpuShowcases";

export function PortfolioExperience({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let disposed = false;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    // 1. Modern Web Guidance: JS fallback ONLY when native CSS Scroll-Driven Animations are unsupported
    const progressEl = document.getElementById("scroll-progress");
    let removeScrollFallback: (() => void) | undefined;

    if (
      progressEl &&
      !prefersReduced &&
      !CSS.supports("animation-timeline", "scroll()")
    ) {
      const updateProgress = () => {
        const scrollable =
          document.documentElement.scrollHeight - window.innerHeight;
        const pct = scrollable > 0 ? window.scrollY / scrollable : 0;
        progressEl.style.transform = `scaleX(${Math.max(0, Math.min(1, pct))})`;
      };
      updateProgress();
      window.addEventListener("scroll", updateProgress, { passive: true });
      removeScrollFallback = () =>
        window.removeEventListener("scroll", updateProgress);
    }

    // Mutable handles filled once deferred GSAP + desktop Lenis finish loading
    let lenisInstance: {
      raf: (t: number) => void;
      resize: () => void;
      scrollTo: (top: number, opts?: { immediate?: boolean; force?: boolean }) => void;
      on: (ev: "scroll", cb: () => void) => void;
      destroy: () => void;
    } | null = null;
    let scrollTriggerRef: { update: () => void; refresh: () => void } | null = null;
    let gsapTickerRef: {
      add: (cb: (time: number) => void) => void;
      remove: (cb: (time: number) => void) => void;
      lagSmoothing: (threshold: number, adjustedLag?: number) => void;
    } | null = null;
    let standaloneLenisRaf = 0;
    let removeUnifiedTicker: (() => void) | undefined;
    let cleanupMotionEngine: (() => void) | undefined;

    const stopStandaloneLenisRaf = () => {
      if (standaloneLenisRaf) {
        window.cancelAnimationFrame(standaloneLenisRaf);
        standaloneLenisRaf = 0;
      }
    };

    // Unify Lenis + GSAP ScrollTrigger + scroll-anchored Roaming Bots onto one VSync master ticker
    const bindUnifiedLenisTicker = () => {
      if (disposed || !lenisInstance || !gsapTickerRef || removeUnifiedTicker) return;
      stopStandaloneLenisRaf();
      const activeTicker = gsapTickerRef;
      const onMasterTick = (timeSeconds: number) => {
        lenisInstance?.raf(timeSeconds * 1000);
        // Immediately notify scroll-anchored WebGPU overlays AFTER Lenis commits window.scrollY
        // so DOM scroll & bot canvas composite in 100% phase lockstep on the same VSync frame.
        emitMasterFrame(performance.now());
      };
      activeTicker.lagSmoothing(0);
      activeTicker.add(onMasterTick);
      setMasterTickerActive(true);
      removeUnifiedTicker = () => {
        activeTicker.remove(onMasterTick);
        removeUnifiedTicker = undefined;
      };
    };

    // Synchronize Lenis immediately when PageTransitionProvider lands on a new route or section fade-jump
    const onInstantScroll = (e: Event) => {
      const top = (e as CustomEvent<{ top: number }>).detail?.top ?? 0;
      if (lenisInstance) {
        lenisInstance.resize();
        lenisInstance.scrollTo(top, { immediate: true, force: true });
      } else {
        window.scrollTo({ top, behavior: "auto" });
      }
      scrollTriggerRef?.update();
    };

    window.addEventListener("portfolio:instant-scroll", onInstantScroll);

    // 2. Start Lenis smooth scroll immediately on desktop (hands off to GSAP master ticker once loaded)
    const isTouchOnly = window.matchMedia(
      "(hover: none) and (pointer: coarse)"
    ).matches;

    if (!prefersReduced && !isTouchOnly) {
      import("lenis")
        .then((lenisMod) => {
          if (disposed) return;
          const Lenis = lenisMod.default;
          lenisInstance = new Lenis({
            lerp: 0.065,
            smoothWheel: true,
            wheelMultiplier: 0.95,
            touchMultiplier: 1.2,
            autoResize: true,
            autoRaf: false,
          });
          lenisInstance.on("scroll", () => {
            scrollTriggerRef?.update();
          });

          if (gsapTickerRef) {
            bindUnifiedLenisTicker();
          } else {
            setMasterTickerActive(true);
            const tickLenis = (now: number) => {
              if (disposed || !lenisInstance || removeUnifiedTicker) {
                standaloneLenisRaf = 0;
                return;
              }
              lenisInstance.raf(now);
              emitMasterFrame(now);
              standaloneLenisRaf = window.requestAnimationFrame(tickLenis);
            };
            standaloneLenisRaf = window.requestAnimationFrame(tickLenis);
          }
        })
        .catch(() => {});
    }

    // 3. Defer GSAP + ScrollTrigger behind initial paint so hydration & TBT stay lean
    const cancelDeferredBoot = scheduleBackgroundTask(() => {
      if (disposed) return;

      Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
        .then(([gsapMod, stMod]) => {
          if (disposed) return;
          const gsap = gsapMod.default;
          const ScrollTrigger = stMod.ScrollTrigger;
          gsap.registerPlugin(ScrollTrigger);
          scrollTriggerRef = ScrollTrigger;
          gsapTickerRef = gsap.ticker;
          bindUnifiedLenisTicker();

          // 3. GPU-Composited ScrollTrigger Parallax & Section Reveals (strictly opt-in under no-preference)
          const mm = gsap.matchMedia();

          if (rootRef.current) {
            const rootEl = rootRef.current;
            mm.add("(prefers-reduced-motion: no-preference)", () => {
              if (rootEl.querySelector("#home")) {
                // Hero scroll-scrubbed kinetic parallax (pure GPU transform, zero scale re-rasterization)
                gsap.to(".hero-ghost-odd", {
                  xPercent: 5,
                  ease: "none",
                  scrollTrigger: {
                    trigger: "#home",
                    start: "top top",
                    end: "bottom top",
                    scrub: 1.0,
                  },
                });

                gsap.to(".hero-ghost-even", {
                  xPercent: -5,
                  ease: "none",
                  scrollTrigger: {
                    trigger: "#home",
                    start: "top top",
                    end: "bottom top",
                    scrub: 1.0,
                  },
                });

                gsap.to(".hero-spray-parallax", {
                  y: -68,
                  scale: 1.05,
                  ease: "none",
                  scrollTrigger: {
                    trigger: "#home",
                    start: "top top",
                    end: "bottom top",
                    scrub: 0.95,
                  },
                });
              }

              // GPU-composited heading groups (slow cinematic glide + optical motion blur on text entrance)
              gsap.utils.toArray<HTMLElement>("[data-anim='mask-group']").forEach((group) => {
                const lines = group.querySelectorAll<HTMLElement>(".mask-line");
                if (lines.length === 0) return;
                gsap.fromTo(
                  lines,
                  {
                    y: 42,
                    opacity: 0,
                    filter: "blur(12px)",
                    willChange: "transform, opacity, filter",
                  },
                  {
                    y: 0,
                    opacity: 1,
                    filter: "blur(0px)",
                    duration: 2.3,
                    stagger: 0.34,
                    ease: "power2.out",
                    clearProps: "y,opacity,filter,willChange",
                    scrollTrigger: {
                      trigger: group,
                      start: "top 94%",
                      once: true,
                    },
                  }
                );
              });

              // Cobalt spray signature wipe-draw
              gsap.utils.toArray<HTMLElement>(".anim-spray-draw").forEach((el) => {
                gsap.fromTo(
                  el,
                  { clipPath: "inset(0 100% 0 0)", opacity: 0.15 },
                  {
                    clipPath: "inset(0 0% 0 0)",
                    opacity: 1,
                    duration: 2.6,
                    ease: "power2.out",
                    clearProps: "clipPath,opacity",
                    scrollTrigger: {
                      trigger: el,
                      start: "top 92%",
                      once: true,
                    },
                  }
                );
              });

              // Slogan counter-drifting "ENDLESS / NO LIMIT"
              if (rootEl.querySelector("#slogan")) {
                gsap.fromTo(
                  ".slogan-word-left",
                  { x: -30 },
                  {
                    x: 24,
                    ease: "none",
                    scrollTrigger: {
                      trigger: "#slogan",
                      start: "top bottom",
                      end: "bottom top",
                      scrub: 1.15,
                    },
                  }
                );

                gsap.fromTo(
                  ".slogan-word-right",
                  { x: 30 },
                  {
                    x: -24,
                    ease: "none",
                    scrollTrigger: {
                      trigger: "#slogan",
                      start: "top bottom",
                      end: "bottom top",
                      scrub: 1.15,
                    },
                  }
                );

                gsap.fromTo(
                  ".slogan-glass-float",
                  { y: 34 },
                  {
                    y: -20,
                    ease: "none",
                    scrollTrigger: {
                      trigger: "#slogan",
                      start: "top bottom",
                      end: "bottom top",
                      scrub: 1.05,
                    },
                  }
                );
              }

              // Staggered GPU-composited grids
              gsap.utils.toArray<HTMLElement>("[data-anim='stagger-group']").forEach((group) => {
                const items = group.querySelectorAll<HTMLElement>(".stagger-item");
                if (items.length === 0) return;
                gsap.from(items, {
                  y: 38,
                  opacity: 0,
                  duration: 2.15,
                  stagger: 0.28,
                  ease: "power2.out",
                  clearProps: "transform,opacity",
                  scrollTrigger: {
                    trigger: group,
                    start: "top 94%",
                    once: true,
                  },
                });
              });

              // Experience ledger rows (slow text entrance with subtle optical motion blur)
              gsap.utils.toArray<HTMLElement>("[data-anim='slide-group']").forEach((group) => {
                const rows = group.querySelectorAll<HTMLElement>(".slide-row");
                if (rows.length === 0) return;
                gsap.fromTo(
                  rows,
                  {
                    y: 32,
                    opacity: 0,
                    filter: "blur(8px)",
                    willChange: "transform, opacity, filter",
                  },
                  {
                    y: 0,
                    opacity: 1,
                    filter: "blur(0px)",
                    duration: 2.1,
                    stagger: 0.28,
                    ease: "power2.out",
                    clearProps: "transform,opacity,filter,willChange",
                    scrollTrigger: {
                      trigger: group,
                      start: "top 94%",
                      once: true,
                    },
                  }
                );
              });

              // Composited reveal for 3D stages
              gsap.utils.toArray<HTMLElement>(".anim-stage-reveal").forEach((stage) => {
                gsap.from(stage, {
                  y: 40,
                  scale: 0.985,
                  opacity: 0,
                  duration: 2.3,
                  ease: "power2.out",
                  clearProps: "transform,opacity",
                  scrollTrigger: {
                    trigger: stage,
                    start: "top 94%",
                    once: true,
                  },
                });
              });

              // Individual reveal blocks (optical motion blur on text elements; pure fade+rise on glass cards)
              gsap.utils.toArray<HTMLElement>(".reveal-up").forEach((el) => {
                const isGlassCard =
                  el.classList.contains("glass-vellum") ||
                  el.classList.contains("glass-obsidian");

                if (isGlassCard) {
                  gsap.from(el, {
                    y: 36,
                    opacity: 0,
                    duration: 2.2,
                    ease: "power2.out",
                    clearProps: "transform,opacity",
                    scrollTrigger: {
                      trigger: el,
                      start: "top 94%",
                      once: true,
                    },
                  });
                } else {
                  gsap.fromTo(
                    el,
                    {
                      y: 36,
                      opacity: 0,
                      filter: "blur(8px)",
                      willChange: "transform, opacity, filter",
                    },
                    {
                      y: 0,
                      opacity: 1,
                      filter: "blur(0px)",
                      duration: 2.2,
                      ease: "power2.out",
                      clearProps: "transform,opacity,filter,willChange",
                      scrollTrigger: {
                        trigger: el,
                        start: "top 94%",
                        once: true,
                      },
                    }
                  );
                }
              });
            }, rootRef);
          }

          // Refresh Lenis & ScrollTrigger only when document height changes meaningfully
          let resizeTimer = 0;
          let lastBodyHeight = document.body.scrollHeight;
          const ro = new ResizeObserver(() => {
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(() => {
              const nextHeight = document.body.scrollHeight;
              if (Math.abs(nextHeight - lastBodyHeight) > 12) {
                lastBodyHeight = nextHeight;
                lenisInstance?.resize();
                ScrollTrigger.refresh();
              }
            }, 260);
          });
          ro.observe(document.body);

          if ("fonts" in document && document.fonts?.ready) {
            document.fonts.ready
              .then(() => {
                if (!disposed) {
                  lenisInstance?.resize();
                  ScrollTrigger.refresh();
                }
              })
              .catch(() => {});
          }

          cleanupMotionEngine = () => {
            window.clearTimeout(resizeTimer);
            ro.disconnect();
            mm.revert();
            scrollTriggerRef = null;
          };
        })
        .catch(() => {});
    }, 180);

    return () => {
      disposed = true;
      cancelDeferredBoot();
      stopStandaloneLenisRaf();
      removeUnifiedTicker?.();
      setMasterTickerActive(false);
      gsapTickerRef = null;
      removeScrollFallback?.();
      window.removeEventListener("portfolio:instant-scroll", onInstantScroll);
      cleanupMotionEngine?.();
      lenisInstance?.destroy();
      lenisInstance = null;
    };
  }, []);

  return (
    <div ref={rootRef} className="relative min-h-screen">
      {/* Native CSS Scroll-Driven Progress Indicator */}
      <div id="scroll-progress" aria-hidden="true" />
      {/* Transparent Full-Viewport Free-Roaming Quadruped FABRIK IK Companions */}
      <LazyRoamingBotsOverlay />
      {children}
    </div>
  );
}
