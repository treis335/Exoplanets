"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Float, OrbitControls, Stars } from "@react-three/drei";
import { useRef } from "react";
import * as THREE from "three";

function FeaturedPlanet() {
  const planet = useRef<THREE.Mesh>(null);
  const atmosphere = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (planet.current) {
      planet.current.rotation.y += delta * 0.075;
      planet.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.12) * 0.035;
    }
    if (atmosphere.current) atmosphere.current.rotation.y -= delta * 0.018;
  });

  return (
    <Float speed={0.65} rotationIntensity={0.08} floatIntensity={0.18}>
      <group position={[0.8, -0.15, 0]}>
        <mesh ref={planet}>
          <sphereGeometry args={[1.48, 96, 96]} />
          <meshStandardMaterial
            color="#a66c62"
            roughness={0.92}
            metalness={0.02}
            emissive="#321d36"
            emissiveIntensity={0.18}
          />
        </mesh>
        <mesh ref={atmosphere} scale={1.055}>
          <sphereGeometry args={[1.48, 64, 64]} />
          <meshBasicMaterial color="#a98bff" transparent opacity={0.075} side={THREE.BackSide} />
        </mesh>
        <mesh rotation={[0.25, 0.1, -0.35]} scale={[2.05, 0.055, 2.05]}>
          <torusGeometry args={[1.65, 0.012, 8, 160]} />
          <meshBasicMaterial color="#b4a1e9" transparent opacity={0.28} />
        </mesh>
      </group>
    </Float>
  );
}

function NebulaDust() {
  const points = useRef<THREE.Points>(null);
  const positions = new Float32Array(850 * 3);
  for (let i = 0; i < 850; i++) {
    const radius = 2.8 + Math.random() * 7.5;
    const angle = Math.random() * Math.PI * 2;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 7;
    positions[i * 3 + 2] = Math.sin(angle) * radius - 1.5;
  }
  useFrame((_, delta) => {
    if (points.current) points.current.rotation.y += delta * 0.006;
  });
  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#9ab8e9" size={0.018} transparent opacity={0.7} sizeAttenuation />
    </points>
  );
}

export default function UniverseScene() {
  return (
    <Canvas camera={{ position: [0, 0.15, 7.2], fov: 43 }} dpr={[1, 1.6]} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={0.55} />
      <directionalLight position={[-4, 3, 5]} intensity={2.2} color="#c6d9ff" />
      <pointLight position={[3, -1, 2]} intensity={16} color="#8d75ff" distance={8} />
      <pointLight position={[-4, 2, -3]} intensity={10} color="#71d9ec" distance={9} />
      <Stars radius={85} depth={55} count={2600} factor={3.5} saturation={0.3} fade speed={0.25} />
      <NebulaDust />
      <FeaturedPlanet />
      <OrbitControls enablePan={false} minDistance={4.5} maxDistance={10} minPolarAngle={Math.PI / 2.8} maxPolarAngle={Math.PI / 1.9} />
    </Canvas>
  );
}
