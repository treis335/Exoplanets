"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Float, OrbitControls, Stars } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

function createSurfaceTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  if (!context) return null;

  const base = context.createLinearGradient(0, 0, 1024, 512);
  base.addColorStop(0, "#342b3b");
  base.addColorStop(0.28, "#76504f");
  base.addColorStop(0.55, "#b17b68");
  base.addColorStop(0.78, "#634958");
  base.addColorStop(1, "#292d45");
  context.fillStyle = base;
  context.fillRect(0, 0, 1024, 512);

  let seed = 43127;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 95; i++) {
    const x = random() * 1024;
    const y = random() * 512;
    const radiusX = 12 + random() * 100;
    const radiusY = 5 + random() * 36;
    context.beginPath();
    context.ellipse(x, y, radiusX, radiusY, random() * Math.PI, 0, Math.PI * 2);
    context.fillStyle = random() > 0.48
      ? `rgba(25, 30, 48, ${0.025 + random() * 0.09})`
      : `rgba(235, 171, 130, ${0.025 + random() * 0.08})`;
    context.fill();
  }

  for (let i = 0; i < 1500; i++) {
    const x = random() * 1024;
    const y = random() * 512;
    context.fillStyle = random() > 0.5
      ? "rgba(12, 16, 29, 0.12)"
      : "rgba(255, 207, 165, 0.08)";
    context.fillRect(x, y, 1 + random() * 3, 1 + random() * 2);
  }

  const haze = context.createLinearGradient(0, 140, 0, 370);
  haze.addColorStop(0, "rgba(232, 183, 151, 0)");
  haze.addColorStop(0.5, "rgba(235, 192, 166, 0.12)");
  haze.addColorStop(1, "rgba(232, 183, 151, 0)");
  context.fillStyle = haze;
  context.fillRect(0, 140, 1024, 230);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function FeaturedPlanet() {
  const planet = useRef<THREE.Mesh>(null);
  const atmosphere = useRef<THREE.Mesh>(null);
  const surface = useMemo(() => createSurfaceTexture(), []);

  useEffect(() => () => surface?.dispose(), [surface]);

  useFrame((state, delta) => {
    if (planet.current) {
      planet.current.rotation.y += delta * 0.055;
      planet.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.12) * 0.025;
    }
    if (atmosphere.current) atmosphere.current.rotation.y -= delta * 0.012;
  });

  return (
    <Float speed={0.48} rotationIntensity={0.045} floatIntensity={0.12}>
      <group position={[0.8, -0.15, 0]}>
        <mesh ref={planet}>
          <sphereGeometry args={[1.48, 112, 112]} />
          <meshStandardMaterial
            map={surface ?? undefined}
            color="#d5a18a"
            roughness={0.94}
            metalness={0.015}
            bumpMap={surface ?? undefined}
            bumpScale={0.035}
            emissive="#321d36"
            emissiveIntensity={0.12}
          />
        </mesh>
        <mesh ref={atmosphere} scale={1.055}>
          <sphereGeometry args={[1.48, 72, 72]} />
          <meshBasicMaterial color="#a98bff" transparent opacity={0.065} side={THREE.BackSide} />
        </mesh>
        <mesh scale={1.075}>
          <sphereGeometry args={[1.48, 72, 72]} />
          <meshBasicMaterial color="#8dc8e9" transparent opacity={0.035} side={THREE.BackSide} />
        </mesh>
        <mesh rotation={[0.25, 0.1, -0.35]} scale={[2.05, 0.055, 2.05]}>
          <torusGeometry args={[1.65, 0.012, 8, 160]} />
          <meshBasicMaterial color="#b4a1e9" transparent opacity={0.24} />
        </mesh>
      </group>
    </Float>
  );
}

function NebulaDust() {
  const points = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const values = new Float32Array(850 * 3);
    let seed = 19871;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 850; i++) {
      const radius = 2.8 + random() * 7.5;
      const angle = random() * Math.PI * 2;
      values[i * 3] = Math.cos(angle) * radius;
      values[i * 3 + 1] = (random() - 0.5) * 7;
      values[i * 3 + 2] = Math.sin(angle) * radius - 1.5;
    }
    return values;
  }, []);

  useFrame((_, delta) => {
    if (points.current) points.current.rotation.y += delta * 0.004;
  });

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#9ab8e9" size={0.018} transparent opacity={0.62} sizeAttenuation />
    </points>
  );
}

export default function UniverseScene() {
  return (
    <Canvas
      camera={{ position: [0, 0.15, 7.2], fov: 43 }}
      dpr={[1, 1.35]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
    >
      <ambientLight intensity={0.48} />
      <directionalLight position={[-4, 3, 5]} intensity={2.25} color="#d4e0ff" />
      <pointLight position={[3, -1, 2]} intensity={13} color="#8d75ff" distance={8} />
      <pointLight position={[-4, 2, -3]} intensity={8} color="#71d9ec" distance={9} />
      <Stars radius={85} depth={55} count={2200} factor={3.2} saturation={0.3} fade speed={0.18} />
      <NebulaDust />
      <FeaturedPlanet />
      <OrbitControls
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={0.55}
        zoomSpeed={0.72}
        minDistance={4.5}
        maxDistance={10}
        minPolarAngle={Math.PI / 2.8}
        maxPolarAngle={Math.PI / 1.9}
      />
    </Canvas>
  );
}
