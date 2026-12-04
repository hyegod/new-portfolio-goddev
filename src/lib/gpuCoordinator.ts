"use client";

export type HeavyGpuStageId = "slogan" | "black-hole";

const activeHeavyStages = new Set<HeavyGpuStageId>();
const heavyStageListeners = new Set<(hasHeavy: boolean) => void>();

/**
 * Registers whether a heavy multi-pass WebGPU section (e.g. 262K Spring Choreography
 * or Relativistic Black Hole) is currently actively submitting frames in the viewport.
 * Lets full-viewport ambient overlays (like Roaming Bots) yield GPU bandwidth cleanly
 * without disappearing or degrading visual sharpness.
 */
export function setHeavyStageActive(id: HeavyGpuStageId, active: boolean): void {
  const prev = activeHeavyStages.size > 0;
  if (active) {
    activeHeavyStages.add(id);
  } else {
    activeHeavyStages.delete(id);
  }
  const next = activeHeavyStages.size > 0;
  if (prev !== next) {
    heavyStageListeners.forEach((cb) => {
      try {
        cb(next);
      } catch {
        // Ignore subscriber error
      }
    });
  }
}

export function hasActiveHeavyStage(): boolean {
  return activeHeavyStages.size > 0;
}

export function onHeavyStageChange(
  listener: (hasHeavy: boolean) => void
): () => void {
  heavyStageListeners.add(listener);
  return () => {
    heavyStageListeners.delete(listener);
  };
}

export type AdaptiveQualityLevel = "high" | "medium" | "low";

export interface AdaptiveQualityMonitorOptions {
  /** Initial level (defaults to "high"). */
  initial?: AdaptiveQualityLevel;
  /** Lowest level allowed (defaults to "low"). */
  minLevel?: AdaptiveQualityLevel;
  /** Rolling frame window size (defaults to 60 frames). */
  sampleWindow?: number;
  /** Rolling average ms above which quality steps down (defaults to 22ms ≈ 45fps). */
  downgradeMs?: number;
  /** Rolling average ms below which quality steps back up (defaults to 12ms ≈ 83fps). */
  upgradeMs?: number;
  /** Minimum frames between level transitions to prevent oscillation (defaults to 180). */
  cooldownFrames?: number;
  onChange?: (next: AdaptiveQualityLevel, prev: AdaptiveQualityLevel) => void;
}

export interface AdaptiveQualityMonitor {
  readonly level: AdaptiveQualityLevel;
  sample(deltaMs: number): AdaptiveQualityLevel;
  reset(): void;
}

const LEVEL_ORDER: readonly AdaptiveQualityLevel[] = ["low", "medium", "high"];

/**
 * Non-destructive rolling-window frametime governor (inspired by why.zero.university).
 * Keeps 100% full fidelity on 60fps GPUs and only steps down internal GPU work
 * (never lowering sharpness/compression) when sustained frame times exceed 22ms.
 */
export function createAdaptiveQualityMonitor(
  options: AdaptiveQualityMonitorOptions = {}
): AdaptiveQualityMonitor {
  const sampleWindow = Math.max(16, options.sampleWindow ?? 60);
  const downgradeMs = options.downgradeMs ?? 22;
  const upgradeMs = options.upgradeMs ?? 12;
  const cooldownFrames = options.cooldownFrames ?? 180;
  const minIndex = LEVEL_ORDER.indexOf(options.minLevel ?? "low");

  let levelIndex = Math.max(
    minIndex,
    LEVEL_ORDER.indexOf(options.initial ?? "high")
  );
  const samples = new Float32Array(sampleWindow);
  let cursor = 0;
  let filled = 0;
  let sum = 0;
  let framesSinceChange = 0;

  const resetWindow = () => {
    samples.fill(0);
    cursor = 0;
    filled = 0;
    sum = 0;
    framesSinceChange = 0;
  };

  return {
    get level(): AdaptiveQualityLevel {
      return LEVEL_ORDER[levelIndex]!;
    },
    reset: resetWindow,
    sample(deltaMs: number): AdaptiveQualityLevel {
      // Ignore invalid or tab-switch / wake spikes (> 120ms) so transient pauses never downgrade
      if (!(deltaMs > 0 && deltaMs < 120)) {
        return LEVEL_ORDER[levelIndex]!;
      }

      framesSinceChange++;
      sum -= samples[cursor]!;
      samples[cursor] = deltaMs;
      sum += deltaMs;
      cursor = (cursor + 1) % sampleWindow;
      if (filled < sampleWindow) filled++;

      if (filled < sampleWindow || framesSinceChange < cooldownFrames) {
        return LEVEL_ORDER[levelIndex]!;
      }

      const avg = sum / sampleWindow;
      const prev = LEVEL_ORDER[levelIndex]!;
      let nextIndex = levelIndex;

      if (avg > downgradeMs && levelIndex > minIndex) {
        nextIndex = levelIndex - 1;
      } else if (avg < upgradeMs && levelIndex < LEVEL_ORDER.length - 1) {
        nextIndex = levelIndex + 1;
      }

      if (nextIndex !== levelIndex) {
        levelIndex = nextIndex;
        resetWindow();
        options.onChange?.(LEVEL_ORDER[levelIndex]!, prev);
      }

      return LEVEL_ORDER[levelIndex]!;
    },
  };
}
