import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function DetailedWheel({ radius = 0.36, width = 0.28, accentColor = '#e2e8f0', isLeft = true }) {
  const spokes = [0, 1, 2, 3, 4];
  const rimSide = isLeft ? -width * 0.42 : width * 0.42;
  return (
    <group>
      {/* Rubber Tire */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[radius, radius, width, 24]} />
        <meshStandardMaterial color="#181e29" roughness={0.85} metalness={0.08} />
      </mesh>
      {/* Inner Rim Barrel */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[radius * 0.62, radius * 0.62, width + 0.01, 18]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* Red Brake Caliper (stationary relative to hub look) */}
      <mesh position={[rimSide * 0.55, 0.08, -0.09]}>
        <boxGeometry args={[width * 0.35, 0.14, 0.12]} />
        <meshStandardMaterial color="#dc2626" metalness={0.4} roughness={0.3} />
      </mesh>
      {/* Metallic 5-Spoke Rim */}
      <group position={[rimSide, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, 0.05, 12]} />
          <meshStandardMaterial color={accentColor} metalness={0.9} roughness={0.15} />
        </mesh>
        {spokes.map((i) => {
          const angle = (i / 5) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[0, Math.cos(angle) * radius * 0.3, Math.sin(angle) * radius * 0.3]}
              rotation={[angle, 0, 0]}
            >
              <boxGeometry args={[0.035, radius * 0.54, 0.045]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.14} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

function CarModel({ vehicle, isBoosting, isBraking, isAirborne, wheelSpinRef }) {
  const carPitchGroup = useRef();
  const flWheel = useRef();
  const frWheel = useRef();
  const rlWheel = useRef();
  const rrWheel = useRef();
  const flameLeft = useRef();
  const flameRight = useRef();

  const isPhantom = vehicle.id === 'phantom_x';
  const isViper = vehicle.id === 'viper_gt';

  // Sculpted aerodynamic side-profile extruded along X and centered
  const bodyGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    // Profile in (Z, Y) plane: front at -2.15, rear at +2.15
    shape.moveTo(-2.12, 0.22);
    shape.lineTo(-2.15, 0.42);
    shape.lineTo(-1.82, 0.58); // Front hood nose
    shape.lineTo(-0.98, 0.72); // Hood base
    shape.lineTo(-0.42, 1.12); // Windshield slope
    shape.lineTo(0.55, 1.14);  // Roofline
    shape.lineTo(1.38, 0.84);  // Fastback rear glass
    shape.lineTo(2.08, 0.78);  // Rear deck
    shape.lineTo(2.14, 0.44);  // Rear bumper
    shape.lineTo(2.04, 0.22);  // Rear diffuser
    shape.closePath();

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: 1.76,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.08,
      bevelThickness: 0.08,
    });
    // Rotate so shape's X becomes Z, and extrude depth centers on X=0
    geom.rotateY(Math.PI / 2);
    geom.translate(-0.88, 0, 0);
    geom.computeVertexNormals();
    return geom;
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const spin = wheelSpinRef?.current ?? 18;
    [flWheel, frWheel, rlWheel, rrWheel].forEach((w) => {
      if (w.current) w.current.rotation.x -= spin * dt;
    });

    if (carPitchGroup.current) {
      const targetPitch = isAirborne ? 0.22 : isBraking ? -0.048 : isBoosting ? 0.025 : 0;
      const damp = 1 - Math.exp(-10 * dt);
      carPitchGroup.current.rotation.x +=
        (targetPitch - carPitchGroup.current.rotation.x) * damp;

      // Realistic subtle road suspension bounce
      const bounce = isAirborne ? 0 : Math.sin(state.clock.elapsedTime * 15) * 0.011;
      carPitchGroup.current.position.y = bounce;
    }

    if (isBoosting) {
      const flicker = 0.85 + Math.sin(state.clock.elapsedTime * 55) * 0.25;
      if (flameLeft.current) flameLeft.current.scale.set(1, 1, flicker * 1.4);
      if (flameRight.current) flameRight.current.scale.set(1, 1, flicker * 1.4);
    }
  });

  const wheelPositions = [
    [-0.96, 0.35, -1.32, flWheel, true],
    [0.96, 0.35, -1.32, frWheel, false],
    [-0.98, 0.37, 1.32, rlWheel, true],
    [0.98, 0.37, 1.32, rrWheel, false],
  ];

  return (
    <group>
      {/* Ground Contact Shadow */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.35, 4.5]} />
        <meshBasicMaterial color="#0f172a" transparent opacity={0.3} />
      </mesh>

      <group ref={carPitchGroup}>
        {/* Sculpted Aerodynamic Chassis */}
        <mesh geometry={bodyGeometry} castShadow receiveShadow>
          <meshPhysicalMaterial
            color={vehicle.color}
            metalness={0.48}
            roughness={0.14}
            clearcoat={1}
            clearcoatRoughness={0.06}
            envMapIntensity={1.35}
          />
        </mesh>

        {/* Curved Tinted Cockpit Glass Canopy */}
        <mesh position={[0, 0.91, 0.08]} rotation={[0.04, 0, 0]} castShadow>
          <boxGeometry args={[1.48, 0.36, 1.65]} />
          <meshPhysicalMaterial
            color="#0b1320"
            metalness={0.2}
            roughness={0.04}
            clearcoat={1}
            envMapIntensity={1.6}
          />
        </mesh>
        <mesh position={[0, 0.88, -0.72]} rotation={[0.58, 0, 0]}>
          <boxGeometry args={[1.44, 0.14, 0.82]} />
          <meshPhysicalMaterial
            color="#0b1320"
            metalness={0.2}
            roughness={0.04}
            clearcoat={1}
            envMapIntensity={1.6}
          />
        </mesh>

        {/* Front Splitter & Intake Grille */}
        <mesh position={[0, 0.21, -2.12]} castShadow>
          <boxGeometry args={[1.98, 0.07, 0.28]} />
          <meshStandardMaterial color="#111827" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.36, -2.21]}>
          <boxGeometry args={[1.15, 0.16, 0.06]} />
          <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.4} />
        </mesh>

        {/* Side-View Mirrors */}
        <mesh position={[-1.02, 0.82, -0.58]} castShadow>
          <boxGeometry args={[0.22, 0.1, 0.14]} />
          <meshPhysicalMaterial color={vehicle.color} clearcoat={1} roughness={0.15} />
        </mesh>
        <mesh position={[1.02, 0.82, -0.58]} castShadow>
          <boxGeometry args={[0.22, 0.1, 0.14]} />
          <meshPhysicalMaterial color={vehicle.color} clearcoat={1} roughness={0.15} />
        </mesh>

        {/* Accent Racing Stripe */}
        <mesh position={[0, 0.69, -1.42]} rotation={[0.16, 0, 0]}>
          <boxGeometry args={[0.28, 0.04, 1.15]} />
          <meshPhysicalMaterial color={vehicle.accent} clearcoat={1} roughness={0.15} />
        </mesh>

        {/* Aerodynamic Rear Wing Spoiler */}
        <group position={[0, 0.96, 1.88]}>
          <mesh position={[-0.58, -0.14, 0]}>
            <boxGeometry args={[0.07, 0.26, 0.2]} />
            <meshStandardMaterial color="#111827" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[0.58, -0.14, 0]}>
            <boxGeometry args={[0.07, 0.26, 0.2]} />
            <meshStandardMaterial color="#111827" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.02, 0.04]} rotation={[-0.08, 0, 0]} castShadow>
            <boxGeometry args={[isPhantom ? 2.15 : isViper ? 2.02 : 1.86, 0.06, 0.34]} />
            <meshPhysicalMaterial
              color={isPhantom ? '#0f172a' : vehicle.color}
              metalness={0.5}
              roughness={0.15}
              clearcoat={1}
            />
          </mesh>
        </group>

        {/* Glowing LED Projector Headlights + Subtle Road Light Cones */}
        <mesh position={[-0.68, 0.46, -2.18]}>
          <boxGeometry args={[0.36, 0.11, 0.06]} />
          <meshStandardMaterial color="#ffffff" emissive="#fef9c3" emissiveIntensity={2.1} />
        </mesh>
        <mesh position={[0.68, 0.46, -2.18]}>
          <boxGeometry args={[0.36, 0.11, 0.06]} />
          <meshStandardMaterial color="#ffffff" emissive="#fef9c3" emissiveIntensity={2.1} />
        </mesh>
        <mesh position={[-0.68, 0.04, -4.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.1, 4.6]} />
          <meshBasicMaterial color="#fef9c3" transparent opacity={0.12} />
        </mesh>
        <mesh position={[0.68, 0.04, -4.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.1, 4.6]} />
          <meshBasicMaterial color="#fef9c3" transparent opacity={0.12} />
        </mesh>

        {/* Bright Red Brake / Tail Lights */}
        <mesh position={[-0.64, 0.56, 2.2]}>
          <boxGeometry args={[0.46, 0.13, 0.06]} />
          <meshStandardMaterial
            color="#ef4444"
            emissive="#ff1122"
            emissiveIntensity={isBraking ? 3.5 : 1.7}
          />
        </mesh>
        <mesh position={[0.64, 0.56, 2.2]}>
          <boxGeometry args={[0.46, 0.13, 0.06]} />
          <meshStandardMaterial
            color="#ef4444"
            emissive="#ff1122"
            emissiveIntensity={isBraking ? 3.5 : 1.7}
          />
        </mesh>
        <mesh position={[0, 0.56, 2.2]}>
          <boxGeometry args={[0.74, 0.05, 0.05]} />
          <meshStandardMaterial
            color="#ef4444"
            emissive="#ff1122"
            emissiveIntensity={isBraking ? 3.2 : 1.2}
          />
        </mesh>

        {/* Dual Chrome Rear Exhaust Tips */}
        <mesh position={[-0.45, 0.27, 2.22]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.085, 0.085, 0.18, 14]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.15} />
        </mesh>
        <mesh position={[0.45, 0.27, 2.22]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.085, 0.085, 0.18, 14]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.15} />
        </mesh>

        {/* Nitro Boost Exhaust Flames */}
        {isBoosting && (
          <group>
            <mesh ref={flameLeft} position={[-0.45, 0.27, 2.86]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.15, 1.3, 12]} />
              <meshBasicMaterial color="#2563eb" transparent opacity={0.86} />
            </mesh>
            <mesh ref={flameRight} position={[0.45, 0.27, 2.86]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.15, 1.3, 12]} />
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.86} />
            </mesh>
          </group>
        )}

        {/* 4 Detailed Spinning Wheels */}
        {wheelPositions.map(([x, y, z, ref, isLeft], idx) => (
          <group key={idx} ref={ref} position={[x, y, z]}>
            <DetailedWheel radius={0.35} width={0.28} isLeft={isLeft} />
          </group>
        ))}
      </group>
    </group>
  );
}

function BikeModel({ vehicle, isBoosting, isBraking, isAirborne, wheelSpinRef }) {
  const frontWheel = useRef();
  const rearWheel = useRef();
  const bikePitchGroup = useRef();
  const flameRef = useRef();

  // Sculpted fairing & fuel tank profile
  const fairingGeom = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-1.05, 0.56);
    shape.lineTo(-0.88, 0.92);
    shape.lineTo(-0.35, 0.98); // Tank crest
    shape.lineTo(0.28, 0.82);  // Seat dip
    shape.lineTo(0.95, 0.94);  // Tail cowl
    shape.lineTo(1.06, 0.78);
    shape.lineTo(0.3, 0.54);
    shape.lineTo(-0.78, 0.48);
    shape.closePath();

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.05,
      bevelThickness: 0.05,
    });
    geom.rotateY(Math.PI / 2);
    geom.translate(-0.18, 0, 0);
    geom.computeVertexNormals();
    return geom;
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const spin = wheelSpinRef?.current ?? 22;
    if (frontWheel.current) frontWheel.current.rotation.x -= spin * dt;
    if (rearWheel.current) rearWheel.current.rotation.x -= spin * dt;

    if (bikePitchGroup.current) {
      const targetPitch = isAirborne ? 0.28 : isBraking ? -0.06 : isBoosting ? 0.36 : 0;
      const damp = 1 - Math.exp(-9 * dt);
      bikePitchGroup.current.rotation.x +=
        (targetPitch - bikePitchGroup.current.rotation.x) * damp;
    }

    if (isBoosting && flameRef.current) {
      const flicker = 0.85 + Math.sin(state.clock.elapsedTime * 60) * 0.28;
      flameRef.current.scale.set(1, 1, flicker * 1.45);
    }
  });

  return (
    <group>
      {/* Ground Contact Shadow */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.1, 2.75]} />
        <meshBasicMaterial color="#0f172a" transparent opacity={0.3} />
      </mesh>

      <group position={[0, 0.38, 0.95]} ref={bikePitchGroup}>
        <group position={[0, -0.38, -0.95]}>
          {/* Rear & Front Spoked Racing Wheels */}
          <group ref={rearWheel} position={[0, 0.38, 0.95]}>
            <DetailedWheel radius={0.38} width={0.26} isLeft />
          </group>
          <group ref={frontWheel} position={[0, 0.36, -1.05]}>
            <DetailedWheel radius={0.36} width={0.2} isLeft />
          </group>

          {/* Engine Block & Swingarm */}
          <mesh position={[0, 0.54, 0.05]} castShadow>
            <boxGeometry args={[0.38, 0.36, 1.25]} />
            <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.28} />
          </mesh>

          {/* Sculpted Fairing & Fuel Tank */}
          <mesh geometry={fairingGeom} castShadow receiveShadow>
            <meshPhysicalMaterial
              color={vehicle.color}
              metalness={0.45}
              roughness={0.14}
              clearcoat={1}
              clearcoatRoughness={0.06}
              envMapIntensity={1.35}
            />
          </mesh>

          {/* Transparent Tinted Windscreen */}
          <mesh position={[0, 1.04, -0.78]} rotation={[0.68, 0, 0]}>
            <boxGeometry args={[0.36, 0.04, 0.42]} />
            <meshPhysicalMaterial
              color="#0f172a"
              transparent
              opacity={0.75}
              clearcoat={1}
              roughness={0.05}
            />
          </mesh>

          {/* Telescopic Front Forks */}
          <mesh position={[-0.13, 0.68, -0.88]} rotation={[0.34, 0, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.78, 10]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.14} />
          </mesh>
          <mesh position={[0.13, 0.68, -0.88]} rotation={[0.34, 0, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.78, 10]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.14} />
          </mesh>

          {/* Clip-on Handlebars */}
          <mesh position={[0, 0.96, -0.62]}>
            <boxGeometry args={[0.76, 0.045, 0.055]} />
            <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.2} />
          </mesh>

          {/* Headlight & Road Light Cone */}
          <mesh position={[0, 0.8, -1.06]}>
            <boxGeometry args={[0.24, 0.11, 0.06]} />
            <meshStandardMaterial color="#ffffff" emissive="#fef9c3" emissiveIntensity={2.0} />
          </mesh>
          <mesh position={[0, 0.04, -3.5]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.1, 3.8]} />
            <meshBasicMaterial color="#fef9c3" transparent opacity={0.12} />
          </mesh>

          {/* Tail Light */}
          <mesh position={[0, 0.92, 1.08]}>
            <boxGeometry args={[0.24, 0.08, 0.05]} />
            <meshStandardMaterial
              color="#ef4444"
              emissive="#ff1122"
              emissiveIntensity={isBraking ? 3.5 : 1.7}
            />
          </mesh>

          {/* Dual Under-Seat Exhaust Pipes */}
          {[-0.14, 0.14].map((x, idx) => (
            <mesh key={idx} position={[x, 0.78, 0.88]} rotation={[Math.PI / 2 - 0.12, 0, 0]}>
              <cylinderGeometry args={[0.045, 0.055, 0.42, 10]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.92} roughness={0.16} />
            </mesh>
          ))}
          {isBoosting && (
            <mesh
              ref={flameRef}
              position={[0, 0.82, 1.5]}
              rotation={[Math.PI / 2 - 0.12, 0, 0]}
            >
              <coneGeometry args={[0.14, 1.05, 10]} />
              <meshBasicMaterial color="#f97316" transparent opacity={0.9} />
            </mesh>
          )}

          {/* Articulated 3D Rider */}
          <group position={[0, 0.94, 0.14]}>
            {/* Torso */}
            <mesh position={[0, 0.28, -0.08]} rotation={[0.78, 0, 0]} castShadow>
              <boxGeometry args={[0.38, 0.54, 0.24]} />
              <meshStandardMaterial color="#1e293b" roughness={0.55} />
            </mesh>
            {/* Racing Suit Accent */}
            <mesh position={[0, 0.34, -0.05]} rotation={[0.78, 0, 0]}>
              <boxGeometry args={[0.14, 0.46, 0.26]} />
              <meshPhysicalMaterial color={vehicle.color} clearcoat={0.8} roughness={0.25} />
            </mesh>
            {/* Left & Right Bent Arms gripping handlebars */}
            {[-0.22, 0.22].map((sideX, idx) => (
              <group key={idx} position={[sideX, 0.34, -0.25]}>
                <mesh position={[0, -0.12, -0.22]} rotation={[1.15, 0, sideX > 0 ? 0.22 : -0.22]} castShadow>
                  <cylinderGeometry args={[0.055, 0.05, 0.46, 8]} />
                  <meshStandardMaterial color="#1e293b" roughness={0.6} />
                </mesh>
              </group>
            ))}
            {/* Left & Right Legs + Boots on Footpegs */}
            {[-0.2, 0.2].map((sideX, idx) => (
              <group key={idx} position={[sideX, -0.02, 0.08]}>
                <mesh position={[0, -0.16, -0.12]} rotation={[0.6, 0, 0]} castShadow>
                  <cylinderGeometry args={[0.07, 0.06, 0.38, 8]} />
                  <meshStandardMaterial color="#0f172a" roughness={0.65} />
                </mesh>
                <mesh position={[0, -0.34, 0.02]} rotation={[-0.35, 0, 0]} castShadow>
                  <cylinderGeometry args={[0.055, 0.05, 0.34, 8]} />
                  <meshStandardMaterial color="#334155" roughness={0.5} />
                </mesh>
              </group>
            ))}
            {/* Aerodynamic Helmet + Reflective Visor */}
            <mesh position={[0, 0.56, -0.38]} castShadow>
              <sphereGeometry args={[0.19, 18, 18]} />
              <meshPhysicalMaterial color="#ffffff" clearcoat={1} roughness={0.08} envMapIntensity={1.5} />
            </mesh>
            <mesh position={[0, 0.55, -0.51]}>
              <boxGeometry args={[0.25, 0.1, 0.14]} />
              <meshPhysicalMaterial color="#0f172a" metalness={0.85} roughness={0.04} clearcoat={1} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

export default function PlayerVehicle({
  vehicle,
  isBoosting = false,
  isBraking = false,
  isAirborne = false,
  hasShield = false,
  hasMagnet = false,
  wheelSpinRef,
  showroomMode = false,
}) {
  const showroomRef = useRef();

  useFrame((_, delta) => {
    if (showroomMode && showroomRef.current) {
      showroomRef.current.rotation.y += delta * 0.65;
    }
  });

  return (
    <group ref={showroomRef}>
      {vehicle.mode === 'bike' ? (
        <BikeModel
          vehicle={vehicle}
          isBoosting={isBoosting}
          isBraking={isBraking}
          isAirborne={isAirborne}
          wheelSpinRef={wheelSpinRef}
        />
      ) : (
        <CarModel
          vehicle={vehicle}
          isBoosting={isBoosting}
          isBraking={isBraking}
          isAirborne={isAirborne}
          wheelSpinRef={wheelSpinRef}
        />
      )}

      {hasShield && (
        <mesh position={[0, 0.85, 0]}>
          <sphereGeometry args={[vehicle.mode === 'bike' ? 1.55 : 2.45, 20, 16]} />
          <meshBasicMaterial color="#2563eb" wireframe transparent opacity={0.38} />
        </mesh>
      )}

      {hasMagnet && (
        <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.6, 1.9, 28]} />
          <meshBasicMaterial color="#f43f5e" transparent opacity={0.65} />
        </mesh>
      )}
    </group>
  );
}
