import React, { useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import PlayerVehicle from './PlayerVehicle';
import TrafficManager from './TrafficManager';
import RivalVehicles from './RivalVehicles';
import {
  CrashSparks,
  PoliceInterceptors,
  RoadDustAndSmoke,
  SkidMarks,
  WeatherParticles,
} from './EffectsManager';
import { BIOMES, LANES, ROAD_WIDTH } from '../utils/gameData';
import { createSeededRng } from '../utils/multiplayerManager';
import { soundEngine } from '../utils/soundEngine';

function createAsphaltTextures() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Base warm-charcoal asphalt
  ctx.fillStyle = '#3B4252';
  ctx.fillRect(0, 0, size, size);

  // Subtle darker tire-wear tracks in each of the 3 lanes
  const trackCenters = [size * 0.2, size * 0.5, size * 0.8];
  trackCenters.forEach((cx) => {
    const grad = ctx.createLinearGradient(cx - 48, 0, cx + 48, 0);
    grad.addColorStop(0, 'rgba(20, 24, 34, 0)');
    grad.addColorStop(0.3, 'rgba(20, 24, 34, 0.28)');
    grad.addColorStop(0.5, 'rgba(20, 24, 34, 0.12)');
    grad.addColorStop(0.7, 'rgba(20, 24, 34, 0.28)');
    grad.addColorStop(1, 'rgba(20, 24, 34, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 48, 0, 96, size);
  });

  // Fine asphalt aggregate grain
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const shade = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.18)';
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, 2, 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 24);
  map.anisotropy = 4;

  return map;
}

const DASH_COUNT = 22;
const DASH_SPACING = 11;
const CURB_COUNT = 34;
const CURB_LENGTH = 6;
const GANTRY_COUNT = 12;
const GANTRY_SPACING = 22;
const BUILDING_COUNT = 24;
const TREE_COUNT = 18;
const COIN_POOL_SIZE = 18;
const POWERUP_POOL_SIZE = 3;
const RAMP_POOL_SIZE = 2;
const PAD_POOL_SIZE = 2;

function HighwayEnvironment({ speedRef, gameStatus, biomeIndex }) {
  const dashRefs = useRef([]);
  const curbRefs = useRef([]);
  const gantryRefs = useRef([]);
  const buildingRefs = useRef([]);
  const treeRefs = useRef([]);
  const asphaltMap = useMemo(() => createAsphaltTextures(), []);

  const dashes = useMemo(
    () => Array.from({ length: DASH_COUNT }, (_, i) => -i * DASH_SPACING + 20),
    []
  );
  const curbs = useMemo(
    () => Array.from({ length: CURB_COUNT }, (_, i) => -i * CURB_LENGTH + 20),
    []
  );
  const gantries = useMemo(
    () => Array.from({ length: GANTRY_COUNT }, (_, i) => -i * GANTRY_SPACING + 20),
    []
  );

  const buildings = useMemo(() => {
    const tones = ['#E5E2DC', '#D6D3CD', '#EAE7E1'];
    return Array.from({ length: BUILDING_COUNT }, (_, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (13 + (i % 4) * 5);
      const height = 9 + ((i * 7) % 22);
      const width = 4.5 + ((i * 3) % 5);
      const depth = 4.5 + ((i * 5) % 6);
      const z = -Math.floor(i / 2) * 19 + 10;
      return {
        id: i,
        x,
        height,
        width,
        depth,
        z,
        color: tones[i % tones.length],
        trimColor: i % 4 === 0 ? '#E06D53' : '#C9C5BD',
      };
    });
  }, []);

  const trees = useMemo(() => {
    return Array.from({ length: TREE_COUNT }, (_, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (8.2 + (i % 3) * 1.4);
      const z = -Math.floor(i / 2) * 18 + 14;
      const scale = 0.85 + (i % 3) * 0.22;
      return { id: i, x, z, scale };
    });
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const speed = gameStatus === 'playing' ? speedRef.current : gameStatus === 'menu' ? 12 : 0;

    // Scroll procedural asphalt grain & tire-wear tracks at exact road speed
    asphaltMap.offset.y -= (speed * dt) / (260 / 24);

    for (let i = 0; i < DASH_COUNT; i++) {
      dashes[i] += speed * dt;
      if (dashes[i] > 24) dashes[i] -= DASH_COUNT * DASH_SPACING;
      if (dashRefs.current[i]) dashRefs.current[i].position.z = dashes[i];
    }

    for (let i = 0; i < CURB_COUNT; i++) {
      curbs[i] += speed * dt;
      if (curbs[i] > 24) curbs[i] -= CURB_COUNT * CURB_LENGTH;
      if (curbRefs.current[i]) curbRefs.current[i].position.z = curbs[i];
    }

    for (let i = 0; i < GANTRY_COUNT; i++) {
      gantries[i] += speed * dt;
      if (gantries[i] > 26) gantries[i] -= GANTRY_COUNT * GANTRY_SPACING;
      if (gantryRefs.current[i]) gantryRefs.current[i].position.z = gantries[i];
    }

    for (let i = 0; i < BUILDING_COUNT; i++) {
      const b = buildings[i];
      b.z += speed * 0.72 * dt;
      if (b.z > 28) b.z -= (BUILDING_COUNT / 2) * 19;
      if (buildingRefs.current[i]) buildingRefs.current[i].position.z = b.z;
    }

    for (let i = 0; i < TREE_COUNT; i++) {
      const tr = trees[i];
      tr.z += speed * dt;
      if (tr.z > 24) tr.z -= (TREE_COUNT / 2) * 18;
      if (treeRefs.current[i]) treeRefs.current[i].position.z = tr.z;
    }
  });

  const isCoastal = biomeIndex === 1;
  const isAlpine = biomeIndex === 2;

  return (
    <group>
      {/* Ground / Ocean Plane */}
      <mesh position={[0, -0.08, -80]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[200, 260]} />
        <meshStandardMaterial
          color={isCoastal ? '#93C5FD' : isAlpine ? '#DCE5E8' : '#EDEAE2'}
          roughness={isCoastal ? 0.35 : 0.96}
          metalness={isCoastal ? 0.15 : 0}
        />
      </mesh>

      {/* Procedural Realistic Asphalt Highway */}
      <mesh position={[0, -0.01, -80]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[ROAD_WIDTH, 260]} />
        <meshStandardMaterial
          map={asphaltMap}
          bumpMap={asphaltMap}
          bumpScale={0.03}
          roughness={0.86}
          metalness={0.05}
        />
      </mesh>

      {/* Detailed Metallic Highway Guardrails */}
      <mesh position={[-ROAD_WIDTH / 2 - 0.45, 0.56, -80]}>
        <boxGeometry args={[0.08, 0.22, 260]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.78} roughness={0.28} />
      </mesh>
      <mesh position={[ROAD_WIDTH / 2 + 0.45, 0.56, -80]}>
        <boxGeometry args={[0.08, 0.22, 260]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.78} roughness={0.28} />
      </mesh>

      {/* Soft Off-White Outer Shoulder Lines */}
      <mesh position={[-ROAD_WIDTH / 2 + 0.32, 0.005, -80]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.16, 260]} />
        <meshBasicMaterial color="#EDEAE2" />
      </mesh>
      <mesh position={[ROAD_WIDTH / 2 - 0.32, 0.005, -80]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.16, 260]} />
        <meshBasicMaterial color="#EDEAE2" />
      </mesh>

      {/* Terracotta-Coral & Cream Curb Markers */}
      {curbs.map((z, idx) => {
        const curbColor = idx % 2 === 0 ? '#E06D53' : '#F5F3EE';
        return (
          <group
            key={idx}
            ref={(el) => {
              curbRefs.current[idx] = el;
            }}
            position={[0, 0, z]}
          >
            <mesh position={[-ROAD_WIDTH / 2 - 0.22, 0.2, 0]} receiveShadow>
              <boxGeometry args={[0.36, 0.4, CURB_LENGTH - 0.15]} />
              <meshStandardMaterial color={curbColor} roughness={0.55} />
            </mesh>
            <mesh position={[ROAD_WIDTH / 2 + 0.22, 0.2, 0]} receiveShadow>
              <boxGeometry args={[0.36, 0.4, CURB_LENGTH - 0.15]} />
              <meshStandardMaterial color={curbColor} roughness={0.55} />
            </mesh>
          </group>
        );
      })}

      {/* Moving Off-White Dashed Lane Dividers */}
      {dashes.map((z, idx) => (
        <group
          key={idx}
          ref={(el) => {
            dashRefs.current[idx] = el;
          }}
          position={[0, 0.01, z]}
        >
          <mesh position={[-1.6, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.18, 4.2]} />
            <meshBasicMaterial color="#EDEAE2" />
          </mesh>
          <mesh position={[1.6, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.18, 4.2]} />
            <meshBasicMaterial color="#EDEAE2" />
          </mesh>
        </group>
      ))}

      {/* Sunlit Highway Gantries / Bridge Pylons / Alpine Arches */}
      {gantries.map((z, idx) => (
        <group
          key={idx}
          ref={(el) => {
            gantryRefs.current[idx] = el;
          }}
          position={[0, 0, z]}
        >
          <mesh position={[-ROAD_WIDTH / 2 - 0.9, isCoastal ? 5.2 : 3.4, 0]}>
            <cylinderGeometry args={[0.11, 0.15, isCoastal ? 10.4 : 6.8, 8]} />
            <meshStandardMaterial color="#D6D3CD" metalness={0.35} roughness={0.45} />
          </mesh>
          <mesh position={[ROAD_WIDTH / 2 + 0.9, isCoastal ? 5.2 : 3.4, 0]}>
            <cylinderGeometry args={[0.11, 0.15, isCoastal ? 10.4 : 6.8, 8]} />
            <meshStandardMaterial color="#D6D3CD" metalness={0.35} roughness={0.45} />
          </mesh>
          {(idx % 2 === 0 || isAlpine) && (
            <group>
              <mesh position={[0, isCoastal ? 9.8 : 6.7, 0]}>
                <boxGeometry args={[ROAD_WIDTH + 2.1, 0.28, 0.3]} />
                <meshStandardMaterial
                  color={isAlpine ? '#38bdf8' : '#E5E2DC'}
                  emissive={isAlpine ? '#38bdf8' : '#000000'}
                  emissiveIntensity={isAlpine ? 0.35 : 0}
                  metalness={0.25}
                  roughness={0.4}
                />
              </mesh>
              {/* Realistic Overhead Highway Distance Signboard */}
              {idx % 4 === 0 && (
                <mesh position={[2.2, isCoastal ? 9.8 : 6.7, 0.2]}>
                  <boxGeometry args={[4.2, 1.15, 0.14]} />
                  <meshStandardMaterial color="#15803d" roughness={0.45} metalness={0.1} />
                </mesh>
              )}
            </group>
          )}
        </group>
      ))}

      {/* Multi-Sphere / Cone 3D Roadside Trees */}
      {trees.map((tr, idx) => (
        <group
          key={tr.id}
          ref={(el) => {
            treeRefs.current[idx] = el;
          }}
          position={[tr.x, 0, tr.z]}
          scale={tr.scale}
          visible={!isCoastal}
        >
          <mesh position={[0, 0.9, 0]}>
            <cylinderGeometry args={[0.14, 0.22, 1.8, 8]} />
            <meshStandardMaterial color="#78716c" roughness={0.85} />
          </mesh>
          {isAlpine ? (
            <>
              <mesh position={[0, 2.2, 0]}>
                <coneGeometry args={[1.15, 2.1, 8]} />
                <meshStandardMaterial color="#4d6b58" roughness={0.8} />
              </mesh>
              <mesh position={[0, 3.2, 0]}>
                <coneGeometry args={[0.85, 1.7, 8]} />
                <meshStandardMaterial color="#5B7A67" roughness={0.8} />
              </mesh>
            </>
          ) : (
            <>
              <mesh position={[0, 2.35, 0]}>
                <sphereGeometry args={[0.92, 10, 10]} />
                <meshStandardMaterial color="#7C9A82" roughness={0.8} />
              </mesh>
              <mesh position={[-0.45, 2.05, 0.2]}>
                <sphereGeometry args={[0.62, 8, 8]} />
                <meshStandardMaterial color="#6a8870" roughness={0.82} />
              </mesh>
              <mesh position={[0.45, 2.1, -0.15]}>
                <sphereGeometry args={[0.65, 8, 8]} />
                <meshStandardMaterial color="#87a68d" roughness={0.8} />
              </mesh>
            </>
          )}
        </group>
      ))}

      {/* Architectural Buildings (City) or Rocky Cliffs (Alpine) */}
      {buildings.map((b, idx) => (
        <group
          key={b.id}
          ref={(el) => {
            buildingRefs.current[idx] = el;
          }}
          position={[b.x, 0, b.z]}
          visible={!isCoastal}
        >
          {isAlpine ? (
            <mesh position={[0, b.height * 0.45, 0]} castShadow>
              <coneGeometry args={[b.width * 0.95, b.height, 5]} />
              <meshStandardMaterial color="#CBD5E1" roughness={0.85} />
            </mesh>
          ) : (
            <>
              <mesh position={[0, b.height / 2, 0]} castShadow receiveShadow>
                <boxGeometry args={[b.width, b.height, b.depth]} />
                <meshStandardMaterial color={b.color} roughness={0.5} metalness={0.08} />
              </mesh>
              <mesh position={[0, b.height - 0.3, 0]}>
                <boxGeometry args={[b.width + 0.08, 0.22, b.depth + 0.08]} />
                <meshStandardMaterial color={b.trimColor} roughness={0.4} />
              </mesh>
            </>
          )}
        </group>
      ))}
    </group>
  );
}

function RampsAndPadsManager({
  gameStatus,
  runId,
  raceSeed = 0,
  playerXRef,
  playerYRef,
  speedRef,
  onRampHit,
  onNitroPadHit,
}) {
  const rampRefs = useRef([]);
  const padRefs = useRef([]);
  const rngRef = useRef(Math.random);

  const ramps = useMemo(
    () =>
      Array.from({ length: RAMP_POOL_SIZE }, (_, i) => ({
        id: i,
        lane: i === 0 ? 1 : 0,
        z: -70 - i * 95,
        triggered: false,
      })),
    []
  );

  const pads = useMemo(
    () =>
      Array.from({ length: PAD_POOL_SIZE }, (_, i) => ({
        id: i,
        lane: i === 0 ? 2 : 1,
        z: -50 - i * 85,
        triggered: false,
      })),
    []
  );

  const lastRunId = useRef(-1);
  if (lastRunId.current !== runId) {
    lastRunId.current = runId;
    rngRef.current = raceSeed ? createSeededRng(raceSeed + runId + 77) : Math.random;
    ramps.forEach((r, i) => {
      r.lane = i === 0 ? 1 : 0;
      r.z = -75 - i * 105;
      r.triggered = false;
    });
    pads.forEach((p, i) => {
      p.lane = i === 0 ? 2 : 1;
      p.z = -48 - i * 88;
      p.triggered = false;
    });
  }

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const isPlaying = gameStatus === 'playing';
    const speed = isPlaying ? speedRef.current : 0;
    const playerX = playerXRef.current;
    const onGround = playerYRef.current < 0.25;

    for (let i = 0; i < RAMP_POOL_SIZE; i++) {
      const r = ramps[i];
      const group = rampRefs.current[i];
      if (isPlaying) {
        r.z += speed * dt;
        const rx = LANES[r.lane];
        if (!r.triggered && onGround && Math.abs(playerX - rx) < 1.25 && Math.abs(r.z) < 2.2) {
          r.triggered = true;
          onRampHit();
        }
        if (r.z > 18) {
          const rand = rngRef.current;
          r.z = -150 - rand() * 65;
          r.lane = Math.floor(rand() * 3);
          r.triggered = false;
        }
      }
      if (group) {
        group.position.set(LANES[r.lane], 0, r.z);
      }
    }

    for (let i = 0; i < PAD_POOL_SIZE; i++) {
      const p = pads[i];
      const group = padRefs.current[i];
      if (isPlaying) {
        p.z += speed * dt;
        const px = LANES[p.lane];
        if (!p.triggered && onGround && Math.abs(playerX - px) < 1.3 && Math.abs(p.z) < 2.0) {
          p.triggered = true;
          onNitroPadHit();
        }
        if (p.z > 18) {
          const rand = rngRef.current;
          p.z = -130 - rand() * 60;
          p.lane = Math.floor(rand() * 3);
          p.triggered = false;
        }
      }
      if (group) {
        group.position.set(LANES[p.lane], 0.02, p.z);
      }
    }
  });

  return (
    <group>
      {/* Yellow-and-Charcoal Striped Jump Ramps */}
      {ramps.map((r, idx) => (
        <group
          key={`ramp-${r.id}`}
          ref={(el) => {
            rampRefs.current[idx] = el;
          }}
          position={[LANES[r.lane], 0, r.z]}
        >
          <mesh position={[0, 0.35, 0]} rotation={[-0.24, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.1, 0.18, 4.2]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.4} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.44, -0.4]} rotation={[-0.24, 0, 0]}>
            <boxGeometry args={[1.6, 0.04, 0.7]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
          <mesh position={[0, 0.24, 0.8]} rotation={[-0.24, 0, 0]}>
            <boxGeometry args={[1.6, 0.04, 0.7]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
        </group>
      ))}

      {/* Glowing Cyan Chevron Nitro Recharge Pads */}
      {pads.map((p, idx) => (
        <group
          key={`pad-${p.id}`}
          ref={(el) => {
            padRefs.current[idx] = el;
          }}
          position={[LANES[p.lane], 0.02, p.z]}
        >
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.9, 3.8]} />
            <meshBasicMaterial color="#06b6d4" transparent opacity={0.35} />
          </mesh>
          {[-0.9, 0, 0.9].map((zOff, ci) => (
            <mesh key={ci} position={[0, 0.01, zOff]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.45, 0.35]} />
              <meshBasicMaterial color="#22d3ee" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function CollectiblesManager({
  gameStatus,
  runId,
  playerXRef,
  speedRef,
  hasMagnet,
  onCoinPickup,
  onPowerupPickup,
}) {
  const coinRefs = useRef([]);
  const powerupRefs = useRef([]);

  const coins = useMemo(
    () =>
      Array.from({ length: COIN_POOL_SIZE }, (_, i) => ({
        id: i,
        lane: i % 3,
        x: LANES[i % 3],
        z: -35 - i * 9,
        active: true,
      })),
    []
  );

  const powerups = useMemo(
    () =>
      Array.from({ length: POWERUP_POOL_SIZE }, (_, i) => ({
        id: i,
        type: i % 2 === 0 ? 'shield' : 'magnet',
        lane: (i + 1) % 3,
        z: -85 - i * 65,
        active: true,
      })),
    []
  );

  const lastRunId = useRef(-1);
  if (lastRunId.current !== runId) {
    lastRunId.current = runId;
    coins.forEach((c, i) => {
      c.lane = Math.floor(i / 3) % 3;
      c.x = LANES[c.lane];
      c.z = -35 - i * 8.5;
      c.active = true;
    });
    powerups.forEach((p, i) => {
      p.type = i % 2 === 0 ? 'shield' : 'magnet';
      p.lane = (i + 1) % 3;
      p.z = -95 - i * 70;
      p.active = true;
    });
  }

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const isPlaying = gameStatus === 'playing';
    const speed = isPlaying ? speedRef.current : 0;
    const playerX = playerXRef.current;
    const t = state.clock.elapsedTime;

    for (let i = 0; i < COIN_POOL_SIZE; i++) {
      const c = coins[i];
      const mesh = coinRefs.current[i];

      if (isPlaying) {
        c.z += speed * dt;

        if (c.active && hasMagnet && c.z > -24 && c.z < 4) {
          const magDamp = 1 - Math.exp(-11 * dt);
          c.x += (playerX - c.x) * magDamp;
          c.z += (0 - c.z) * (1 - Math.exp(-7 * dt));
        }

        if (c.active && Math.abs(c.x - playerX) < 1.35 && Math.abs(c.z) < 1.65) {
          c.active = false;
          onCoinPickup();
        }

        if (c.z > 14) {
          c.z = -145 - Math.random() * 25;
          c.lane = Math.floor(Math.random() * 3);
          c.x = LANES[c.lane];
          c.active = true;
        }
      }

      if (mesh) {
        mesh.visible = c.active;
        mesh.position.set(c.x, 0.75 + Math.sin(t * 4 + i) * 0.1, c.z);
        mesh.rotation.y = t * 3.5 + i;
      }
    }

    for (let i = 0; i < POWERUP_POOL_SIZE; i++) {
      const p = powerups[i];
      const mesh = powerupRefs.current[i];

      if (isPlaying) {
        p.z += speed * dt;
        const px = LANES[p.lane];

        if (p.active && Math.abs(px - playerX) < 1.45 && Math.abs(p.z) < 1.8) {
          p.active = false;
          onPowerupPickup(p.type);
        }

        if (p.z > 16) {
          p.z = -180 - Math.random() * 90;
          p.lane = Math.floor(Math.random() * 3);
          p.type = Math.random() > 0.5 ? 'shield' : 'magnet';
          p.active = true;
        }
      }

      if (mesh) {
        mesh.visible = p.active;
        mesh.position.set(LANES[p.lane], 0.95 + Math.sin(t * 3 + i) * 0.14, p.z);
        mesh.rotation.y = t * 2.4;
      }
    }
  });

  return (
    <group>
      {coins.map((c, idx) => (
        <mesh
          key={`coin-${c.id}`}
          ref={(el) => {
            coinRefs.current[idx] = el;
          }}
          position={[c.x, 0.75, c.z]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
        >
          <cylinderGeometry args={[0.42, 0.42, 0.12, 16]} />
          <meshPhysicalMaterial
            color="#f59e0b"
            emissive="#fbbf24"
            emissiveIntensity={0.35}
            metalness={0.7}
            roughness={0.18}
            clearcoat={1}
          />
        </mesh>
      ))}

      {powerups.map((p, idx) => (
        <group
          key={`pu-${p.id}`}
          ref={(el) => {
            powerupRefs.current[idx] = el;
          }}
          position={[LANES[p.lane], 0.95, p.z]}
        >
          {p.type === 'shield' ? (
            <mesh castShadow>
              <octahedronGeometry args={[0.58, 0]} />
              <meshPhysicalMaterial
                color="#2563eb"
                emissive="#3b82f6"
                emissiveIntensity={0.4}
                metalness={0.4}
                roughness={0.15}
                clearcoat={1}
              />
            </mesh>
          ) : (
            <mesh castShadow>
              <torusGeometry args={[0.42, 0.14, 10, 20, Math.PI * 1.45]} />
              <meshPhysicalMaterial
                color="#f43f5e"
                emissive="#fb7185"
                emissiveIntensity={0.35}
                metalness={0.4}
                roughness={0.18}
                clearcoat={1}
              />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

export default function GameScene({
  gameStatus,
  gameMode,
  runId,
  raceSeed = 0,
  rivals = [],
  isSpectating = false,
  spectateTargetId = null,
  vehicle,
  vehicleStats,
  targetLane,
  isBoosting,
  isBraking,
  cameraMode,
  hasShield,
  hasMagnet,
  weatherEnabled = true,
  bestDistance,
  invincibleUntilRef,
  onHudUpdate,
  onMultiplayerStateTick,
  onCoinPickup,
  onPowerupPickup,
  onCollision,
  onBumperSave,
  onCrashComplete,
  onBusted,
  onNearMiss,
  onBiomeChange,
  onRampLand,
  onNitroPad,
  onNewRecord,
  onPoliceBonus,
}) {
  const { camera, scene } = useThree();
  const ambientLightRef = useRef();
  const dirLightRef = useRef();
  const playerGroupRef = useRef();
  const recordBannerRef = useRef();

  const playerXRef = useRef(0);
  const playerYRef = useRef(0);
  const jumpVelocityRef = useRef(0);
  const isAirborneRef = useRef(false);
  const [isAirborneState, setIsAirborneState] = useState(false);

  const speedRef = useRef(20);
  const distanceRef = useRef(0);
  const wheelSpinRef = useRef(16);
  const nitroRef = useRef(vehicleStats.nitroCapacity);
  const nitroSurgeUntilRef = useRef(0);
  const dangerRef = useRef(15);
  const policeSurvivalSecRef = useRef(0);
  const lastPoliceBonusSecRef = useRef(0);
  const bumperSaveAvailableRef = useRef(true);

  const lastHudSyncRef = useRef(0);
  const lastRunIdRef = useRef(-1);
  const lastBiomeIndexRef = useRef(0);
  const [biomeIndexState, setBiomeIndexState] = useState(0);
  const recordCrossedRef = useRef(false);

  const hitStopTimerRef = useRef(0);
  const [sparkBurstKey, setSparkBurstKey] = useState(0);
  const prevTargetLaneRef = useRef(targetLane);
  const laneSnapTimerRef = useRef(0);

  const cameraLookAtRef = useRef(new THREE.Vector3(0, 0.95, -14));
  // Pre-allocated reusable vectors for zero-allocation useFrame
  const tempCamTarget = useMemo(() => new THREE.Vector3(), []);
  const tempLookTarget = useMemo(() => new THREE.Vector3(), []);

  // Target biome colors for smooth interpolation
  const targetSkyColor = useMemo(() => new THREE.Color(), []);
  const targetFogColor = useMemo(() => new THREE.Color(), []);
  const targetAmbColor = useMemo(() => new THREE.Color(), []);
  const targetSunColor = useMemo(() => new THREE.Color(), []);

  if (lastRunIdRef.current !== runId) {
    lastRunIdRef.current = runId;
    playerXRef.current = 0;
    playerYRef.current = 0;
    jumpVelocityRef.current = 0;
    isAirborneRef.current = false;
    speedRef.current = 20 + vehicleStats.topSpeedBonus * 0.4;
    distanceRef.current = 0;
    nitroRef.current = vehicleStats.nitroCapacity;
    nitroSurgeUntilRef.current = 0;
    dangerRef.current = 18;
    policeSurvivalSecRef.current = 0;
    lastPoliceBonusSecRef.current = 0;
    bumperSaveAvailableRef.current = true;
    lastBiomeIndexRef.current = 0;
    recordCrossedRef.current = false;
    hitStopTimerRef.current = 0;
  }

  if (prevTargetLaneRef.current !== targetLane) {
    prevTargetLaneRef.current = targetLane;
    laneSnapTimerRef.current = 0.22;
  }

  const handleRampHit = () => {
    soundEngine.playJumpLaunch();
    jumpVelocityRef.current = 11.8;
    isAirborneRef.current = true;
    setIsAirborneState(true);
  };

  const handleNitroPadHit = () => {
    soundEngine.playNitroPad();
    nitroRef.current = Math.min(
      vehicleStats.nitroCapacity,
      nitroRef.current + vehicleStats.nitroCapacity * 0.4
    );
    nitroSurgeUntilRef.current = performance.now() / 1000 + 1.4;
    onNitroPad?.();
  };

  const handleTrafficCollision = () => {
    if (hasShield) {
      onCollision(); // Shield absorbs cleanly
      return;
    }
    // Trigger 0.15s Impact Hit-Stop + 3D Sparks
    hitStopTimerRef.current = 0.15;
    setSparkBurstKey((k) => k + 1);
    onCollision();
  };

  useFrame((state, delta) => {
    const rawDt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // Hit-stop slow-motion freeze on fatal crash
    if (hitStopTimerRef.current > 0) {
      hitStopTimerRef.current -= rawDt;
      camera.position.x += (Math.random() - 0.5) * 0.35;
      camera.position.y += (Math.random() - 0.5) * 0.25;
      if (hitStopTimerRef.current <= 0) {
        onCrashComplete?.();
      }
      return;
    }

    const dt = rawDt;
    if (laneSnapTimerRef.current > 0) laneSnapTimerRef.current -= dt;

    // Biome calculation & smooth sky/fog/light color interpolation
    const currentBiomeIdx = Math.floor((distanceRef.current % 3000) / 1000);
    if (currentBiomeIdx !== lastBiomeIndexRef.current && gameStatus === 'playing') {
      lastBiomeIndexRef.current = currentBiomeIdx;
      setBiomeIndexState(currentBiomeIdx);
      onBiomeChange?.(BIOMES[currentBiomeIdx]);
    }
    const biome = BIOMES[lastBiomeIndexRef.current];
    const colorDamp = 1 - Math.exp(-2.2 * dt);
    targetSkyColor.set(biome.sky);
    targetFogColor.set(biome.fog);
    targetAmbColor.set(biome.ambient);
    targetSunColor.set(biome.sun);
    if (scene.background) scene.background.lerp(targetSkyColor, colorDamp);
    if (scene.fog) scene.fog.color.lerp(targetFogColor, colorDamp);
    if (ambientLightRef.current) ambientLightRef.current.color.lerp(targetAmbColor, colorDamp);
    if (dirLightRef.current) dirLightRef.current.color.lerp(targetSunColor, colorDamp);

    const nowSec = performance.now() / 1000;
    const hasSurge = nowSec < nitroSurgeUntilRef.current;
    const canBoost = isBoosting && !isBraking && nitroRef.current > 1;
    const activeBoost = gameStatus === 'playing' && (canBoost || hasSurge);

    if (gameStatus === 'playing') {
      // Nitro Energy Tank consumption / passive recharge
      if (canBoost) {
        nitroRef.current = Math.max(0, nitroRef.current - 28 * dt);
      } else {
        nitroRef.current = Math.min(
          vehicleStats.nitroCapacity,
          nitroRef.current + vehicleStats.nitroRechargePerSec * dt
        );
      }

      // Continuous gradual speed curve ("Dheere-Dheere Speed Up")
      const baseSpeed =
        20 +
        Math.min(22, distanceRef.current * 0.0065) +
        vehicleStats.topSpeedBonus * 0.45;

      const speedFactor = isBraking
        ? vehicleStats.brakeFactor
        : activeBoost
          ? (vehicle.mode === 'bike' ? 1.42 : 1.35) * vehicleStats.boostBonus
          : 1.0;
      const targetSpeed = baseSpeed * speedFactor;

      const speedDamp = 1 - Math.exp(-(isBraking ? 6.5 : 4.8) * dt);
      speedRef.current += (targetSpeed - speedRef.current) * speedDamp;
      distanceRef.current += speedRef.current * dt;

      // Parabolic Jump Arc Physics
      if (isAirborneRef.current) {
        playerYRef.current += jumpVelocityRef.current * dt;
        jumpVelocityRef.current -= 26 * dt;
        if (playerYRef.current <= 0) {
          playerYRef.current = 0;
          jumpVelocityRef.current = 0;
          isAirborneRef.current = false;
          setIsAirborneState(false);
          soundEngine.playJumpLand();
          onRampLand?.();
        }
      }

      // Personal Best Record Line check
      if (bestDistance > 60 && !recordCrossedRef.current) {
        const recordZ = -(bestDistance - distanceRef.current);
        if (recordBannerRef.current) {
          recordBannerRef.current.visible = recordZ > -160 && recordZ < 15;
          recordBannerRef.current.position.z = recordZ;
        }
        if (distanceRef.current >= bestDistance) {
          recordCrossedRef.current = true;
          soundEngine.playNewRecord();
          onNewRecord?.();
        }
      } else if (recordBannerRef.current) {
        recordBannerRef.current.visible = false;
      }

      // Police Escape Mode logic
      if (gameMode === 'police') {
        policeSurvivalSecRef.current += dt;
        const speedThreshold = 34 + vehicleStats.topSpeedBonus * 0.5;
        if (isBraking || speedRef.current < speedThreshold) {
          dangerRef.current = Math.min(100, dangerRef.current + 19 * dt);
        } else if (activeBoost) {
          dangerRef.current = Math.max(0, dangerRef.current - 16 * dt);
        } else {
          dangerRef.current = Math.max(0, dangerRef.current - 5 * dt);
        }

        const current30s = Math.floor(policeSurvivalSecRef.current / 30);
        if (current30s > lastPoliceBonusSecRef.current) {
          lastPoliceBonusSecRef.current = current30s;
          soundEngine.playPoliceSirenBurst();
          onPoliceBonus?.();
        }

        if (dangerRef.current >= 100) {
          onBusted?.();
        }
      }

      const spinDamp = 1 - Math.exp(-10 * dt);
      wheelSpinRef.current += (speedRef.current * 0.85 - wheelSpinRef.current) * spinDamp;

      const speedRatio = (speedRef.current - 20) / 60;
      soundEngine.updateEngine(speedRatio, activeBoost, vehicle.mode, isBraking);

      // Frame-rate-independent exponential damping for lane switching & roll/lean
      const targetX = LANES[targetLane];
      const prevX = playerXRef.current;
      const laneDamp = 1 - Math.exp(-vehicleStats.laneDampLambda * dt);
      playerXRef.current += (targetX - prevX) * laneDamp;
      const lateralVel = (targetX - prevX) * 0.35;

      if (playerGroupRef.current) {
        const invulFlash =
          nowSec < invincibleUntilRef.current ? Math.floor(t * 18) % 2 === 0 : true;
        playerGroupRef.current.visible = !isSpectating && invulFlash;
        playerGroupRef.current.position.x = playerXRef.current;
        playerGroupRef.current.position.y = playerYRef.current;

        const maxLean = vehicle.mode === 'bike' ? 0.44 : 0.13;
        const targetRoll = THREE.MathUtils.clamp(-lateralVel * 0.45, -maxLean, maxLean);
        const rollDamp = 1 - Math.exp(-13 * dt);
        playerGroupRef.current.rotation.z +=
          (targetRoll - playerGroupRef.current.rotation.z) * rollDamp;
      }

      if (isSpectating) {
        const spectated = rivals.find((r) => r.id === spectateTargetId);
        if (spectated?.state) {
          const distDamp = 1 - Math.exp(-10 * dt);
          distanceRef.current += (spectated.state.zDistance - distanceRef.current) * distDamp;
          speedRef.current = 42;
        }
      } else if (gameMode === 'multiplayer' && onMultiplayerStateTick) {
        onMultiplayerStateTick({
          laneX: playerXRef.current,
          zDistance: distanceRef.current,
          yJump: playerYRef.current,
          leanAngle: playerGroupRef.current?.rotation.z || 0,
          isBoosting: activeBoost,
          isCrashed: false,
        });
      }

      if (t - lastHudSyncRef.current > 0.085 && !isSpectating) {
        lastHudSyncRef.current = t;
        onHudUpdate({
          speedKmh: Math.round(speedRef.current * 3.25),
          distanceDelta: speedRef.current * 0.085,
          totalDistance: Math.round(distanceRef.current),
          nitroPct: Math.round((nitroRef.current / vehicleStats.nitroCapacity) * 100),
          dangerPct: Math.round(dangerRef.current),
          policeSeconds: Math.floor(policeSurvivalSecRef.current),
          isActuallyBoosting: activeBoost,
        });
      }
    } else if (gameStatus === 'menu') {
      if (playerGroupRef.current) {
        playerGroupRef.current.position.x = Math.sin(t * 0.6) * 0.25;
        playerGroupRef.current.position.y = 0;
        playerGroupRef.current.rotation.z = Math.cos(t * 0.6) * 0.03;
      }
      if (recordBannerRef.current) recordBannerRef.current.visible = false;
    }

    // Smooth FOV transitions + portrait-screen adaptive widening so all 3 lanes stay visible
    const aspect = state.size.width / Math.max(1, state.size.height);
    const portraitBoost = aspect < 1 ? Math.min(18, (1 - aspect) * 32) : 0;
    const baseFov =
      gameStatus !== 'playing'
        ? 62
        : isBraking
          ? 58
          : activeBoost
            ? 72
            : 62;
    const targetFov = baseFov + portraitBoost;
    if (Math.abs(camera.fov - targetFov) > 0.03) {
      const fovDamp = 1 - Math.exp(-7 * dt);
      camera.fov += (targetFov - camera.fov) * fovDamp;
      camera.updateProjectionMatrix();
    }

    const shakeX = activeBoost ? (Math.random() - 0.5) * 0.1 : 0;
    const shakeY = activeBoost ? (Math.random() - 0.5) * 0.08 : 0;
    const airPullBack = isAirborneRef.current ? 1.4 : 0;

    const spectated = isSpectating
      ? rivals.find((r) => r.id === spectateTargetId)
      : null;
    const focusX = spectated?.state ? spectated.state.laneX : playerXRef.current;
    const focusY = spectated?.state ? spectated.state.yJump : playerYRef.current;

    if (cameraMode === 'cockpit' && gameStatus === 'playing' && !isSpectating) {
      const camX = focusX + shakeX * 0.5;
      const camY = (vehicle.mode === 'bike' ? 1.38 : 1.15) + focusY + shakeY * 0.5;
      const camZ = vehicle.mode === 'bike' ? -0.35 : -0.65;
      const camDamp = 1 - Math.exp(-15 * dt);
      tempCamTarget.set(camX, camY, camZ);
      tempLookTarget.set(focusX, 1.0 + focusY, -28);
      camera.position.lerp(tempCamTarget, camDamp);
      cameraLookAtRef.current.lerp(tempLookTarget, camDamp);
      camera.lookAt(cameraLookAtRef.current);
    } else {
      const camX = focusX * 0.72 + shakeX;
      const camY = (gameStatus === 'menu' ? 3.2 : 3.65) + focusY * 0.65 + shakeY;
      const camZ =
        (gameStatus === 'menu' ? 7.8 : isBraking ? 8.6 : activeBoost ? 7.5 : 8.2) + airPullBack;
      const camDamp = 1 - Math.exp(-9 * dt);
      const lookDamp = 1 - Math.exp(-12 * dt);
      tempCamTarget.set(camX, camY, camZ);
      tempLookTarget.set(focusX * 0.55, 0.95 + focusY * 0.5, -14);
      camera.position.lerp(tempCamTarget, camDamp);
      cameraLookAtRef.current.lerp(tempLookTarget, lookDamp);
      camera.lookAt(cameraLookAtRef.current);
    }
  });

  return (
    <>
      <color attach="background" args={['#FAF9F6']} />
      <fog attach="fog" args={['#F2EFE9', 40, 125]} />

      {/* Lightweight Procedural Studio Daylight Reflections (Zero network fetch) */}
      <Environment resolution={64}>
        <Lightformer
          form="rect"
          intensity={1.8}
          color="#FFF9F0"
          position={[0, 12, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[30, 30, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#E2E8F0"
          position={[0, -6, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[30, 30, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#FFF8EB"
          position={[14, 5, 10]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[12, 8, 1]}
        />
      </Environment>

      <ambientLight ref={ambientLightRef} intensity={0.82} color="#FFF9F0" />
      <hemisphereLight args={['#FAF9F6', '#E5E2DC', 0.72]} />
      <directionalLight
        ref={dirLightRef}
        position={[18, 32, 18]}
        intensity={1.55}
        color="#FFF8EB"
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-camera-near={1}
        shadow-camera-far={100}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
      />

      <HighwayEnvironment
        speedRef={speedRef}
        gameStatus={gameStatus}
        biomeIndex={biomeIndexState}
      />

      <WeatherParticles
        enabled={weatherEnabled}
        biomeIndex={biomeIndexState}
        speedRef={speedRef}
        gameStatus={gameStatus}
      />

      {/* Personal Best Holographic-Gold Record Line */}
      <group ref={recordBannerRef} visible={false} position={[0, 0, -100]}>
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[ROAD_WIDTH, 0.7]} />
          <meshBasicMaterial color="#f59e0b" transparent opacity={0.85} />
        </mesh>
        <mesh position={[0, 5.2, 0]}>
          <boxGeometry args={[ROAD_WIDTH + 0.6, 0.7, 0.25]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.78} />
        </mesh>
      </group>

      <group ref={playerGroupRef} position={[0, 0, 0]}>
        <PlayerVehicle
          vehicle={vehicle}
          isBoosting={gameStatus === 'playing' && isBoosting && !isBraking}
          isBraking={gameStatus === 'playing' && isBraking}
          isAirborne={isAirborneState}
          hasShield={hasShield}
          hasMagnet={hasMagnet}
          wheelSpinRef={wheelSpinRef}
        />
      </group>

      <PoliceInterceptors
        active={gameStatus === 'playing' && gameMode === 'police'}
        dangerRef={dangerRef}
        playerXRef={playerXRef}
      />

      <SkidMarks
        gameStatus={gameStatus}
        speedRef={speedRef}
        playerXRef={playerXRef}
        playerYRef={playerYRef}
        isBraking={isBraking}
        isSnappingLane={laneSnapTimerRef.current > 0}
        playerMode={vehicle.mode}
      />

      <RoadDustAndSmoke
        gameStatus={gameStatus}
        speedRef={speedRef}
        playerXRef={playerXRef}
        playerYRef={playerYRef}
        isBoosting={gameStatus === 'playing' && isBoosting && !isBraking}
        isBraking={gameStatus === 'playing' && isBraking}
      />

      <CrashSparks burstKey={sparkBurstKey} positionRef={playerXRef} />

      <RivalVehicles
        rivals={gameMode === 'multiplayer' && gameStatus === 'playing' ? rivals : []}
        myDistanceRef={distanceRef}
        spectateTargetId={spectateTargetId}
      />

      <RampsAndPadsManager
        gameStatus={gameStatus}
        runId={runId}
        raceSeed={raceSeed}
        playerXRef={playerXRef}
        playerYRef={playerYRef}
        speedRef={speedRef}
        onRampHit={handleRampHit}
        onNitroPadHit={handleNitroPadHit}
      />

      <TrafficManager
        gameStatus={gameStatus}
        runId={runId}
        raceSeed={raceSeed}
        playerXRef={playerXRef}
        playerYRef={playerYRef}
        playerMode={vehicle.mode}
        speedRef={speedRef}
        invincibleUntilRef={invincibleUntilRef}
        bumperSaveAvailableRef={bumperSaveAvailableRef}
        onCollision={handleTrafficCollision}
        onBumperSave={onBumperSave}
        onNearMiss={onNearMiss}
      />

      <CollectiblesManager
        gameStatus={gameStatus}
        runId={runId}
        playerXRef={playerXRef}
        speedRef={speedRef}
        hasMagnet={hasMagnet}
        onCoinPickup={onCoinPickup}
        onPowerupPickup={onPowerupPickup}
      />
    </>
  );
}
