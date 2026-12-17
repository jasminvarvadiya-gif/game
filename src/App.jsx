import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  Award,
  Bike,
  Camera,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CloudSnow,
  Coins,
  Flame,
  Gauge,
  HelpCircle,
  Lock,
  Magnet,
  MapPin,
  OctagonAlert,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Siren,
  Sparkles,
  Trophy,
  Tv,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import GameScene from './components/GameScene';
import PlayerVehicle from './components/PlayerVehicle';
import {
  MultiplayerLobbyModal,
  MultiplayerPodiumModal,
} from './components/MultiplayerModals';
import { multiplayerManager } from './utils/multiplayerManager';
import {
  commercialBreak,
  gameplayStart,
  gameplayStop,
  initPoki,
  rewardedBreak,
} from './utils/pokiSDK';
import {
  MAX_UPGRADE_LEVEL,
  VEHICLES,
  getUpgradeCost,
  getVehicleById,
  getVehicleStats,
  getVehicleUpgrades,
  loadSaveData,
  writeSaveData,
} from './utils/gameData';
import { soundEngine } from './utils/soundEngine';

function ControlsList({ compact = false }) {
  return (
    <div className={`text-left ${compact ? 'space-y-1.5 text-xs' : 'space-y-2.5 text-xs sm:text-sm'}`}>
      <div className="flex items-start justify-between gap-3 py-1 border-b border-[#E2DFD7]/70">
        <span className="font-bold text-[#1E293B]">Steer Left / Right</span>
        <span className="text-right text-[#64748B] font-medium">
          <kbd className="px-1.5 py-0.5 rounded bg-[#EDEAE2] text-[#1E293B] font-bold">A / D</kbd> or{' '}
          <kbd className="px-1.5 py-0.5 rounded bg-[#EDEAE2] text-[#1E293B] font-bold">◀ / ▶</kbd>
          <span className="block text-[11px] text-[#64748B]">Mobile: Tap ◀ / ▶ or Swipe</span>
        </span>
      </div>

      <div className="flex items-start justify-between gap-3 py-1 border-b border-[#E2DFD7]/70">
        <span className="font-bold text-[#1E293B]">Nitro (Car) / Wheelie (Bike)</span>
        <span className="text-right text-[#64748B] font-medium">
          Hold <kbd className="px-1.5 py-0.5 rounded bg-[#EDEAE2] text-[#1E293B] font-bold">W</kbd> /{' '}
          <kbd className="px-1.5 py-0.5 rounded bg-[#EDEAE2] text-[#1E293B] font-bold">▲</kbd> /{' '}
          <kbd className="px-1.5 py-0.5 rounded bg-[#EDEAE2] text-[#1E293B] font-bold">Space</kbd>
          <span className="block text-[11px] text-[#64748B]">Mobile: Hold Boost button</span>
        </span>
      </div>

      <div className="flex items-start justify-between gap-3 py-1 border-b border-[#E2DFD7]/70">
        <span className="font-bold text-[#1E293B]">Brake / Slow Down</span>
        <span className="text-right text-[#64748B] font-medium">
          Hold <kbd className="px-1.5 py-0.5 rounded bg-[#EDEAE2] text-[#1E293B] font-bold">S</kbd> or{' '}
          <kbd className="px-1.5 py-0.5 rounded bg-[#EDEAE2] text-[#1E293B] font-bold">▼</kbd>
          <span className="block text-[11px] text-[#E06D53] font-semibold">
            Tip: Brake before tight traffic gaps!
          </span>
        </span>
      </div>

      <div className="flex items-center justify-between gap-3 py-1 border-b border-[#E2DFD7]/70">
        <span className="font-bold text-[#1E293B]">Switch Camera View</span>
        <span className="text-[#64748B] font-medium">
          Press <kbd className="px-1.5 py-0.5 rounded bg-[#EDEAE2] text-[#1E293B] font-bold">C</kbd> or tap Camera icon
        </span>
      </div>

      <div className="p-2 rounded-xl bg-amber-50/90 border border-amber-200/80 text-[#1E293B] text-[11px]">
        <span className="font-black text-amber-700">Pro Tip:</span> Pass close to traffic for{' '}
        <span className="font-bold">Near-Miss Multipliers (up to 5x)</span> — Bikes earn{' '}
        <span className="font-bold text-[#E06D53]">2x Near-Miss points</span>! Hit Ramps &amp; Cyan Nitro Pads!
      </div>
    </div>
  );
}

function DailyMissionsCard({ saveData, onClaimMission, onDoubleMissionReward }) {
  const [expanded, setExpanded] = useState(false);
  const completedCount = saveData.dailyMissions.filter(
    (m) => m.progress >= m.target && !m.claimed
  ).length;

  return (
    <div className="rounded-2xl border border-[#E2DFD7] bg-[#F5F3EE]/95 p-3 text-left">
      <button
        onClick={() => {
          soundEngine.playClick();
          setExpanded((e) => !e);
        }}
        className="w-full flex items-center justify-between gap-2 cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-amber-600" />
          <span className="text-xs font-black uppercase tracking-wider text-[#1E293B]">
            Daily Missions
          </span>
          <span className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-200 text-amber-800 text-[10px] font-bold">
            {saveData.streak || 1}d Streak
          </span>
          {completedCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold">
              {completedCount} Ready!
            </span>
          )}
        </div>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-[#64748B]" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#64748B]" />
        )}
      </button>

      {expanded && (
        <div className="mt-2.5 space-y-2">
          {saveData.dailyMissions.map((m) => {
            const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
            const done = m.progress >= m.target;
            return (
              <div
                key={m.id}
                className="p-2.5 rounded-xl bg-[#FAF9F6] border border-[#E2DFD7] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1E293B]">{m.title}</span>
                  <span className="text-[11px] font-black text-amber-600 shrink-0">
                    +{m.reward}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 rounded-full bg-[#EDEAE2] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        done ? 'bg-emerald-500' : 'bg-blue-600'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-[#64748B] tabular-nums">
                    {Math.min(m.progress, m.target)}/{m.target}
                  </span>
                </div>

                {done && !m.claimed && (
                  <div className="flex gap-1.5 pt-1">
                    <button
                      onClick={() => onClaimMission(m.id)}
                      className="flex-1 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-black uppercase tracking-wider cursor-pointer transition"
                    >
                      Claim +{m.reward}
                    </button>
                    <button
                      onClick={() => onDoubleMissionReward(m.id)}
                      className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-orange-500 to-rose-500 text-white text-[11px] font-black uppercase tracking-wider cursor-pointer hover:brightness-105 transition"
                    >
                      <Tv className="w-3 h-3" />
                      2x Ad
                    </button>
                  </div>
                )}

                {m.claimed && (
                  <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Claimed{m.doubled ? ' (2x Bonus!)' : ''}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ControlsModal({ isOpen, onClose }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/35 backdrop-blur-md p-4">
      <div className="w-full max-w-md rounded-3xl border border-[#E2DFD7] bg-[#FAF9F6]/95 backdrop-blur-md p-5 sm:p-6 shadow-2xl text-[#1E293B] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-black uppercase tracking-tight">Controls & Tips</h2>
          </div>
          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="p-1.5 rounded-xl bg-[#EDEAE2] hover:bg-[#E2DFD7] text-[#1E293B] transition cursor-pointer"
            aria-label="Close controls guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <ControlsList />
        <button
          onClick={() => {
            soundEngine.playClick();
            onClose();
          }}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black text-sm uppercase tracking-wider cursor-pointer hover:brightness-105 transition"
        >
          Got It
        </button>
      </div>
    </div>
  );
}

function GarageModal({
  isOpen,
  onClose,
  saveData,
  onSelectMode,
  onSelectVehicle,
  onUnlockVehicle,
  onUpgradeStat,
}) {
  if (!isOpen) return null;

  const activeMode = saveData.selectedMode;
  const list = VEHICLES[activeMode];
  const selectedId =
    activeMode === 'bike' ? saveData.selectedBike : saveData.selectedCar;
  const previewVehicle = getVehicleById(selectedId);
  const isUnlocked = saveData.unlockedVehicles.includes(previewVehicle.id);
  const canAfford = saveData.coins >= previewVehicle.cost;
  const upgrades = getVehicleUpgrades(saveData, previewVehicle.id);

  const upgradeRows = [
    { key: 'speed', label: 'Top Speed', level: upgrades.speed },
    { key: 'handling', label: 'Handling & Grip', level: upgrades.handling },
    { key: 'nitro', label: 'Nitro / Wheelie Tank', level: upgrades.nitro },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/35 backdrop-blur-md p-3 sm:p-6">
      <div className="relative w-full max-w-4xl rounded-3xl border border-[#E2DFD7] bg-[#FAF9F6]/95 backdrop-blur-md shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] text-[#1E293B]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2DFD7] bg-[#F5F3EE]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <Wrench className="w-5 h-5" />
            </div>
            <h2 className="text-lg sm:text-xl font-black tracking-tight uppercase text-[#1E293B]">
              Showroom &amp; Upgrades
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-bold text-sm">
              <Coins className="w-4 h-4 text-amber-500" />
              <span>{saveData.coins}</span>
            </div>
            <button
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              className="p-2 rounded-xl bg-[#EDEAE2] hover:bg-[#E2DFD7] text-[#1E293B] transition cursor-pointer"
              aria-label="Close garage"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex gap-2.5 px-5 pt-4">
          <button
            onClick={() => {
              soundEngine.playClick();
              onSelectMode('car');
            }}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm uppercase tracking-wider transition cursor-pointer ${
              activeMode === 'car'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20'
                : 'bg-[#EDEAE2] text-[#64748B] hover:bg-[#E2DFD7]'
            }`}
          >
            <Car className="w-4 h-4" />
            Sports Cars
          </button>
          <button
            onClick={() => {
              soundEngine.playClick();
              onSelectMode('bike');
            }}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm uppercase tracking-wider transition cursor-pointer ${
              activeMode === 'bike'
                ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-md shadow-rose-500/20'
                : 'bg-[#EDEAE2] text-[#64748B] hover:bg-[#E2DFD7]'
            }`}
          >
            <Bike className="w-4 h-4" />
            Superbikes
          </button>
        </div>

        {/* Body: 3D Showroom + Tier Cards + Upgrades */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5 overflow-y-auto">
          {/* 3D Showroom Turntable */}
          <div className="flex flex-col gap-3">
            <div className="relative h-56 sm:h-64 rounded-2xl border border-[#E2DFD7] bg-[#F2EFE9] overflow-hidden shadow-inner">
              <Canvas shadows camera={{ position: [3.6, 2.2, 4.4], fov: 45 }}>
                <color attach="background" args={['#F2EFE9']} />
                <ambientLight intensity={0.9} color="#FFF9F0" />
                <hemisphereLight args={['#FAF9F6', '#E5E2DC', 0.75]} />
                <directionalLight position={[5, 8, 5]} intensity={1.5} color="#FFF8EB" castShadow />

                <mesh position={[0, -0.05, 0]} receiveShadow>
                  <cylinderGeometry args={[2.5, 2.65, 0.1, 36]} />
                  <meshStandardMaterial color="#E5E2DC" metalness={0.12} roughness={0.45} />
                </mesh>
                <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[2.32, 2.48, 36]} />
                  <meshBasicMaterial color={previewVehicle.color} />
                </mesh>

                <PlayerVehicle vehicle={previewVehicle} showroomMode />
              </Canvas>

              <div className="absolute bottom-3 left-3 right-3 px-3 py-2 rounded-xl bg-[#FAF9F6]/90 backdrop-blur-md border border-[#E2DFD7] shadow-sm pointer-events-none">
                <div className="text-sm font-black text-[#1E293B] tracking-tight">
                  {previewVehicle.name}
                </div>
                <div className="text-xs text-[#64748B] line-clamp-1">
                  {previewVehicle.description}
                </div>
              </div>
            </div>

            {/* Levels 1-5 Vehicle Upgrades */}
            {isUnlocked && (
              <div className="rounded-2xl border border-[#E2DFD7] bg-[#F5F3EE] p-3.5 space-y-2.5">
                <div className="text-xs font-black uppercase tracking-wider text-[#1E293B]">
                  Performance Upgrades (Lv. 1–5)
                </div>
                {upgradeRows.map((row) => {
                  const cost = getUpgradeCost(row.level);
                  const affordable = cost !== null && saveData.coins >= cost;
                  return (
                    <div key={row.key} className="flex items-center justify-between gap-2">
                      <div className="flex-1">
                        <div className="flex items-center justify-between text-xs font-bold text-[#1E293B] mb-1">
                          <span>{row.label}</span>
                          <span className="text-[#64748B]">Lv.{row.level}</span>
                        </div>
                        <div className="flex gap-1">
                          {Array.from({ length: MAX_UPGRADE_LEVEL }, (_, i) => (
                            <div
                              key={i}
                              className={`h-1.5 flex-1 rounded-full ${
                                i < row.level ? 'bg-blue-600' : 'bg-[#E2DFD7]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      {cost !== null ? (
                        <button
                          disabled={!affordable}
                          onClick={() => {
                            soundEngine.playShieldPickup();
                            onUpgradeStat(previewVehicle.id, row.key, cost);
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black transition shrink-0 ${
                            affordable
                              ? 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
                              : 'bg-[#EDEAE2] text-[#64748B] cursor-not-allowed'
                          }`}
                        >
                          +{cost}
                        </button>
                      ) : (
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-700 text-[10px] font-black uppercase">
                          MAX
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Vehicle Tiers */}
          <div className="flex flex-col gap-3 justify-between">
            <div className="space-y-2.5">
              {list.map((v) => {
                const unlocked = saveData.unlockedVehicles.includes(v.id);
                const selected = v.id === selectedId;
                return (
                  <button
                    key={v.id}
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectVehicle(v);
                    }}
                    className={`w-full text-left p-3.5 rounded-2xl border transition flex items-center justify-between cursor-pointer ${
                      selected
                        ? 'border-blue-500 bg-blue-50/70 shadow-sm'
                        : 'border-[#E2DFD7] bg-[#F5F3EE] hover:bg-[#EDEAE2]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="w-4 h-4 rounded-full border border-slate-300 shadow-sm shrink-0"
                        style={{ backgroundColor: v.color }}
                      />
                      <div>
                        <div className="font-bold text-sm text-[#1E293B]">{v.name}</div>
                        <div className="text-xs text-[#64748B]">
                          +{Math.round(v.topSpeedBonus * 3.8)} KM/H Top Speed ·{' '}
                          {Math.round((v.boostBonus - 1) * 100)}% Boost
                        </div>
                      </div>
                    </div>

                    {unlocked ? (
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          selected
                            ? 'bg-blue-600 text-white'
                            : 'bg-[#E2DFD7] text-[#1E293B]'
                        }`}
                      >
                        {selected ? 'EQUIPPED' : 'OWNED'}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs font-bold text-amber-800 bg-amber-100 border border-amber-200 px-2.5 py-1 rounded-full">
                        <Lock className="w-3 h-3" />
                        {v.cost}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {!isUnlocked ? (
              <button
                disabled={!canAfford}
                onClick={() => {
                  soundEngine.playShieldPickup();
                  onUnlockVehicle(previewVehicle);
                }}
                className={`w-full py-3.5 rounded-xl font-black uppercase tracking-wider text-sm transition flex items-center justify-center gap-2 ${
                  canAfford
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:brightness-105 cursor-pointer shadow-lg shadow-orange-500/25'
                    : 'bg-[#EDEAE2] text-[#64748B] border border-[#E2DFD7] cursor-not-allowed'
                }`}
              >
                <Coins className="w-4 h-4" />
                {canAfford
                  ? `Unlock for ${previewVehicle.cost} Coins`
                  : `Need ${previewVehicle.cost - saveData.coins} More Coins`}
              </button>
            ) : (
              <button
                onClick={() => {
                  soundEngine.playClick();
                  onClose();
                }}
                className="w-full py-3.5 rounded-xl font-black uppercase tracking-wider text-sm bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:brightness-105 shadow-lg shadow-blue-600/25 transition cursor-pointer"
              >
                Ready to Race
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [saveData, setSaveData] = useState(() => loadSaveData());
  const [gameStatus, setGameStatus] = useState('menu'); // 'menu' | 'playing' | 'paused_ad' | 'gameover'
  const [runId, setRunId] = useState(1);
  const [garageOpen, setGarageOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);

  // Live Run State
  const [targetLane, setTargetLane] = useState(1);
  const [isBoosting, setIsBoosting] = useState(false);
  const [isActuallyBoosting, setIsActuallyBoosting] = useState(false);
  const [isBraking, setIsBraking] = useState(false);
  const [cameraMode, setCameraMode] = useState('chase');
  const [score, setScore] = useState(0);
  const [runCoins, setRunCoins] = useState(0);
  const [multiplier, setMultiplier] = useState(1);
  const [speedKmh, setSpeedKmh] = useState(130);
  const [distanceM, setDistanceM] = useState(0);
  const [nitroPct, setNitroPct] = useState(100);
  const [dangerPct, setDangerPct] = useState(0);
  const [hasShield, setHasShield] = useState(false);
  const [hasMagnet, setHasMagnet] = useState(false);
  const [popupEvent, setPopupEvent] = useState(null);
  const [biomeToast, setBiomeToast] = useState(null);
  const [bustedReason, setBustedReason] = useState(false);
  const [reviveUsed, setReviveUsed] = useState(false);
  const [doubleCoinsUsed, setDoubleCoinsUsed] = useState(false);
  const [adOverlayText, setAdOverlayText] = useState('');
  const [isPaused, setIsPaused] = useState(false);

  // Multiplayer State
  const [mpLobbyOpen, setMpLobbyOpen] = useState(false);
  const [mpNickname, setMpNickname] = useState('Racer');
  const [mpRoomCode, setMpRoomCode] = useState('');
  const [mpIsHost, setMpIsHost] = useState(false);
  const [mpStatusText, setMpStatusText] = useState('');
  const [mpErrorText, setMpErrorText] = useState('');
  const [mpPlayers, setMpPlayers] = useState([]);
  const [isMultiplayerRun, setIsMultiplayerRun] = useState(false);
  const [raceSeed, setRaceSeed] = useState(0);
  const [sprintTimeLeft, setSprintTimeLeft] = useState(90);
  const [isSpectating, setIsSpectating] = useState(false);
  const [spectateTargetId, setSpectateTargetId] = useState(null);
  const [mpPodiumOpen, setMpPodiumOpen] = useState(false);
  const [mpRankings, setMpRankings] = useState([]);
  const [mpWinnerBonus, setMpWinnerBonus] = useState(0);

  const invincibleUntilRef = useRef(0);
  const magnetTimeoutRef = useRef(null);
  const multiplierRef = useRef(1);
  const scoreRef = useRef(0);
  const runCoinsRef = useRef(0);
  const runDistanceRef = useRef(0);
  const runNearMissRef = useRef(0);
  const touchStartXRef = useRef(null);

  const selectedVehicleId =
    saveData.selectedMode === 'bike' ? saveData.selectedBike : saveData.selectedCar;
  const currentVehicle = useMemo(
    () => getVehicleById(selectedVehicleId),
    [selectedVehicleId]
  );
  const currentVehicleStats = useMemo(
    () => getVehicleStats(currentVehicle, saveData),
    [currentVehicle, saveData]
  );

  useEffect(() => {
    soundEngine.setMuted(saveData.muted);
  }, [saveData.muted]);

  // Initialize Poki SDK v2 once on mount
  useEffect(() => {
    initPoki();
  }, []);

  // Sync vehicle choice into multiplayer lobby if connected
  useEffect(() => {
    if (mpRoomCode) {
      multiplayerManager.updateMyVehicle({
        vehicleId: currentVehicle.id,
        vehicleMode: currentVehicle.mode,
        vehicleColor: currentVehicle.color,
      });
    }
  }, [mpRoomCode, currentVehicle]);

  const updateSave = useCallback((updater) => {
    setSaveData((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      writeSaveData(next);
      return next;
    });
  }, []);

  const finishMultiplayerRace = useCallback(() => {
    gameplayStop();
    soundEngine.stopEngine();
    setIsBoosting(false);
    setIsActuallyBoosting(false);
    setIsBraking(false);
    setIsSpectating(false);

    const allPlayers = Array.from(multiplayerManager.players.values());
    const sorted = [...allPlayers].sort((a, b) => {
      const distA = a.state?.zDistance || 0;
      const distB = b.state?.zDistance || 0;
      if (Math.abs(distB - distA) > 1) return distB - distA;
      return (b.state?.score || 0) - (a.state?.score || 0);
    });

    const amWinner = sorted[0]?.id === multiplayerManager.myId && sorted.length > 1;
    const bonus = amWinner ? 300 : 0;
    if (bonus > 0) {
      soundEngine.playNewRecord();
    }

    updateSave((prev) => ({
      ...prev,
      coins: prev.coins + runCoinsRef.current + bonus,
      highScore: Math.max(prev.highScore, scoreRef.current),
      bestDistance: Math.max(prev.bestDistance || 0, runDistanceRef.current),
    }));

    setMpWinnerBonus(bonus);
    setMpRankings(sorted);
    setGameStatus('mp_podium');
    setMpPodiumOpen(true);
  }, [updateSave]);

  // Wire MultiplayerManager callbacks
  useEffect(() => {
    multiplayerManager.setCallbacks({
      onRosterChange: (list) => {
        setMpPlayers([...list]);
      },
      onStatusChange: (msg) => {
        setMpStatusText(msg);
        setMpErrorText('');
      },
      onJoinedRoom: (code) => {
        setMpRoomCode(code);
      },
      onError: (err) => {
        setMpErrorText(err);
        setMpStatusText('');
        if (!multiplayerManager.isHost) {
          setMpRoomCode('');
        }
      },
      onRoomClosed: (msg) => {
        setMpRoomCode('');
        setMpPlayers([]);
        setMpIsHost(false);
        setIsMultiplayerRun(false);
        setMpPodiumOpen(false);
        setGameStatus('menu');
        setMpErrorText(msg);
      },
      onRaceStart: (seed) => {
        setMpLobbyOpen(false);
        setMpPodiumOpen(false);
        setIsMultiplayerRun(true);
        setRaceSeed(seed);
        setSprintTimeLeft(90);
        setIsSpectating(false);
        setSpectateTargetId(null);
        soundEngine.init();
        soundEngine.startEngine();
        setTargetLane(1);
        setIsBoosting(false);
        setIsActuallyBoosting(false);
        setIsBraking(false);
        setScore(0);
        scoreRef.current = 0;
        setRunCoins(0);
        runCoinsRef.current = 0;
        runDistanceRef.current = 0;
        runNearMissRef.current = 0;
        setDistanceM(0);
        setNitroPct(100);
        setMultiplier(1);
        multiplierRef.current = 1;
        setHasShield(false);
        setHasMagnet(false);
        setPopupEvent(null);
        setBiomeToast(null);
        invincibleUntilRef.current = performance.now() / 1000 + 1.5;
        setRunId((r) => r + 1);
        setGameStatus('playing');
        setIsPaused(false);
        gameplayStart();
      },
      onRemoteState: () => {
        // Trigger lightweight React refresh for Live Position HUD / Spectator
        setMpPlayers(Array.from(multiplayerManager.players.values()));
      },
    });
  }, []);

  // 90-second Multiplayer Sprint Timer & Auto-Finish check
  useEffect(() => {
    if (!isMultiplayerRun || gameStatus !== 'playing') return;
    const timer = setInterval(() => {
      setSprintTimeLeft((prev) => {
        if (prev <= 1) {
          finishMultiplayerRace();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isMultiplayerRun, gameStatus, finishMultiplayerRace]);

  // Check if all multiplayer racers have crashed
  useEffect(() => {
    if (!isMultiplayerRun || gameStatus !== 'playing' || mpPlayers.length === 0) return;
    const active = mpPlayers.filter((p) => !p.state?.isCrashed);
    if (active.length === 0) {
      finishMultiplayerRace();
    } else if (isSpectating && !active.some((p) => p.id === spectateTargetId)) {
      setSpectateTargetId(active[0].id);
    }
  }, [isMultiplayerRun, gameStatus, mpPlayers, isSpectating, spectateTargetId, finishMultiplayerRace]);

  const updateMissionProgress = useCallback(
    (type, amount, mode = 'add') => {
      updateSave((prev) => {
        let changed = false;
        const nextMissions = prev.dailyMissions.map((m) => {
          if (m.type !== type || m.claimed) return m;
          const nextProg =
            mode === 'max'
              ? Math.max(m.progress, amount)
              : m.progress + amount;
          if (nextProg !== m.progress) {
            changed = true;
            return { ...m, progress: Math.min(m.target, nextProg) };
          }
          return m;
        });
        return changed ? { ...prev, dailyMissions: nextMissions } : prev;
      });
    },
    [updateSave]
  );

  const showPopup = useCallback((text) => {
    setPopupEvent({ id: Date.now() + Math.random(), text });
  }, []);

  const startNewRun = useCallback(() => {
    setIsMultiplayerRun(false);
    setRaceSeed(0);
    setIsSpectating(false);
    setSpectateTargetId(null);
    soundEngine.init();
    soundEngine.startEngine();
    setTargetLane(1);
    setIsBoosting(false);
    setIsActuallyBoosting(false);
    setIsBraking(false);
    setScore(0);
    scoreRef.current = 0;
    setRunCoins(0);
    runCoinsRef.current = 0;
    runDistanceRef.current = 0;
    runNearMissRef.current = 0;
    setDistanceM(0);
    setNitroPct(100);
    setDangerPct(18);
    setMultiplier(1);
    multiplierRef.current = 1;
    setHasShield(false);
    setHasMagnet(false);
    setBustedReason(false);
    setReviveUsed(false);
    setDoubleCoinsUsed(false);
    setPopupEvent(null);
    setBiomeToast(null);
    invincibleUntilRef.current = performance.now() / 1000 + 1.2;
    setRunId((r) => r + 1);
    setGameStatus('playing');
    setIsPaused(false);
    gameplayStart();
  }, []);

  const toggleMute = useCallback(() => {
    soundEngine.init();
    updateSave((prev) => ({ ...prev, muted: !prev.muted }));
  }, [updateSave]);

  const toggleCamera = useCallback(() => {
    soundEngine.playClick();
    setCameraMode((prev) => (prev === 'chase' ? 'cockpit' : 'chase'));
  }, []);

  const togglePause = useCallback(() => {
    if (gameStatus !== 'playing') return;
    setIsPaused((prev) => {
      const next = !prev;
      if (next) {
        gameplayStop();
        soundEngine.setAdMuted(true);
        setIsBoosting(false);
        setIsActuallyBoosting(false);
        setIsBraking(false);
      } else {
        soundEngine.setAdMuted(false);
        gameplayStart();
      }
      return next;
    });
  }, [gameStatus]);

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA';
      if (isTyping) return;

      if (e.key === 'Escape' && gameStatus === 'playing') {
        e.preventDefault();
        togglePause();
        return;
      }

      if (isPaused || garageOpen || controlsOpen || mpLobbyOpen) return;
      if (e.key === 'c' || e.key === 'C') {
        toggleCamera();
        return;
      }
      if (gameStatus !== 'playing') return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        setTargetLane((l) => Math.max(0, l - 1));
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        setTargetLane((l) => Math.min(2, l + 1));
      } else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        setIsBoosting(true);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setIsBraking(true);
      }
    };

    const onKeyUp = (e) => {
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        setIsBoosting(false);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        setIsBraking(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    gameStatus,
    isPaused,
    garageOpen,
    controlsOpen,
    mpLobbyOpen,
    toggleCamera,
    togglePause,
  ]);

  const handleTouchStart = (e) => {
    if (gameStatus !== 'playing') return;
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (gameStatus !== 'playing' || touchStartXRef.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) > 28) {
      if (dx < 0) setTargetLane((l) => Math.max(0, l - 1));
      else setTargetLane((l) => Math.min(2, l + 1));
    }
  };

  const handleHudUpdate = useCallback(
    ({
      speedKmh: spd,
      distanceDelta,
      totalDistance,
      nitroPct: nPct,
      dangerPct: dPct,
      policeSeconds,
      isActuallyBoosting: actBoost,
    }) => {
      setSpeedKmh(spd);
      setDistanceM(totalDistance);
      setNitroPct(nPct);
      setDangerPct(dPct);
      setIsActuallyBoosting(actBoost);
      runDistanceRef.current = totalDistance;

      const pointsGain = Math.round(distanceDelta * 1.4 * multiplierRef.current);
      scoreRef.current += pointsGain;
      setScore(scoreRef.current);

      if (currentVehicle.mode === 'bike') {
        updateMissionProgress('bike_distance', Math.round(distanceDelta), 'add');
      }
      if (saveData.selectedGameMode === 'police') {
        updateMissionProgress('police_seconds', policeSeconds, 'max');
      }
    },
    [currentVehicle.mode, saveData.selectedGameMode, updateMissionProgress]
  );

  const handleCoinPickup = useCallback(() => {
    soundEngine.playCoin();
    runCoinsRef.current += 1;
    setRunCoins(runCoinsRef.current);
    scoreRef.current += 15 * multiplierRef.current;
    setScore(scoreRef.current);
    updateMissionProgress('coins', 1, 'add');
  }, [updateMissionProgress]);

  const handlePowerupPickup = useCallback((type) => {
    if (type === 'shield') {
      soundEngine.playShieldPickup();
      setHasShield(true);
    } else if (type === 'magnet') {
      soundEngine.playMagnetPickup();
      setHasMagnet(true);
      if (magnetTimeoutRef.current) clearTimeout(magnetTimeoutRef.current);
      magnetTimeoutRef.current = setTimeout(() => {
        setHasMagnet(false);
      }, 9000);
    }
  }, []);

  const handleNearMiss = useCallback(() => {
    soundEngine.playNearMiss();
    const isBike = currentVehicle.mode === 'bike';
    const bonus = isBike ? 100 : 50;
    const nextMult = Math.min(5, multiplierRef.current + 1);
    multiplierRef.current = nextMult;
    setMultiplier(nextMult);

    scoreRef.current += bonus * nextMult;
    setScore(scoreRef.current);

    runNearMissRef.current += 1;
    updateMissionProgress('near_miss_run', runNearMissRef.current, 'max');
    showPopup(`NEAR MISS! +${bonus}${isBike ? ' (2X BIKE)' : ''}`);
  }, [currentVehicle.mode, showPopup, updateMissionProgress]);

  const handleRampLand = useCallback(() => {
    scoreRef.current += 100 * multiplierRef.current;
    setScore(scoreRef.current);
    updateMissionProgress('ramps', 1, 'add');
    showPopup('+100 AIR TIME!');
  }, [showPopup, updateMissionProgress]);

  const handleNitroPad = useCallback(() => {
    showPopup('+40% NITRO RECHARGE!');
  }, [showPopup]);

  const handleNewRecord = useCallback(() => {
    showPopup('NEW RECORD!');
  }, [showPopup]);

  const handlePoliceBonus = useCallback(() => {
    scoreRef.current += 250;
    setScore(scoreRef.current);
    showPopup('+250 ESCAPE BONUS!');
  }, [showPopup]);

  const handleBiomeChange = useCallback((biome) => {
    setBiomeToast(biome.name);
    setTimeout(() => {
      setBiomeToast((curr) => (curr === biome.name ? null : curr));
    }, 2600);
  }, []);

  const finalizeGameOver = useCallback(
    async (isBusted = false) => {
      gameplayStop();
      soundEngine.stopEngine();
      setIsBoosting(false);
      setIsActuallyBoosting(false);
      setIsBraking(false);
      setIsPaused(false);
      setBustedReason(isBusted);

      updateSave((prev) => ({
        ...prev,
        coins: prev.coins + runCoinsRef.current,
        highScore: Math.max(prev.highScore, scoreRef.current),
        bestDistance: Math.max(prev.bestDistance || 0, runDistanceRef.current),
      }));

      await commercialBreak(
        () => {
          soundEngine.setAdMuted(true);
          setAdOverlayText('Commercial Break...');
          setGameStatus('paused_ad');
        },
        () => {
          soundEngine.setAdMuted(false);
          setAdOverlayText('');
          setGameStatus('gameover');
        }
      );
    },
    [updateSave]
  );

  const handleCollision = useCallback(() => {
    if (hasShield) {
      soundEngine.playShieldBreak();
      setHasShield(false);
      invincibleUntilRef.current = performance.now() / 1000 + 2.0;
      return;
    }
    soundEngine.playCrash();
  }, [hasShield]);

  const handleBumperSave = useCallback(() => {
    soundEngine.playShieldBreak();
    showPopup('BUMPER SAVE! WATCH OUT!');
  }, [showPopup]);

  const handleCrashComplete = useCallback(() => {
    if (isMultiplayerRun) {
      const crashedState = {
        laneX: 0,
        zDistance: runDistanceRef.current,
        yJump: 0,
        leanAngle: 0,
        isBoosting: false,
        isCrashed: true,
        score: scoreRef.current,
      };
      multiplayerManager.sendLocalState(crashedState);

      const activeFriends = Array.from(multiplayerManager.players.values()).filter(
        (p) => p.id !== multiplayerManager.myId && !p.state?.isCrashed
      );
      if (activeFriends.length > 0) {
        soundEngine.stopEngine();
        setIsBoosting(false);
        setIsActuallyBoosting(false);
        setIsBraking(false);
        setIsSpectating(true);
        setSpectateTargetId(activeFriends[0].id);
        showPopup('CRASHED! SPECTATING FRIENDS');
      } else {
        finishMultiplayerRace();
      }
      return;
    }
    finalizeGameOver(false);
  }, [isMultiplayerRun, finishMultiplayerRace, finalizeGameOver, showPopup]);

  const handleBusted = useCallback(() => {
    soundEngine.playPoliceSirenBurst();
    finalizeGameOver(true);
  }, [finalizeGameOver]);

  const handleWatchAdRevive = async () => {
    if (reviveUsed) return;
    const rewarded = await rewardedBreak(
      () => {
        soundEngine.setAdMuted(true);
        setAdOverlayText('Watching Rewarded Ad...');
        setGameStatus('paused_ad');
      },
      () => {
        soundEngine.setAdMuted(false);
        setAdOverlayText('');
      }
    );

    if (rewarded) {
      setReviveUsed(true);
      setBustedReason(false);
      invincibleUntilRef.current = performance.now() / 1000 + 2.8;
      soundEngine.startEngine();
      setGameStatus('playing');
      gameplayStart();
    } else {
      setGameStatus('gameover');
    }
  };

  const handleDoubleCoins = async () => {
    if (doubleCoinsUsed || runCoins === 0) return;
    const rewarded = await rewardedBreak(
      () => {
        soundEngine.setAdMuted(true);
        setAdOverlayText('Watching Rewarded Ad for 2x Coins...');
        setGameStatus('paused_ad');
      },
      () => {
        soundEngine.setAdMuted(false);
        setAdOverlayText('');
      }
    );

    if (rewarded) {
      const extra = runCoinsRef.current;
      runCoinsRef.current *= 2;
      setRunCoins(runCoinsRef.current);
      setDoubleCoinsUsed(true);
      updateSave((prev) => ({
        ...prev,
        coins: prev.coins + extra,
      }));
    }
    setGameStatus('gameover');
  };

  const handleClaimMission = (missionId) => {
    const mission = saveData.dailyMissions.find((m) => m.id === missionId);
    if (!mission || mission.claimed || mission.progress < mission.target) return;
    soundEngine.playMissionClaim();
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins + mission.reward,
      dailyMissions: prev.dailyMissions.map((m) =>
        m.id === missionId ? { ...m, claimed: true } : m
      ),
    }));
  };

  const handleDoubleMissionReward = async (missionId) => {
    const mission = saveData.dailyMissions.find((m) => m.id === missionId);
    if (!mission || mission.claimed || mission.progress < mission.target) return;
    const prevStatus = gameStatus;
    const rewarded = await rewardedBreak(
      () => {
        soundEngine.setAdMuted(true);
        setAdOverlayText('Watching Rewarded Ad for 2x Mission Reward...');
        setGameStatus('paused_ad');
      },
      () => {
        soundEngine.setAdMuted(false);
        setAdOverlayText('');
      }
    );

    if (rewarded) {
      soundEngine.playMissionClaim();
      updateSave((prev) => ({
        ...prev,
        coins: prev.coins + mission.reward * 2,
        dailyMissions: prev.dailyMissions.map((m) =>
          m.id === missionId ? { ...m, claimed: true, doubled: true } : m
        ),
      }));
    }
    setGameStatus(prevStatus === 'paused_ad' ? 'menu' : prevStatus);
  };

  const handleMultiplayerStateTick = useCallback((partialState) => {
    multiplayerManager.sendLocalState({
      ...partialState,
      score: scoreRef.current,
    });
  }, []);

  const rivals = useMemo(
    () => mpPlayers.filter((p) => p.id !== multiplayerManager.myId),
    [mpPlayers]
  );

  const mpStandings = useMemo(() => {
    if (!isMultiplayerRun || mpPlayers.length === 0) return null;
    const sorted = [...mpPlayers].sort(
      (a, b) => (b.state?.zDistance || 0) - (a.state?.zDistance || 0)
    );
    const myIdx = sorted.findIndex((p) => p.id === multiplayerManager.myId);
    const myPos = myIdx >= 0 ? myIdx + 1 : 1;
    const leaderDist = sorted[0]?.state?.zDistance || 0;
    const secondDist = sorted[1]?.state?.zDistance || 0;
    const myDist = sorted[myIdx]?.state?.zDistance || 0;
    const gapText =
      myPos === 1 && sorted.length > 1
        ? `Ahead by ${Math.max(0, Math.round(myDist - secondDist))}m`
        : myPos > 1
          ? `Behind by ${Math.max(0, Math.round(leaderDist - myDist))}m`
          : 'Leading';
    return {
      pos: myPos,
      total: sorted.length,
      gapText,
    };
  }, [isMultiplayerRun, mpPlayers]);

  const effectiveGameStatus = isPaused ? 'paused' : gameStatus;

  return (
    <div
      className="relative w-[100dvw] h-[100dvh] overflow-hidden bg-[#FAF9F6] select-none touch-none"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* 3D Game Canvas */}
      <div className="absolute inset-0">
        <Canvas
          shadows
          dpr={[1, 1.5]}
          performance={{ min: 0.5 }}
          gl={{ antialias: true, powerPreference: 'high-performance', stencil: false }}
          camera={{ position: [0, 3.6, 8.2], fov: 62 }}
        >
          <GameScene
            gameStatus={effectiveGameStatus}
          gameMode={isMultiplayerRun ? 'multiplayer' : saveData.selectedGameMode}
          runId={runId}
          raceSeed={raceSeed}
          rivals={rivals}
          isSpectating={isSpectating}
          spectateTargetId={spectateTargetId}
          vehicle={currentVehicle}
          vehicleStats={currentVehicleStats}
          targetLane={targetLane}
          isBoosting={isBoosting}
          isBraking={isBraking}
          cameraMode={cameraMode}
          hasShield={hasShield}
          hasMagnet={hasMagnet}
          weatherEnabled={saveData.weatherEnabled ?? true}
          bestDistance={isMultiplayerRun ? 0 : saveData.bestDistance || 0}
          invincibleUntilRef={invincibleUntilRef}
          onHudUpdate={handleHudUpdate}
          onMultiplayerStateTick={handleMultiplayerStateTick}
          onCoinPickup={handleCoinPickup}
          onPowerupPickup={handlePowerupPickup}
          onCollision={handleCollision}
          onBumperSave={handleBumperSave}
          onCrashComplete={handleCrashComplete}
          onBusted={handleBusted}
          onNearMiss={handleNearMiss}
          onBiomeChange={handleBiomeChange}
          onRampLand={handleRampLand}
          onNitroPad={handleNitroPad}
          onNewRecord={handleNewRecord}
          onPoliceBonus={handlePoliceBonus}
        />
      </Canvas>
      </div>

      {/* Wind Speed Lines during Nitro / Wheelie Boost */}
      {gameStatus === 'playing' && isActuallyBoosting && (
        <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
          {[8, 16, 84, 92].map((leftPct, idx) => (
            <div
              key={idx}
              className="absolute top-0 w-0.5 h-32 bg-white/60 rounded-full animate-wind-streak"
              style={{
                left: `${leftPct}%`,
                animationDelay: `${idx * 0.09}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Warm Frosted-Ivory Top HUD + Sub-Bars (Zero Overlap on Any Screen) */}
      <div className="fixed top-2.5 left-2.5 right-2.5 z-20 flex flex-col gap-1.5 pointer-events-none">
        <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
          <div className="flex items-center gap-2 sm:gap-3.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-2xl bg-[#FAF9F6]/90 backdrop-blur-md border border-[#E2DFD7] shadow-lg text-[#1E293B] pointer-events-auto">
            <div>
              <div className="text-[9px] sm:text-[10px] uppercase tracking-widest text-[#64748B] font-bold">
                Score
              </div>
              <div className="text-sm sm:text-xl font-black text-[#1E293B] tabular-nums leading-tight">
                {score.toLocaleString()}
              </div>
            </div>

            <div className="h-6 sm:h-7 w-px bg-[#E2DFD7]" />

            <div className="flex items-center gap-1 sm:gap-1.5">
              <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500" />
              <span className="text-xs sm:text-base font-extrabold text-[#1E293B] tabular-nums">
                {gameStatus === 'playing' ? runCoins : saveData.coins}
              </span>
            </div>

            <div className="h-6 sm:h-7 w-px bg-[#E2DFD7]" />

            <div className="px-1.5 sm:px-2 py-0.5 rounded-lg bg-rose-50 border border-rose-200 text-[#E06D53] font-black text-[11px] sm:text-sm">
              {multiplier}x
            </div>

            <div className="hidden sm:flex items-center gap-1.5 pl-1 text-blue-600 font-black text-sm tabular-nums">
              <Gauge className="w-4 h-4" />
              <span>{gameStatus === 'playing' ? speedKmh : 0} KM/H</span>
            </div>

            {gameStatus === 'playing' && (
              <>
                <div className="hidden md:block h-7 w-px bg-[#E2DFD7]" />
                <div className="hidden md:block text-xs font-bold text-[#64748B] tabular-nums">
                  {distanceM}m
                </div>
              </>
            )}
          </div>

          {/* Active Powerups + Utility Controls */}
          <div className="flex items-center gap-1 sm:gap-2 pointer-events-auto">
            {hasShield && (
              <div className="flex items-center gap-1 px-2 py-1.5 rounded-xl bg-[#FAF9F6]/90 backdrop-blur-md border border-blue-200 shadow-lg text-blue-600 text-xs font-bold">
                <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">SHIELD</span>
              </div>
            )}
            {hasMagnet && (
              <div className="flex items-center gap-1 px-2 py-1.5 rounded-xl bg-[#FAF9F6]/90 backdrop-blur-md border border-rose-200 shadow-lg text-[#E06D53] text-xs font-bold">
                <Magnet className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">MAGNET</span>
              </div>
            )}

            {gameStatus === 'playing' && (
              <button
                onClick={togglePause}
                className="flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-2 rounded-xl bg-[#FAF9F6]/90 hover:bg-white backdrop-blur-md border border-[#E2DFD7] shadow-lg text-xs font-bold text-[#1E293B] transition cursor-pointer"
                title="Pause (Esc)"
                aria-label="Pause Game"
              >
                <Pause className="w-4 h-4 text-blue-600" />
                <span className="hidden lg:inline">Pause</span>
              </button>
            )}

            <button
              onClick={() => {
                soundEngine.playClick();
                setControlsOpen(true);
              }}
              className="p-1.5 sm:p-2 rounded-xl bg-[#FAF9F6]/90 hover:bg-white backdrop-blur-md border border-[#E2DFD7] shadow-lg text-[#1E293B] transition cursor-pointer"
              title="Controls & Tips"
              aria-label="Controls and Tips"
            >
              <HelpCircle className="w-4 h-4 text-blue-600" />
            </button>

            <button
              onClick={toggleCamera}
              className="flex items-center gap-1.5 p-1.5 sm:px-3 sm:py-2 rounded-xl bg-[#FAF9F6]/90 hover:bg-white backdrop-blur-md border border-[#E2DFD7] shadow-lg text-xs font-bold text-[#1E293B] transition cursor-pointer"
              title="Switch Camera (C)"
            >
              <Camera className="w-4 h-4 text-blue-600" />
              <span className="hidden sm:inline">
                {cameraMode === 'chase' ? 'Chase Cam' : 'Cockpit Cam'}
              </span>
            </button>

            <button
              onClick={() => {
                soundEngine.playClick();
                updateSave((prev) => ({
                  ...prev,
                  weatherEnabled: !(prev.weatherEnabled ?? true),
                }));
              }}
              className={`flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-2 rounded-xl backdrop-blur-md border shadow-lg text-xs font-bold transition cursor-pointer ${
                (saveData.weatherEnabled ?? true)
                  ? 'bg-[#FAF9F6]/90 hover:bg-white border-[#E2DFD7] text-[#1E293B]'
                  : 'bg-[#EDEAE2] border-[#E2DFD7] text-[#64748B]'
              }`}
              title="Weather FX: On/Off"
            >
              <CloudSnow className="w-4 h-4 text-blue-600" />
              <span className="hidden xl:inline">
                {(saveData.weatherEnabled ?? true) ? 'FX: On' : 'FX: Off'}
              </span>
            </button>

            <button
              onClick={toggleMute}
              className="p-1.5 sm:p-2 rounded-xl bg-[#FAF9F6]/90 hover:bg-white backdrop-blur-md border border-[#E2DFD7] shadow-lg text-[#1E293B] transition cursor-pointer"
              aria-label={saveData.muted ? 'Unmute audio' : 'Mute audio'}
            >
              {saveData.muted ? (
                <VolumeX className="w-4 h-4 text-rose-500" />
              ) : (
                <Volume2 className="w-4 h-4 text-blue-600" />
              )}
            </button>
          </div>
        </div>

        {/* Nitro Energy Bar, Speed (Mobile), Police Danger & Multiplayer Standings */}
        {gameStatus === 'playing' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#FAF9F6]/85 backdrop-blur-md border border-[#E2DFD7] shadow-md">
              <Zap className="w-3.5 h-3.5 text-orange-500" />
              <div className="w-16 sm:w-28 h-2 rounded-full bg-[#EDEAE2] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-orange-500 to-rose-500 transition-all duration-100"
                  style={{ width: `${nitroPct}%` }}
                />
              </div>
              <span className="text-[10px] font-black text-[#1E293B] tabular-nums">
                {nitroPct}%
              </span>
            </div>

            <div className="flex sm:hidden items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FAF9F6]/85 backdrop-blur-md border border-[#E2DFD7] shadow-md text-blue-600 font-black text-[11px] tabular-nums">
              <Gauge className="w-3 h-3" />
              <span>{speedKmh} KM/H</span>
            </div>

            {saveData.selectedGameMode === 'police' && !isMultiplayerRun && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#FAF9F6]/85 backdrop-blur-md border border-rose-200 shadow-md">
                <Siren className="w-3.5 h-3.5 text-rose-600 animate-pulse" />
                <div className="w-16 sm:w-28 h-2 rounded-full bg-[#EDEAE2] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-600 transition-all duration-150"
                    style={{ width: `${dangerPct}%` }}
                  />
                </div>
                <span className="text-[10px] font-black text-rose-600 uppercase">
                  Police
                </span>
              </div>
            )}

            {isMultiplayerRun && mpStandings && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#FAF9F6]/90 backdrop-blur-md border border-blue-200 shadow-md pointer-events-auto">
                <Trophy className="w-3.5 h-3.5 text-amber-500" />
                <span className="text-[11px] font-black text-[#1E293B]">
                  {mpStandings.pos}
                  {mpStandings.pos === 1
                    ? 'st'
                    : mpStandings.pos === 2
                      ? 'nd'
                      : mpStandings.pos === 3
                        ? 'rd'
                        : 'th'}{' '}
                  / {mpStandings.total} · {mpStandings.gapText}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 text-[10px] font-black tabular-nums">
                  {sprintTimeLeft}s
                </span>
              </div>
            )}

            {isMultiplayerRun && isSpectating && (
              <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-blue-600 text-white shadow-lg pointer-events-auto">
                <span className="text-[10px] font-black uppercase">Spectating</span>
                <button
                  onClick={() => {
                    const active = rivals.filter((r) => !r.state?.isCrashed);
                    if (active.length === 0) return;
                    const idx = active.findIndex((r) => r.id === spectateTargetId);
                    setSpectateTargetId(active[(idx + 1) % active.length].id);
                  }}
                  className="px-2 py-0.5 rounded-lg bg-white/20 hover:bg-white/30 text-[10px] font-bold cursor-pointer"
                >
                  Next Racer
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Biome Transition Toast Banner */}
      {biomeToast && gameStatus === 'playing' && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FAF9F6]/95 backdrop-blur-md border border-[#E2DFD7] shadow-lg text-xs font-black uppercase tracking-wider text-[#1E293B]">
            <MapPin className="w-3.5 h-3.5 text-blue-600" />
            <span>{biomeToast}</span>
          </div>
        </div>
      )}

      {/* Floating Event Popup (Near Miss, Air Time, Nitro Pad, New Record, Escape Bonus) */}
      {popupEvent && gameStatus === 'playing' && (
        <div
          key={popupEvent.id}
          className="fixed top-28 left-1/2 z-20 pointer-events-none animate-near-miss"
        >
          <div className="px-4 py-1.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black text-sm sm:text-base tracking-wider shadow-xl whitespace-nowrap">
            {popupEvent.text}
          </div>
        </div>
      )}

      {/* Gameplay Controls: Bottom-Left Brake + Steer, Bottom-Right Nitro/Wheelie */}
      {gameStatus === 'playing' && (
        <>
          <div className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 sm:left-4 z-20 flex items-end gap-1.5 sm:gap-2">
            <button
              onPointerDown={() => setIsBraking(true)}
              onPointerUp={() => setIsBraking(false)}
              onPointerLeave={() => setIsBraking(false)}
              onPointerCancel={() => setIsBraking(false)}
              className={`flex flex-col items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border font-black text-[10px] sm:text-xs tracking-wider uppercase transition active:scale-95 cursor-pointer shadow-lg touch-none ${
                isBraking
                  ? 'bg-rose-600 border-rose-700 text-white ring-4 ring-rose-300/60'
                  : 'bg-[#FAF9F6]/90 backdrop-blur-md border-[#E2DFD7] text-[#1E293B] hover:bg-white'
              }`}
            >
              <OctagonAlert className={`w-5 h-5 sm:w-6 sm:h-6 mb-0.5 sm:mb-1 ${isBraking ? 'text-white' : 'text-[#E06D53]'}`} />
              <span>BRAKE</span>
            </button>

            <div className="flex sm:hidden items-center gap-1.5">
              <button
                onPointerDown={() => setTargetLane((l) => Math.max(0, l - 1))}
                className="w-12 h-12 rounded-2xl bg-[#FAF9F6]/90 backdrop-blur-md border border-[#E2DFD7] shadow-lg flex items-center justify-center text-[#1E293B] active:scale-95 touch-none"
                aria-label="Steer Left"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                onPointerDown={() => setTargetLane((l) => Math.min(2, l + 1))}
                className="w-12 h-12 rounded-2xl bg-[#FAF9F6]/90 backdrop-blur-md border border-[#E2DFD7] shadow-lg flex items-center justify-center text-[#1E293B] active:scale-95 touch-none"
                aria-label="Steer Right"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>

            <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FAF9F6]/90 backdrop-blur-md border border-[#E2DFD7] shadow-lg text-[11px] font-semibold text-[#64748B]">
              <span>A / D: Steer</span>
              <span>·</span>
              <span>S: Brake</span>
              <span>·</span>
              <span>W / Space: {currentVehicle.mode === 'bike' ? 'Wheelie' : 'Nitro'}</span>
              <span>·</span>
              <span>C: Cam</span>
            </div>
          </div>

          <button
            onPointerDown={() => setIsBoosting(true)}
            onPointerUp={() => setIsBoosting(false)}
            onPointerLeave={() => setIsBoosting(false)}
            onPointerCancel={() => setIsBoosting(false)}
            className={`fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-3 sm:right-4 z-20 flex flex-col items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-full font-black text-[10px] sm:text-xs tracking-wider uppercase transition active:scale-95 cursor-pointer bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-xl touch-none ${
              isActuallyBoosting
                ? 'ring-4 ring-orange-300 scale-105 brightness-110'
                : 'hover:brightness-105'
            }`}
          >
            {currentVehicle.mode === 'bike' ? (
              <Flame className="w-6 h-6 sm:w-7 sm:h-7 mb-0.5 sm:mb-1" />
            ) : (
              <Zap className="w-6 h-6 sm:w-7 sm:h-7 mb-0.5 sm:mb-1" />
            )}
            <span>{currentVehicle.mode === 'bike' ? 'WHEELIE' : 'NITRO'}</span>
          </button>
        </>
      )}

      {/* Main Menu Overlay - Fully Responsive */}
      {gameStatus === 'menu' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-gradient-to-t from-[#FAF9F6]/75 via-[#FAF9F6]/25 to-transparent p-3 overflow-y-auto">
          <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-3xl border border-[#E2DFD7] bg-[#FAF9F6]/92 backdrop-blur-md p-4 sm:p-5 shadow-2xl text-center space-y-2.5 text-[#1E293B] my-auto">
            <div>
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-600 text-[10px] font-bold uppercase tracking-widest mb-1">
                <Sparkles className="w-3 h-3" />
                Daylight Highway Racer
              </div>
              <h1 className="text-3xl sm:text-4xl font-black italic tracking-tight text-[#1E293B]">
                TURBO RUSH <span className="text-blue-600">3D</span>
              </h1>
            </div>

            {/* Game Mode Selector */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                onClick={() => {
                  soundEngine.playClick();
                  updateSave({ selectedGameMode: 'endless' });
                }}
                className={`flex items-center justify-center gap-1 py-2 rounded-xl font-bold text-[11px] uppercase tracking-wider transition cursor-pointer ${
                  saveData.selectedGameMode === 'endless'
                    ? 'bg-[#1E293B] text-white shadow-sm'
                    : 'bg-[#EDEAE2] text-[#64748B] hover:bg-[#E2DFD7]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Endless
              </button>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  updateSave({ selectedGameMode: 'police' });
                }}
                className={`flex items-center justify-center gap-1 py-2 rounded-xl font-bold text-[11px] uppercase tracking-wider transition cursor-pointer ${
                  saveData.selectedGameMode === 'police'
                    ? 'bg-rose-600 text-white shadow-sm shadow-rose-600/25'
                    : 'bg-[#EDEAE2] text-[#64748B] hover:bg-[#E2DFD7]'
                }`}
              >
                <Siren className="w-3.5 h-3.5" />
                Police
              </button>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setMpErrorText('');
                  setMpLobbyOpen(true);
                }}
                className="flex items-center justify-center gap-1 py-2 rounded-xl font-bold text-[11px] uppercase tracking-wider transition cursor-pointer bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700"
              >
                <Users className="w-3.5 h-3.5" />
                VS Friends
              </button>
            </div>

            {/* Vehicle Type Toggle */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  soundEngine.playClick();
                  updateSave({ selectedMode: 'car' });
                }}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-xl font-bold text-xs sm:text-sm transition cursor-pointer ${
                  saveData.selectedMode === 'car'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                    : 'bg-[#EDEAE2] text-[#64748B] hover:bg-[#E2DFD7]'
                }`}
              >
                <Car className="w-4 h-4" />
                Car Mode
              </button>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  updateSave({ selectedMode: 'bike' });
                }}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-xl font-bold text-xs sm:text-sm transition cursor-pointer ${
                  saveData.selectedMode === 'bike'
                    ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-sm'
                    : 'bg-[#EDEAE2] text-[#64748B] hover:bg-[#E2DFD7]'
                }`}
              >
                <Bike className="w-4 h-4" />
                Bike Mode
              </button>
            </div>

            {/* Equipped Vehicle & Best Score */}
            <div className="flex items-center justify-between px-3.5 py-2 rounded-2xl bg-[#F5F3EE] border border-[#E2DFD7] text-left">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold">
                  {currentVehicle.mode === 'bike' ? 'Superbike' : 'Sports Car'}
                </div>
                <div className="font-black text-[#1E293B] text-sm sm:text-base">
                  {currentVehicle.name}
                </div>
              </div>
              <div className="text-right">
                <div className="flex items-center justify-end gap-1 text-[10px] uppercase tracking-wider text-amber-600 font-bold">
                  <Trophy className="w-3 h-3" />
                  Best
                </div>
                <div className="font-black text-[#1E293B] text-sm sm:text-base tabular-nums">
                  {saveData.highScore.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Daily Missions Collapsible Pill */}
            <DailyMissionsCard
              saveData={saveData}
              onClaimMission={handleClaimMission}
              onDoubleMissionReward={handleDoubleMissionReward}
            />

            {/* Compact How-to-Play Strip */}
            <div className="rounded-2xl border border-[#E2DFD7] bg-[#F5F3EE]/90 px-3 py-2 text-[11px] text-[#64748B]">
              <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 font-medium">
                <span>
                  <kbd className="px-1.5 py-0.5 rounded bg-[#EDEAE2] text-[#1E293B] font-bold">A/D</kbd> Steer
                </span>
                <span>
                  <kbd className="px-1.5 py-0.5 rounded bg-[#EDEAE2] text-[#1E293B] font-bold">W/Space</kbd> Boost
                </span>
                <span>
                  <kbd className="px-1.5 py-0.5 rounded bg-[#EDEAE2] text-[#1E293B] font-bold">S</kbd> Brake
                </span>
                <span>
                  <kbd className="px-1.5 py-0.5 rounded bg-[#EDEAE2] text-[#1E293B] font-bold">C</kbd> Cam
                </span>
              </div>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setControlsOpen(true);
                }}
                className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
              >
                <HelpCircle className="w-3 h-3" />
                How to Play &amp; Scoring Tips
              </button>
            </div>

            {/* Primary Actions */}
            <div className="grid grid-cols-3 gap-2 pt-0.5">
              <button
                onClick={startNewRun}
                className="col-span-2 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black text-base uppercase tracking-wider shadow-lg shadow-blue-600/30 hover:brightness-105 active:scale-[0.98] transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                Start Race
              </button>

              <button
                onClick={() => {
                  soundEngine.playClick();
                  setGarageOpen(true);
                }}
                className="col-span-1 py-3 rounded-2xl bg-[#EDEAE2] hover:bg-[#E2DFD7] border border-[#E2DFD7] text-[#1E293B] font-bold text-xs uppercase tracking-wider transition flex flex-col items-center justify-center gap-0.5 cursor-pointer"
              >
                <Wrench className="w-4 h-4 text-blue-600" />
                <span>Garage</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {gameStatus === 'gameover' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/35 backdrop-blur-md p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-3xl border border-[#E2DFD7] bg-[#FAF9F6]/95 backdrop-blur-md p-5 sm:p-6 shadow-2xl text-center space-y-4 text-[#1E293B] my-auto">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-[#E06D53] mb-1">
                {bustedReason ? 'Police Intercepted!' : 'Wipeout'}
              </div>
              <h2 className="text-3xl font-black uppercase tracking-tight text-[#1E293B]">
                {bustedReason ? 'BUSTED!' : 'Game Over'}
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#F5F3EE] border border-[#E2DFD7]">
                <div className="text-xs text-[#64748B] uppercase font-bold">Final Score</div>
                <div className="text-2xl font-black text-[#1E293B] tabular-nums">
                  {score.toLocaleString()}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F5F3EE] border border-[#E2DFD7]">
                <div className="text-xs text-[#64748B] uppercase font-bold">Coins Earned</div>
                <div className="text-2xl font-black text-amber-600 tabular-nums flex items-center justify-center gap-1.5">
                  <Coins className="w-5 h-5 text-amber-500" />
                  +{runCoins}
                </div>
              </div>
            </div>

            {/* Daily Missions Card on Game Over */}
            <DailyMissionsCard
              saveData={saveData}
              onClaimMission={handleClaimMission}
              onDoubleMissionReward={handleDoubleMissionReward}
            />

            {/* Rewarded Ad Hooks */}
            <div className="space-y-2">
              {!reviveUsed && (
                <button
                  onClick={handleWatchAdRevive}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-black text-sm uppercase tracking-wider hover:brightness-105 transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-500/25"
                >
                  <Tv className="w-4 h-4" />
                  Watch Ad to Revive (1x)
                </button>
              )}

              {!doubleCoinsUsed && runCoins > 0 && (
                <button
                  onClick={handleDoubleCoins}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 text-white font-black text-sm uppercase tracking-wider hover:brightness-105 transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-orange-500/25"
                >
                  <Coins className="w-4 h-4" />
                  Watch Ad for 2x Coins (+{runCoins})
                </button>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  onClick={startNewRun}
                  className="py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black text-sm uppercase tracking-wider hover:brightness-105 transition flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-blue-600/25"
                >
                  <RotateCcw className="w-4 h-4" />
                  Play Again
                </button>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setGameStatus('menu');
                  }}
                  className="py-3 rounded-xl bg-[#EDEAE2] hover:bg-[#E2DFD7] text-[#1E293B] font-bold text-sm uppercase tracking-wider transition cursor-pointer"
                >
                  Main Menu
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Ad Pause Overlay */}
      {gameStatus === 'paused_ad' && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FAF9F6]/95 backdrop-blur-md text-[#1E293B]">
          <Tv className="w-12 h-12 text-blue-600 animate-pulse mb-3" />
          <div className="text-lg font-black tracking-wider uppercase text-[#1E293B]">
            {adOverlayText || 'Ad Playing...'}
          </div>
          <div className="text-xs text-[#64748B] mt-1 font-medium">
            Audio muted &amp; gameplay paused
          </div>
        </div>
      )}

      {/* Standard Pause Modal (Esc or Pause button) */}
      {isPaused && gameStatus === 'playing' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/35 backdrop-blur-md p-4">
          <div className="w-full max-w-sm rounded-3xl border border-[#E2DFD7] bg-[#FAF9F6]/95 backdrop-blur-md p-6 shadow-2xl text-center space-y-4 text-[#1E293B]">
            <h2 className="text-2xl font-black uppercase tracking-tight">Game Paused</h2>
            <div className="space-y-2.5">
              <button
                onClick={togglePause}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black text-sm uppercase tracking-wider cursor-pointer hover:brightness-105 transition flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-current" />
                Resume Race
              </button>
              <button
                onClick={() => {
                  setIsPaused(false);
                  soundEngine.setAdMuted(false);
                  startNewRun();
                }}
                className="w-full py-3 rounded-xl bg-[#EDEAE2] hover:bg-[#E2DFD7] text-[#1E293B] font-bold text-sm uppercase tracking-wider cursor-pointer transition flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Restart
              </button>
              <button
                onClick={() => {
                  gameplayStop();
                  soundEngine.stopEngine();
                  soundEngine.setAdMuted(false);
                  setIsPaused(false);
                  setGameStatus('menu');
                }}
                className="w-full py-2.5 rounded-xl bg-white border border-[#E2DFD7] hover:bg-[#F5F3EE] text-[#64748B] font-bold text-xs uppercase tracking-wider cursor-pointer transition"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      <ControlsModal isOpen={controlsOpen} onClose={() => setControlsOpen(false)} />

      <MultiplayerLobbyModal
        isOpen={mpLobbyOpen}
        onClose={() => setMpLobbyOpen(false)}
        roomCode={mpRoomCode}
        isHost={mpIsHost}
        statusText={mpStatusText}
        errorText={mpErrorText}
        players={mpPlayers}
        nickname={mpNickname}
        onNicknameChange={setMpNickname}
        onCreateRoom={() => {
          setMpIsHost(true);
          const code = multiplayerManager.createRoom({
            name: mpNickname || 'Host',
            vehicleId: currentVehicle.id,
            vehicleMode: currentVehicle.mode,
            vehicleColor: currentVehicle.color,
          });
          setMpRoomCode(code);
        }}
        onJoinRoom={(code) => {
          setMpIsHost(false);
          setMpErrorText('');
          multiplayerManager.joinRoom(code, {
            name: mpNickname || 'Racer',
            vehicleId: currentVehicle.id,
            vehicleMode: currentVehicle.mode,
            vehicleColor: currentVehicle.color,
          });
        }}
        onStartRace={() => {
          multiplayerManager.startRace(false);
        }}
        onLeaveRoom={() => {
          multiplayerManager.destroy();
          setMpRoomCode('');
          setMpPlayers([]);
          setMpIsHost(false);
          setMpStatusText('');
          setMpErrorText('');
        }}
      />

      <MultiplayerPodiumModal
        isOpen={mpPodiumOpen}
        rankings={mpRankings}
        myId={multiplayerManager.myId}
        isHost={mpIsHost}
        winnerBonus={mpWinnerBonus}
        onPlayRematch={() => {
          multiplayerManager.startRace(true);
        }}
        onLeaveToMenu={() => {
          multiplayerManager.destroy();
          setMpPodiumOpen(false);
          setMpRoomCode('');
          setMpPlayers([]);
          setMpIsHost(false);
          setIsMultiplayerRun(false);
          setGameStatus('menu');
        }}
      />

      <GarageModal
        isOpen={garageOpen}
        onClose={() => setGarageOpen(false)}
        saveData={saveData}
        onSelectMode={(mode) => updateSave({ selectedMode: mode })}
        onSelectVehicle={(v) => {
          if (v.mode === 'bike') {
            updateSave({ selectedBike: v.id });
          } else {
            updateSave({ selectedCar: v.id });
          }
        }}
        onUnlockVehicle={(v) => {
          updateSave((prev) => {
            if (prev.coins < v.cost || prev.unlockedVehicles.includes(v.id)) {
              return prev;
            }
            return {
              ...prev,
              coins: prev.coins - v.cost,
              unlockedVehicles: [...prev.unlockedVehicles, v.id],
              ...(v.mode === 'bike' ? { selectedBike: v.id } : { selectedCar: v.id }),
            };
          });
        }}
        onUpgradeStat={(vehicleId, statKey, cost) => {
          updateSave((prev) => {
            if (prev.coins < cost) return prev;
            const current = getVehicleUpgrades(prev, vehicleId);
            if (current[statKey] >= MAX_UPGRADE_LEVEL) return prev;
            return {
              ...prev,
              coins: prev.coins - cost,
              vehicleUpgrades: {
                ...prev.vehicleUpgrades,
                [vehicleId]: {
                  ...current,
                  [statKey]: current[statKey] + 1,
                },
              },
            };
          });
        }}
      />
    </div>
  );
}
