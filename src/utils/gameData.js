export const LANES = [-3.2, 0, 3.2];
export const ROAD_WIDTH = 10.6;

export const BIOMES = [
  {
    id: 'city',
    name: 'Warm Ivory City Highway',
    sky: '#FAF9F6',
    fog: '#F2EFE9',
    ambient: '#FFF9F0',
    sun: '#FFF8EB',
  },
  {
    id: 'coastal',
    name: 'Coastal Sunset Bridge',
    sky: '#FDF3E7',
    fog: '#F7E3CC',
    ambient: '#FFF3E0',
    sun: '#FFE8CC',
  },
  {
    id: 'alpine',
    name: 'Alpine Mist Pass',
    sky: '#EEF3F5',
    fog: '#E1EAEE',
    ambient: '#F4F8FA',
    sun: '#F5FAFC',
  },
];

export const VEHICLES = {
  car: [
    {
      id: 'cyber_coupe',
      name: 'Cyber Coupe',
      mode: 'car',
      color: '#2563eb', // Electric Blue
      accent: '#f43f5e',
      cost: 0,
      topSpeedBonus: 0,
      boostBonus: 1.0,
      description: 'Precision street interceptor in glossy Electric Blue with twin-turbo nitro.',
    },
    {
      id: 'viper_gt',
      name: 'Viper GT',
      mode: 'car',
      color: '#f43f5e', // Racing Coral
      accent: '#ffffff',
      cost: 150,
      topSpeedBonus: 4,
      boostBonus: 1.12,
      description: 'Track-tuned Racing Coral coupe built for high-speed overtakes.',
    },
    {
      id: 'phantom_x',
      name: 'Phantom X',
      mode: 'car',
      color: '#f59e0b', // Sunburst Gold
      accent: '#0f172a',
      cost: 400,
      topSpeedBonus: 9,
      boostBonus: 1.25,
      description: 'Apex hypercar prototype with Sunburst Gold aero and hyper nitro.',
    },
  ],
  bike: [
    {
      id: 'street_blaze',
      name: 'Street Blaze',
      mode: 'bike',
      color: '#f97316', // Sunset Orange
      accent: '#0f172a',
      cost: 0,
      topSpeedBonus: 2,
      boostBonus: 1.08,
      description: 'Agile Sunset Orange superbike with instant wheelie torque.',
    },
    {
      id: 'ninja_volt',
      name: 'Ninja Volt',
      mode: 'bike',
      color: '#10b981', // Emerald
      accent: '#ffffff',
      cost: 200,
      topSpeedBonus: 6,
      boostBonus: 1.18,
      description: 'Razor-sharp Emerald racer with high lean stability.',
    },
    {
      id: 'apex_hyper',
      name: 'Apex Hyper',
      mode: 'bike',
      color: '#4f46e5', // Royal Indigo
      accent: '#f97316',
      cost: 500,
      topSpeedBonus: 12,
      boostBonus: 1.32,
      description: 'Experimental aero superbike. Unmatched wheelie velocity.',
    },
  ],
};

export function getVehicleById(id) {
  return (
    VEHICLES.car.find((v) => v.id === id) ||
    VEHICLES.bike.find((v) => v.id === id) ||
    VEHICLES.car[0]
  );
}

export const MAX_UPGRADE_LEVEL = 5;

export function getUpgradeCost(currentLevel) {
  if (currentLevel >= MAX_UPGRADE_LEVEL) return null;
  return 60 + currentLevel * 55; // Lv1->2: 115, Lv2->3: 170, Lv3->4: 225, Lv4->5: 280
}

export function getVehicleUpgrades(saveData, vehicleId) {
  const raw = saveData.vehicleUpgrades?.[vehicleId];
  return {
    speed: raw?.speed || 1,
    handling: raw?.handling || 1,
    nitro: raw?.nitro || 1,
  };
}

export function getVehicleStats(vehicle, saveData) {
  const upg = getVehicleUpgrades(saveData, vehicle.id);
  return {
    ...upg,
    topSpeedBonus: vehicle.topSpeedBonus + (upg.speed - 1) * 2.2,
    boostBonus: vehicle.boostBonus + (upg.nitro - 1) * 0.04,
    laneDampLambda: 11 + (upg.handling - 1) * 2.2,
    brakeFactor: Math.max(0.32, 0.45 - (upg.handling - 1) * 0.03),
    nitroCapacity: 100 + (upg.nitro - 1) * 20,
    nitroRechargePerSec: 11 + (upg.nitro - 1) * 3.5,
  };
}

const MISSION_TEMPLATES = [
  {
    id: 'near_miss_5',
    title: 'Perform 5 Near-Misses in 1 run',
    type: 'near_miss_run',
    target: 5,
    reward: 150,
  },
  {
    id: 'bike_1000m',
    title: 'Ride 1000m on a Superbike',
    type: 'bike_distance',
    target: 1000,
    reward: 200,
  },
  {
    id: 'ramps_3',
    title: 'Hit 3 Jump Ramps',
    type: 'ramps',
    target: 3,
    reward: 150,
  },
  {
    id: 'coins_25',
    title: 'Collect 25 Coins',
    type: 'coins',
    target: 25,
    reward: 140,
  },
  {
    id: 'escape_30s',
    title: 'Survive 30s in Police Escape',
    type: 'police_seconds',
    target: 30,
    reward: 220,
  },
];

export function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function generateDailyMissions(dateKey) {
  // Deterministic pick of 3 missions per day
  const seed = dateKey.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const picked = [];
  for (let i = 0; i < 3; i++) {
    const idx = (seed + i * 2) % MISSION_TEMPLATES.length;
    const tpl = MISSION_TEMPLATES[idx];
    picked.push({
      ...tpl,
      progress: 0,
      claimed: false,
      doubled: false,
    });
  }
  return picked;
}

const STORAGE_KEY = 'turbo_rush_3d_save_v2';

const DEFAULT_SAVE = {
  coins: 0,
  highScore: 0,
  bestDistance: 0,
  unlockedVehicles: ['cyber_coupe', 'street_blaze'],
  vehicleUpgrades: {},
  selectedMode: 'car',
  selectedGameMode: 'endless', // 'endless' | 'police'
  selectedCar: 'cyber_coupe',
  selectedBike: 'street_blaze',
  muted: true,
  weatherEnabled: true,
  missionDate: '',
  streak: 1,
  dailyMissions: [],
};

export function loadSaveData() {
  const today = getTodayKey();
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem('turbo_rush_3d_save_v1');
    const parsed = raw ? JSON.parse(raw) : {};
    const merged = {
      ...DEFAULT_SAVE,
      ...parsed,
      unlockedVehicles: Array.isArray(parsed.unlockedVehicles)
        ? Array.from(new Set([...DEFAULT_SAVE.unlockedVehicles, ...parsed.unlockedVehicles]))
        : [...DEFAULT_SAVE.unlockedVehicles],
    };

    if (merged.missionDate !== today || !Array.isArray(merged.dailyMissions) || merged.dailyMissions.length === 0) {
      const prevDate = merged.missionDate;
      if (prevDate) {
        const diffDays = Math.round(
          (new Date(today) - new Date(prevDate)) / (1000 * 60 * 60 * 24)
        );
        merged.streak = diffDays === 1 ? (merged.streak || 1) + 1 : 1;
      } else {
        merged.streak = 1;
      }
      merged.missionDate = today;
      merged.dailyMissions = generateDailyMissions(today);
      writeSaveData(merged);
    }

    return merged;
  } catch {
    return {
      ...DEFAULT_SAVE,
      missionDate: today,
      dailyMissions: generateDailyMissions(today),
    };
  }
}

export function writeSaveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * CrazyGames / itch.io SDK Ad Hook: Midgame Interstitial
 */
export function triggerMidgameAd({ onStart, onFinish }) {
  onStart?.();
  if (window.CrazyGames?.SDK?.ad?.requestAd) {
    window.CrazyGames.SDK.ad.requestAd('midgame', {
      adStarted: () => {},
      adFinished: () => onFinish?.(),
      adError: () => onFinish?.(),
    });
    return;
  }
  setTimeout(() => {
    onFinish?.();
  }, 1200);
}

/**
 * CrazyGames / itch.io SDK Ad Hook: Rewarded Ad
 */
export function triggerRewardedAd({ onStart, onReward, onFinish }) {
  onStart?.();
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
  setTimeout(() => {
    onReward?.();
    onFinish?.();
  }, 1500);
}
