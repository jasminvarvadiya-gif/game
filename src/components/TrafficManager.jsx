import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LANES } from '../utils/gameData';
import { createSeededRng } from '../utils/multiplayerManager';

const POOL_SIZE = 12;
const SPAWN_Z_START = -195;
const DESPAWN_Z = 22;

const TRAFFIC_COLORS = [
  '#EDEAE2',
  '#3B82F6',
  '#E06D53',
  '#D97706',
  '#7C9A82',
  '#64748B',
  '#D6D3CD',
];

const VEHICLE_SPECS = {
  sedan: { width: 1.84, length: 4.1, height: 1.28, speedMin: 10, speedMax: 15 },
  suv: { width: 1.98, length: 4.6, height: 1.68, speedMin: 9, speedMax: 14 },
  truck: { width: 2.12, length: 6.4, height: 2.5, speedMin: 8, speedMax: 12 },
};

// Shared GPU geometries & materials across all traffic vehicles
const SHARED_TIRE_GEOM = new THREE.CylinderGeometry(0.35, 0.35, 0.25, 14);
SHARED_TIRE_GEOM.rotateZ(Math.PI / 2);
const SHARED_RIM_GEOM = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 10);
SHARED_RIM_GEOM.rotateZ(Math.PI / 2);

const SHARED_TIRE_MAT = new THREE.MeshStandardMaterial({ color: '#181e29', roughness: 0.88 });
const SHARED_RIM_MAT = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.8, roughness: 0.24 });
const SHARED_GLASS_MAT = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.85, roughness: 0.12 });
const SHARED_HEADLIGHT_MAT = new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fef08a', emissiveIntensity: 1.6 });
const SHARED_TAILLIGHT_MAT = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 2.1 });
const SHARED_SHADOW_MAT = new THREE.MeshBasicMaterial({ color: '#0f172a', transparent: true, opacity: 0.24 });

function TrafficWheel({ x, y, z, scale = 1 }) {
  return (
    <group position={[x, y, z]} scale={scale}>
      <mesh geometry={SHARED_TIRE_GEOM} material={SHARED_TIRE_MAT} />
      <mesh geometry={SHARED_RIM_GEOM} material={SHARED_RIM_MAT} />
    </group>
  );
}

function TrafficMesh({ type, color, leftBlinkerRef, rightBlinkerRef }) {
  if (type === 'truck') {
    return (
      <group>
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={SHARED_SHADOW_MAT}>
          <planeGeometry args={[2.35, 6.6]} />
        </mesh>
        <mesh position={[0, 1.02, -2.15]} castShadow>
          <boxGeometry args={[2.02, 1.55, 1.75]} />
          <meshStandardMaterial color={color} metalness={0.35} roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.72, -3.12]} rotation={[0.15, 0, 0]}>
          <boxGeometry args={[1.92, 0.65, 0.55]} />
          <meshStandardMaterial color={color} metalness={0.35} roughness={0.42} />
        </mesh>
        <mesh position={[0, 1.35, -3.03]} material={SHARED_GLASS_MAT}>
          <boxGeometry args={[1.8, 0.62, 0.06]} />
        </mesh>
        <mesh position={[-1.08, 1.25, -2.65]}>
          <boxGeometry args={[0.14, 0.28, 0.1]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[1.08, 1.25, -2.65]}>
          <boxGeometry args={[0.14, 0.28, 0.1]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0, 1.45, 0.92]} castShadow>
          <boxGeometry args={[2.12, 2.28, 4.3]} />
          <meshStandardMaterial color="#E5E2DC" metalness={0.18} roughness={0.62} />
        </mesh>
        <mesh position={[-0.68, 0.52, -3.38]} material={SHARED_HEADLIGHT_MAT}>
          <boxGeometry args={[0.32, 0.15, 0.06]} />
        </mesh>
        <mesh position={[0.68, 0.52, -3.38]} material={SHARED_HEADLIGHT_MAT}>
          <boxGeometry args={[0.32, 0.15, 0.06]} />
        </mesh>
        <mesh position={[-0.78, 0.56, 3.09]} material={SHARED_TAILLIGHT_MAT}>
          <boxGeometry args={[0.36, 0.18, 0.06]} />
        </mesh>
        <mesh position={[0.78, 0.56, 3.09]} material={SHARED_TAILLIGHT_MAT}>
          <boxGeometry args={[0.36, 0.18, 0.06]} />
        </mesh>
        {[-1.02, 1.02].map((x, xi) =>
          [-2.2, 0.4, 2.1].map((z, zi) => (
            <TrafficWheel key={`${xi}-${zi}`} x={x} y={0.4} z={z} scale={1.12} />
          ))
        )}
      </group>
    );
  }

  if (type === 'suv') {
    return (
      <group>
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={SHARED_SHADOW_MAT}>
          <planeGeometry args={[2.15, 4.75]} />
        </mesh>
        <mesh position={[0, 0.56, 0]} castShadow>
          <boxGeometry args={[1.94, 0.62, 4.45]} />
          <meshStandardMaterial color={color} metalness={0.4} roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.14, 0.24]} material={SHARED_GLASS_MAT}>
          <boxGeometry args={[1.66, 0.58, 2.65]} />
        </mesh>
        <mesh position={[-0.68, 1.46, 0.24]} material={SHARED_RIM_MAT}>
          <boxGeometry args={[0.06, 0.06, 2.2]} />
        </mesh>
        <mesh position={[0.68, 1.46, 0.24]} material={SHARED_RIM_MAT}>
          <boxGeometry args={[0.06, 0.06, 2.2]} />
        </mesh>
        <mesh position={[-0.66, 0.6, -2.24]} material={SHARED_HEADLIGHT_MAT}>
          <boxGeometry args={[0.38, 0.15, 0.06]} />
        </mesh>
        <mesh position={[0.66, 0.6, -2.24]} material={SHARED_HEADLIGHT_MAT}>
          <boxGeometry args={[0.38, 0.15, 0.06]} />
        </mesh>
        <mesh position={[-0.66, 0.64, 2.24]} material={SHARED_TAILLIGHT_MAT}>
          <boxGeometry args={[0.42, 0.16, 0.06]} />
        </mesh>
        <mesh position={[0.66, 0.64, 2.24]} material={SHARED_TAILLIGHT_MAT}>
          <boxGeometry args={[0.42, 0.16, 0.06]} />
        </mesh>
        {[-0.95, 0.95].map((x, xi) =>
          [-1.38, 1.38].map((z, zi) => (
            <TrafficWheel key={`${xi}-${zi}`} x={x} y={0.38} z={z} scale={1.08} />
          ))
        )}
      </group>
    );
  }

  return (
    <group>
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={SHARED_SHADOW_MAT}>
        <planeGeometry args={[2.0, 4.2]} />
      </mesh>
      <mesh position={[0, 0.46, 0]} castShadow>
        <boxGeometry args={[1.82, 0.46, 4.0]} />
        <meshStandardMaterial color={color} metalness={0.45} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.56, -1.25]} rotation={[0.14, 0, 0]}>
        <boxGeometry args={[1.68, 0.24, 1.4]} />
        <meshStandardMaterial color={color} metalness={0.45} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.88, 0.12]} material={SHARED_GLASS_MAT}>
        <boxGeometry args={[1.44, 0.42, 1.85]} />
      </mesh>
      <mesh position={[-0.6, 0.5, -2.02]} material={SHARED_HEADLIGHT_MAT}>
        <boxGeometry args={[0.36, 0.13, 0.06]} />
      </mesh>
      <mesh position={[0.6, 0.5, -2.02]} material={SHARED_HEADLIGHT_MAT}>
        <boxGeometry args={[0.36, 0.13, 0.06]} />
      </mesh>
      <mesh position={[-0.55, 0.54, 2.02]} material={SHARED_TAILLIGHT_MAT}>
        <boxGeometry args={[0.38, 0.14, 0.06]} />
      </mesh>
      <mesh position={[0.55, 0.54, 2.02]} material={SHARED_TAILLIGHT_MAT}>
        <boxGeometry args={[0.38, 0.14, 0.06]} />
      </mesh>
      <mesh ref={leftBlinkerRef} position={[-0.84, 0.54, 2.03]} visible={false}>
        <boxGeometry args={[0.18, 0.16, 0.08]} />
        <meshBasicMaterial color="#f59e0b" />
      </mesh>
      <mesh ref={rightBlinkerRef} position={[0.84, 0.54, 2.03]} visible={false}>
        <boxGeometry args={[0.18, 0.16, 0.08]} />
        <meshBasicMaterial color="#f59e0b" />
      </mesh>
      {[-0.88, 0.88].map((x, xi) =>
        [-1.25, 1.25].map((z, zi) => (
          <TrafficWheel key={`${xi}-${zi}`} x={x} y={0.34} z={z} />
        ))
      )}
    </group>
  );
}

export default function TrafficManager({
  gameStatus,
  runId,
  raceSeed = 0,
  playerXRef,
  playerYRef,
  playerMode,
  speedRef,
  invincibleUntilRef,
  bumperSaveAvailableRef,
  onCollision,
  onBumperSave,
  onNearMiss,
}) {
  const meshRefs = useRef([]);
  const leftBlinkerRefs = useRef([]);
  const rightBlinkerRefs = useRef([]);
  const rngRef = useRef(Math.random);

  const pool = useMemo(() => {
    const types = ['sedan', 'suv', 'sedan', 'truck', 'sedan', 'suv'];
    return Array.from({ length: POOL_SIZE }, (_, i) => {
      const type = types[i % types.length];
      const color = TRAFFIC_COLORS[i % TRAFFIC_COLORS.length];
      const lane = i % 3;
      return {
        id: i,
        type,
        color,
        lane,
        targetLane: lane,
        x: LANES[lane],
        z: -60 - i * 24,
        speed: 12,
        nearMissTriggered: false,
        blinkerDir: 0,
        blinkerTimer: 0,
        laneChangeDone: false,
      };
    });
  }, []);

  const lastRunId = useRef(-1);
  if (lastRunId.current !== runId) {
    lastRunId.current = runId;
    rngRef.current = raceSeed ? createSeededRng(raceSeed + runId) : Math.random;
    const rand = rngRef.current;
    pool.forEach((item, idx) => {
      const lane = (idx * 2) % 3;
      item.lane = lane;
      item.targetLane = lane;
      item.x = LANES[lane];
      item.z = -65 - idx * 24;
      const spec = VEHICLE_SPECS[item.type];
      item.speed = spec.speedMin + rand() * (spec.speedMax - spec.speedMin);
      item.nearMissTriggered = false;
      item.blinkerDir = 0;
      item.blinkerTimer = 0;
      item.laneChangeDone = false;
    });
  }

  const respawnVehicle = (item) => {
    const rand = rngRef.current;
    let minZ = SPAWN_Z_START;
    for (let i = 0; i < pool.length; i++) {
      if (pool[i].id !== item.id && pool[i].z < minZ) {
        minZ = pool[i].z;
      }
    }

    const candidateZ = Math.min(SPAWN_Z_START, minZ - (24 + rand() * 14));
    const blockedLanes = new Set();
    for (let i = 0; i < pool.length; i++) {
      const other = pool[i];
      if (other.id === item.id) continue;
      if (Math.abs(other.z - candidateZ) < 22) {
        blockedLanes.add(other.targetLane);
      }
    }

    const openLanes = [0, 1, 2].filter((l) => !blockedLanes.has(l));
    if (openLanes.length <= 1) {
      item.z = candidateZ - 26;
      item.lane = Math.floor(rand() * 3);
    } else {
      item.z = candidateZ;
      item.lane = openLanes[Math.floor(rand() * openLanes.length)];
    }

    item.targetLane = item.lane;
    item.x = LANES[item.lane];
    const spec = VEHICLE_SPECS[item.type];
    item.speed = spec.speedMin + rand() * (spec.speedMax - spec.speedMin);
    item.nearMissTriggered = false;
    item.blinkerDir = 0;
    item.blinkerTimer = 0;
    item.laneChangeDone = false;
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const isPlaying = gameStatus === 'playing';
    const playerSpeed = speedRef.current;
    const playerX = playerXRef.current;
    const playerY = playerYRef?.current ?? 0;

    const playerHalfW = (playerMode === 'bike' ? 0.36 : 0.88) * 0.85;
    const playerHalfL = (playerMode === 'bike' ? 1.1 : 1.9) * 0.85;
    const now = performance.now() / 1000;
    const isInvincible = now < invincibleUntilRef.current;
    const blinkOn = Math.floor(state.clock.elapsedTime * 8) % 2 === 0;

    for (let i = 0; i < pool.length; i++) {
      const item = pool[i];
      const mesh = meshRefs.current[i];
      const leftBlinker = leftBlinkerRefs.current[i];
      const rightBlinker = rightBlinkerRefs.current[i];

      if (isPlaying) {
        const relSpeed = Math.max(6, playerSpeed - item.speed);
        item.z += relSpeed * dt;

        const rand = rngRef.current;
        if (
          item.type === 'sedan' &&
          !item.laneChangeDone &&
          item.blinkerDir === 0 &&
          item.z > -82 &&
          item.z < -36 &&
          rand() < dt * 0.4
        ) {
          const candidates = [];
          if (item.lane > 0) candidates.push(item.lane - 1);
          if (item.lane < 2) candidates.push(item.lane + 1);
          const nextLane = candidates[Math.floor(rand() * candidates.length)];

          let laneClear = true;
          for (let j = 0; j < pool.length; j++) {
            const other = pool[j];
            if (other.id === item.id) continue;
            if (other.targetLane === nextLane && Math.abs(other.z - item.z) < 20) {
              laneClear = false;
              break;
            }
          }
          if (laneClear) {
            item.blinkerDir = nextLane < item.lane ? -1 : 1;
            item.blinkerTimer = 1.2;
            item.laneChangeDone = true;
          }
        }

        if (item.blinkerTimer > 0) {
          item.blinkerTimer -= dt;
          if (item.blinkerTimer <= 0) {
            item.targetLane = Math.max(0, Math.min(2, item.lane + item.blinkerDir));
            item.lane = item.targetLane;
            item.blinkerDir = 0;
          }
        }

        const laneDamp = 1 - Math.exp(-6 * dt);
        item.x += (LANES[item.targetLane] - item.x) * laneDamp;

        if (item.z > DESPAWN_Z) {
          respawnVehicle(item);
        }

        const spec = VEHICLE_SPECS[item.type];
        const dx = Math.abs(playerX - item.x);
        const dz = Math.abs(0 - item.z);

        const hitX = playerHalfW + spec.width * 0.39;
        const hitZ = playerHalfL + spec.length * 0.4;
        const clearedAirborne = playerY > spec.height * 0.9;

        if (!isInvincible && !clearedAirborne && dx < hitX && dz < hitZ) {
          if (dx > hitX * 0.65 && bumperSaveAvailableRef?.current) {
            bumperSaveAvailableRef.current = false;
            invincibleUntilRef.current = now + 0.8;
            item.z = DESPAWN_Z + 10;
            onBumperSave?.();
          } else {
            item.z = DESPAWN_Z + 10;
            onCollision();
          }
        } else if (
          !item.nearMissTriggered &&
          item.z > 0 &&
          item.z < 6.5 &&
          dx < hitX + 1.45 &&
          (dx >= hitX * 0.7 || clearedAirborne)
        ) {
          item.nearMissTriggered = true;
          onNearMiss();
        }
      }

      if (leftBlinker) leftBlinker.visible = item.blinkerDir === -1 && blinkOn;
      if (rightBlinker) rightBlinker.visible = item.blinkerDir === 1 && blinkOn;

      if (mesh) {
        mesh.position.set(item.x, 0, item.z);
      }
    }
  });

  return (
    <group>
      {pool.map((item, idx) => (
        <group
          key={item.id}
          ref={(el) => {
            meshRefs.current[idx] = el;
          }}
          position={[item.x, 0, item.z]}
        >
          <TrafficMesh
            type={item.type}
            color={item.color}
            leftBlinkerRef={(el) => {
              leftBlinkerRefs.current[idx] = el;
            }}
            rightBlinkerRef={(el) => {
              rightBlinkerRefs.current[idx] = el;
            }}
          />
        </group>
      ))}
    </group>
  );
}
