// Safe CrazyGames SDK v3 Wrapper with graceful fallback for itch.io & localhost

let sdkInitialized = false;
let gameOverCount = 0;

export async function initCrazyGamesSDK() {
  if (sdkInitialized) return;
  sdkInitialized = true;
  try {
    if (window.CrazyGames?.SDK?.init) {
      await window.CrazyGames.SDK.init();
    }
  } catch {
    // Gracefully ignore when running outside CrazyGames (itch.io / localhost)
  }
}

export function cgGameplayStart() {
  try {
    window.CrazyGames?.SDK?.game?.gameplayStart?.();
  } catch {
    // No-op fallback
  }
}

export function cgGameplayStop() {
  try {
    window.CrazyGames?.SDK?.game?.gameplayStop?.();
  } catch {
    // No-op fallback
  }
}

export function cgHappytime() {
  try {
    window.CrazyGames?.SDK?.game?.happytime?.();
  } catch {
    // No-op fallback
  }
}

/**
 * Triggers a midgame ad every 2nd Game Over, muting audio and pausing
 * gameplay during ad playback.
 */
export function cgRequestMidgameAd({ onStart, onFinish }) {
  gameOverCount += 1;
  if (gameOverCount % 2 !== 0) {
    onFinish?.();
    return;
  }

  onStart?.();
  try {
    if (window.CrazyGames?.SDK?.ad?.requestAd) {
      window.CrazyGames.SDK.ad.requestAd('midgame', {
        adStarted: () => {},
        adFinished: () => onFinish?.(),
        adError: () => onFinish?.(),
      });
      return;
    }
  } catch {
    // Fallback below
  }

  setTimeout(() => {
    onFinish?.();
  }, 1100);
}

/**
 * Triggers a rewarded ad for Revive Once, 2x Coins, or 2x Mission Reward.
 */
export function cgRequestRewardedAd({ onStart, onReward, onFinish }) {
  onStart?.();
  try {
    if (window.CrazyGames?.SDK?.ad?.requestAd) {
      window.CrazyGames.SDK.ad.requestAd('rewarded', {
        adStarted: () => {},
        adFinished: () => {
          onReward?.();
          onFinish?.();
        },
        adError: () => onFinish?.(),
      });
      return;
    }
  } catch {
    // Fallback below
  }

  setTimeout(() => {
    onReward?.();
    onFinish?.();
  }, 1300);
}
