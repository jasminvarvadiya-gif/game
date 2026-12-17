// Safe Poki SDK v2 Wrapper with graceful fallback for local/dev environments

let pokiInitialized = false;
let lastCommercialTime = 0;
const COMMERCIAL_COOLDOWN_MS = 45000; // 45s cooldown so ads never spam

export async function initPoki() {
  if (pokiInitialized) return;
  pokiInitialized = true;
  try {
    if (window.PokiSDK?.init) {
      await window.PokiSDK.init();
    }
  } catch {
    // Gracefully fall back offline or on localhost
  }
}

export function gameplayStart() {
  try {
    window.PokiSDK?.gameplayStart?.();
  } catch {
    // No-op fallback
  }
}

export function gameplayStop() {
  try {
    window.PokiSDK?.gameplayStop?.();
  } catch {
    // No-op fallback
  }
}

/**
 * Triggers a Poki commercialBreak with a cooldown, muting Web Audio before
 * and restoring audio cleanly afterward.
 */
export async function commercialBreak(onMute, onUnmute) {
  const now = Date.now();
  if (now - lastCommercialTime < COMMERCIAL_COOLDOWN_MS) {
    return;
  }
  lastCommercialTime = now;

  onMute?.();
  try {
    if (window.PokiSDK?.commercialBreak) {
      await window.PokiSDK.commercialBreak();
    } else {
      await new Promise((res) => setTimeout(res, 900));
    }
  } catch {
    // Ignore adblock / offline errors
  } finally {
    onUnmute?.();
  }
}

/**
 * Triggers a Poki rewardedBreak, muting Web Audio during the ad,
 * restoring audio afterward, and returning true if rewarded.
 */
export async function rewardedBreak(onMute, onUnmute) {
  onMute?.();
  try {
    if (window.PokiSDK?.rewardedBreak) {
      const success = await window.PokiSDK.rewardedBreak();
      return Boolean(success);
    }
    await new Promise((res) => setTimeout(res, 1100));
    return true;
  } catch {
    return false;
  } finally {
    onUnmute?.();
  }
}
