import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import PlayerVehicle from './PlayerVehicle';
import { getVehicleById } from '../utils/gameData';

function RivalSlot({ rival, myDistanceRef, spectateTargetId }) {
  const groupRef = useRef();
  const badgeRef = useRef();
  const wheelSpinRef = useRef(20);
  const smoothedRef = useRef({ x: 0, y: 0, z: 0, lean: 0 });

  const vehicle = useMemo(
    () => getVehicleById(rival.vehicleId),
    [rival.vehicleId]
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const st = rival.state || {};
    wheelSpinRef.current = st.isCrashed ? 0 : 22;
    const myDist = myDistanceRef.current || 0;
    const targetZ = -((st.zDistance || 0) - myDist);
    const targetX = st.laneX || 0;
    const targetY = st.yJump || 0;
    const targetLean = st.leanAngle || 0;

    // Frame-rate-independent exponential damping (zero network stutter)
    const damp = 1 - Math.exp(-15 * dt);
    const s = smoothedRef.current;
    s.x += (targetX - s.x) * damp;
    s.y += (targetY - s.y) * damp;
    s.z += (targetZ - s.z) * damp;
    s.lean += (targetLean - s.lean) * damp;

    if (groupRef.current) {
      // Hide rival if too far behind or ahead
      const visible = s.z > -160 && s.z < 35;
      groupRef.current.visible = visible;
      groupRef.current.position.set(s.x, s.y, s.z);
      groupRef.current.rotation.z = s.lean;
    }

    if (badgeRef.current) {
      if (st.isCrashed) {
        badgeRef.current.textContent = `${rival.name} • CRASHED`;
      } else {
        const diff = Math.round((st.zDistance || 0) - myDist);
        const sign = diff >= 0 ? `+${diff}m` : `${diff}m`;
        badgeRef.current.textContent = `${rival.name} • ${sign}`;
      }
    }
  });

  const isCrashed = rival.state?.isCrashed;
  const isBoosting = rival.state?.isBoosting;
  const isSpectated = spectateTargetId === rival.id;

  return (
    <group ref={groupRef} position={[0, 0, -10]}>
      <PlayerVehicle
        vehicle={vehicle}
        isBoosting={Boolean(isBoosting && !isCrashed)}
        wheelSpinRef={wheelSpinRef}
      />

      <Html
        position={[0, vehicle.mode === 'bike' ? 2.1 : 1.9, 0]}
        center
        distanceFactor={16}
        zIndexRange={[10, 0]}
      >
        <div
          className={`px-2.5 py-0.5 rounded-full text-[11px] font-black tracking-wide whitespace-nowrap border shadow-md backdrop-blur-md transition ${
            isCrashed
              ? 'bg-rose-100/90 border-rose-300 text-rose-700'
              : isSpectated
                ? 'bg-blue-600 border-blue-400 text-white'
                : 'bg-[#FAF9F6]/90 border-[#E2DFD7] text-[#1E293B]'
          }`}
        >
          <span ref={badgeRef}>{rival.name}</span>
        </div>
      </Html>
    </group>
  );
}

export default function RivalVehicles({
  rivals,
  myDistanceRef,
  spectateTargetId,
}) {
  if (!rivals || rivals.length === 0) return null;

  return (
    <group>
      {rivals.map((rival) => (
        <RivalSlot
          key={rival.id}
          rival={rival}
          myDistanceRef={myDistanceRef}
          spectateTargetId={spectateTargetId}
        />
      ))}
    </group>
  );
}
