import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';

function PoliceCar({ xOffset, zRef, dangerRef, playerXRef }) {
  const groupRef = useRef();
  const redLightRef = useRef();
  const blueLightRef = useRef();

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const danger = dangerRef.current; // 0..100
    // As danger approaches 100, police close in from z=16 up to z=5.5
    const targetZ = 15.5 - (danger / 100) * 10.2;
    const targetX = playerXRef.current + xOffset;

    if (groupRef.current) {
      const damp = 1 - Math.exp(-5 * dt);
      groupRef.current.position.x += (targetX - groupRef.current.position.x) * damp;
      groupRef.current.position.z += (targetZ - groupRef.current.position.z) * damp;
    }

    const flash = Math.floor(state.clock.elapsedTime * 12) % 2 === 0;
    if (redLightRef.current) redLightRef.current.visible = flash;
    if (blueLightRef.current) blueLightRef.current.visible = !flash;
  });

  return (
    <group ref={groupRef} position={[xOffset, 0, 15]}>
      {/* Black & White Police Interceptor Body */}
      <mesh position={[0, 0.48, 0]} castShadow>
        <boxGeometry args={[1.9, 0.5, 4.1]} />
        <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[1.92, 0.48, 1.85]} />
        <meshStandardMaterial color="#ffffff" metalness={0.25} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.9, 0.1]}>
        <boxGeometry args={[1.48, 0.44, 1.95]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.12} />
      </mesh>

      {/* Roof Lightbar */}
      <mesh position={[0, 1.18, 0.1]}>
        <boxGeometry args={[1.1, 0.14, 0.26]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh ref={redLightRef} position={[-0.3, 1.2, 0.1]}>
        <boxGeometry args={[0.45, 0.16, 0.28]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>
      <mesh ref={blueLightRef} position={[0.3, 1.2, 0.1]}>
        <boxGeometry args={[0.45, 0.16, 0.28]} />
        <meshBasicMaterial color="#2563eb" />
      </mesh>

      {/* Headlights */}
      <mesh position={[-0.62, 0.52, -2.06]}>
        <boxGeometry args={[0.36, 0.14, 0.06]} />
        <meshStandardMaterial color="#ffffff" emissive="#fef9c3" emissiveIntensity={2.5} />
      </mesh>
      <mesh position={[0.62, 0.52, -2.06]}>
        <boxGeometry args={[0.36, 0.14, 0.06]} />
        <meshStandardMaterial color="#ffffff" emissive="#fef9c3" emissiveIntensity={2.5} />
      </mesh>

      {/* Wheels */}
      {[-0.92, 0.92].map((x, xi) =>
        [-1.28, 1.28].map((z, zi) => (
          <mesh key={`${xi}-${zi}`} position={[x, 0.34, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.34, 0.34, 0.24, 12]} />
            <meshStandardMaterial color="#1e293b" roughness={0.9} />
          </mesh>
        ))
      )}
    </group>
  );
}

export function PoliceInterceptors({ active, dangerRef, playerXRef }) {
  if (!active) return null;
  return (
    <group>
      <PoliceCar xOffset={-2.2} dangerRef={dangerRef} playerXRef={playerXRef} />
      <PoliceCar xOffset={2.2} dangerRef={dangerRef} playerXRef={playerXRef} />
    </group>
  );
}

const SPARK_COUNT = 24;

export function CrashSparks({ burstKey, positionRef }) {
  const sparkRefs = useRef([]);
  const lastBurstRef = useRef(0);
  const activeTimerRef = useRef(0);

  const particles = useMemo(
    () =>
      Array.from({ length: SPARK_COUNT }, () => ({
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
      })),
    []
  );

  if (burstKey !== lastBurstRef.current && burstKey > 0) {
    lastBurstRef.current = burstKey;
    activeTimerRef.current = 0.75;
    const originX = positionRef?.current ?? 0;
    particles.forEach((p) => {
      p.x = originX + (Math.random() - 0.5) * 0.8;
      p.y = 0.6 + Math.random() * 0.5;
      p.z = (Math.random() - 0.5) * 1.2;
      p.vx = (Math.random() - 0.5) * 14;
      p.vy = 3 + Math.random() * 8;
      p.vz = (Math.random() - 0.5) * 14;
    });
  }

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (activeTimerRef.current <= 0) {
      for (let i = 0; i < SPARK_COUNT; i++) {
        if (sparkRefs.current[i]) sparkRefs.current[i].visible = false;
      }
      return;
    }

    activeTimerRef.current -= dt;
    for (let i = 0; i < SPARK_COUNT; i++) {
      const p = particles[i];
      p.vy -= 18 * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.05, p.y + p.vy * dt);
      p.z += p.vz * dt;
      const mesh = sparkRefs.current[i];
      if (mesh) {
        mesh.visible = true;
        mesh.position.set(p.x, p.y, p.z);
        const s = Math.max(0.1, activeTimerRef.current * 1.3);
        mesh.scale.setScalar(s);
      }
    }
  });

  return (
    <group>
      {particles.map((_, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            sparkRefs.current[idx] = el;
          }}
          visible={false}
        >
          <boxGeometry args={[0.16, 0.16, 0.16]} />
          <meshBasicMaterial color={idx % 2 === 0 ? '#f59e0b' : '#f43f5e'} />
        </mesh>
      ))}
    </group>
  );
}

const SKID_POOL_SIZE = 28;

export function SkidMarks({ gameStatus, speedRef, playerXRef, playerYRef, isBraking, isSnappingLane, playerMode }) {
  const skidRefs = useRef([]);
  const spawnAccumRef = useRef(0);
  const nextIdxRef = useRef(0);

  const pool = useMemo(
    () =>
      Array.from({ length: SKID_POOL_SIZE }, () => ({
        x: 0,
        z: 50,
        life: 0,
      })),
    []
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const isPlaying = gameStatus === 'playing';
    const speed = isPlaying ? speedRef.current : 0;
    const onGround = (playerYRef?.current ?? 0) < 0.12;

    if (isPlaying && onGround && (isBraking || isSnappingLane)) {
      spawnAccumRef.current += dt;
      if (spawnAccumRef.current > 0.04) {
        spawnAccumRef.current = 0;
        const slot = pool[nextIdxRef.current];
        nextIdxRef.current = (nextIdxRef.current + 1) % SKID_POOL_SIZE;
        slot.x = playerXRef.current;
        slot.z = 1.1;
        slot.life = 0.65;
      }
    }

    for (let i = 0; i < SKID_POOL_SIZE; i++) {
      const s = pool[i];
      const group = skidRefs.current[i];
      if (s.life > 0) {
        s.z += speed * dt;
        s.life -= dt;
      }
      if (group) {
        group.visible = s.life > 0;
        group.position.set(s.x, 0.018, s.z);
      }
    }
  });

  const tireOffset = playerMode === 'bike' ? 0 : 0.85;

  return (
    <group>
      {pool.map((_, idx) => (
        <group
          key={idx}
          ref={(el) => {
            skidRefs.current[idx] = el;
          }}
          visible={false}
        >
          {playerMode === 'bike' ? (
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.18, 1.4]} />
              <meshBasicMaterial color="#1e293b" transparent opacity={0.38} />
            </mesh>
          ) : (
            <>
              <mesh position={[-tireOffset, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.2, 1.4]} />
                <meshBasicMaterial color="#1e293b" transparent opacity={0.35} />
              </mesh>
              <mesh position={[tireOffset, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.2, 1.4]} />
                <meshBasicMaterial color="#1e293b" transparent opacity={0.35} />
              </mesh>
            </>
          )}
        </group>
      ))}
    </group>
  );
}

const PUFF_POOL_SIZE = 20;

export function RoadDustAndSmoke({
  gameStatus,
  speedRef,
  playerXRef,
  playerYRef,
  isBoosting,
  isBraking,
}) {
  const puffRefs = useRef([]);
  const spawnAccumRef = useRef(0);
  const nextIdxRef = useRef(0);

  const pool = useMemo(
    () =>
      Array.from({ length: PUFF_POOL_SIZE }, () => ({
        x: 0,
        y: 0.2,
        z: 50,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 0.45,
        isSmoke: true,
      })),
    []
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const isPlaying = gameStatus === 'playing';
    const speed = isPlaying ? speedRef.current : 0;
    const onGround = (playerYRef?.current ?? 0) < 0.15;

    if (isPlaying && onGround && (isBoosting || isBraking)) {
      spawnAccumRef.current += dt;
      if (spawnAccumRef.current > 0.045) {
        spawnAccumRef.current = 0;
        const slot = pool[nextIdxRef.current];
        nextIdxRef.current = (nextIdxRef.current + 1) % PUFF_POOL_SIZE;
        slot.x = playerXRef.current + (Math.random() - 0.5) * 0.65;
        slot.y = isBraking ? 0.18 : 0.34;
        slot.z = 2.2;
        slot.vx = (Math.random() - 0.5) * 1.4;
        slot.vy = 0.6 + Math.random() * 0.8;
        slot.maxLife = isBraking ? 0.48 : 0.36;
        slot.life = slot.maxLife;
        slot.isSmoke = !isBraking;
      }
    }

    for (let i = 0; i < PUFF_POOL_SIZE; i++) {
      const p = pool[i];
      const mesh = puffRefs.current[i];
      if (p.life > 0) {
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += speed * 0.75 * dt;
      }
      if (mesh) {
        mesh.visible = p.life > 0;
        if (p.life > 0) {
          const progress = 1 - p.life / p.maxLife;
          const scale = 0.2 + progress * 0.55;
          mesh.position.set(p.x, p.y, p.z);
          mesh.scale.setScalar(scale);
        }
      }
    }
  });

  return (
    <group>
      {pool.map((_, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            puffRefs.current[idx] = el;
          }}
          visible={false}
        >
          <dodecahedronGeometry args={[0.32, 0]} />
          <meshBasicMaterial color="#e2e8f0" transparent opacity={0.32} />
        </mesh>
      ))}
    </group>
  );
}

const WEATHER_COUNT = 96; // < 120 points for locked 60 FPS

export function WeatherParticles({ enabled, biomeIndex, speedRef, gameStatus }) {
  const pointsRef = useRef();

  const positions = useMemo(() => {
    const arr = new Float32Array(WEATHER_COUNT * 3);
    for (let i = 0; i < WEATHER_COUNT; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 26;
      arr[i * 3 + 1] = 0.5 + Math.random() * 11;
      arr[i * 3 + 2] = -Math.random() * 65 + 10;
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (!enabled || !pointsRef.current) return;
    const dt = Math.min(delta, 0.05);
    const speed = gameStatus === 'playing' ? speedRef.current : 8;
    const posAttr = pointsRef.current.geometry.attributes.position;
    const arr = posAttr.array;

    const driftX = biomeIndex === 1 ? 3.5 : biomeIndex === 2 ? 0.9 : 0.4;
    const fallY = biomeIndex === 2 ? -2.2 : biomeIndex === 1 ? -0.35 : -0.2;

    for (let i = 0; i < WEATHER_COUNT; i++) {
      const ix = i * 3;
      arr[ix] += driftX * dt;
      arr[ix + 1] += fallY * dt;
      arr[ix + 2] += speed * 0.65 * dt;

      if (arr[ix] > 14) arr[ix] = -14;
      if (arr[ix + 1] < 0.2) arr[ix + 1] = 11.5;
      if (arr[ix + 2] > 12) arr[ix + 2] = -58 - Math.random() * 10;
    }
    posAttr.needsUpdate = true;
  });

  if (!enabled) return null;

  const color =
    biomeIndex === 2 ? '#ffffff' : biomeIndex === 1 ? '#e0f2fe' : '#e7d8c5';
  const size = biomeIndex === 2 ? 0.22 : biomeIndex === 1 ? 0.18 : 0.14;

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={WEATHER_COUNT}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        color={color}
        size={size}
        transparent
        opacity={biomeIndex === 2 ? 0.78 : 0.48}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}
