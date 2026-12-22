"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls, Stars } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Exoplanet } from "@/lib/catalog/types";

type Props = { planet: Exoplanet | null; language: "en" | "pt" };

function createSurfaceTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024; canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const gradient = ctx.createLinearGradient(0, 0, 1024, 512);
  gradient.addColorStop(0, "#342b3b"); gradient.addColorStop(.28, "#76504f");
  gradient.addColorStop(.55, "#b17b68"); gradient.addColorStop(.78, "#634958"); gradient.addColorStop(1, "#292d45");
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1024, 512);
  let seed = 43127;
  const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = random() > .5 ? "rgba(12,16,29,.13)" : "rgba(255,207,165,.09)";
    ctx.fillRect(random() * 1024, random() * 512, 1 + random() * 4, 1 + random() * 2);
  }
  for (let i = 0; i < 100; i++) {
    ctx.beginPath(); ctx.ellipse(random() * 1024, random() * 512, 10 + random() * 90, 4 + random() * 30, random() * Math.PI, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(20,25,42,${.025 + random() * .1})`; ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  return texture;
}

function SystemScene({ planet, language }: Props) {
  const planetRef = useRef<THREE.Mesh>(null);
  const orbitGroup = useRef<THREE.Group>(null);
  const starRef = useRef<THREE.Mesh>(null);
  const texture = useMemo(() => createSurfaceTexture(), []);
  useEffect(() => () => texture?.dispose(), [texture]);

  const orbitRadius = useMemo(() => {
    const au = planet?.pl_orbsmax;
    if (!au || !Number.isFinite(au) || au <= 0) return 3.15;
    return THREE.MathUtils.clamp(2.1 + Math.log10(au + 1) * 1.05, 2.25, 4.15);
  }, [planet?.pl_orbsmax]);
  const planetRadius = useMemo(() => {
    const radius = planet?.pl_rade;
    if (!radius || !Number.isFinite(radius) || radius <= 0) return .28;
    return THREE.MathUtils.clamp(.19 + Math.log10(radius + 1) * .12, .2, .43);
  }, [planet?.pl_rade]);
  const starRadius = useMemo(() => {
    const radius = planet?.st_rad;
    if (!radius || !Number.isFinite(radius) || radius <= 0) return .58;
    return THREE.MathUtils.clamp(.38 + Math.log10(radius + 1) * .22, .4, .78);
  }, [planet?.st_rad]);
  const starColor = useMemo(() => {
    const temp = planet?.st_teff ?? 5600;
    if (temp < 3900) return "#ff9b62";
    if (temp < 5200) return "#ffd09a";
    if (temp < 6500) return "#fff0ce";
    if (temp < 9000) return "#d7e5ff";
    return "#a9c8ff";
  }, [planet?.st_teff]);
  const period = planet?.pl_orbper;
  const speed = period && period > 0 ? THREE.MathUtils.clamp(1.2 / Math.sqrt(period), .035, .42) : .12;

  useFrame((state, delta) => {
    if (orbitGroup.current) orbitGroup.current.rotation.y += delta * speed;
    if (planetRef.current) { planetRef.current.rotation.y += delta * .13; planetRef.current.rotation.x = Math.sin(state.clock.elapsedTime * .15) * .025; }
    if (starRef.current) starRef.current.rotation.y += delta * .025;
  });

  return <>
    <ambientLight intensity={.22} />
    <Stars radius={90} depth={55} count={2400} factor={3.1} saturation={.25} fade speed={.12} />
    <pointLight position={[0, 0, 0]} intensity={105} distance={18} decay={2} color={starColor} />
    <group position={[.35, -.15, 0]}>
      <mesh ref={starRef}><sphereGeometry args={[starRadius, 64, 64]} /><meshStandardMaterial color={starColor} emissive={starColor} emissiveIntensity={2.2} roughness={.3} /></mesh>
      <mesh scale={starRadius * 1.32}><sphereGeometry args={[1, 48, 48]} /><meshBasicMaterial color={starColor} transparent opacity={.09} side={THREE.BackSide} /></mesh>
      <Html position={[0, starRadius + .32, 0]} center distanceFactor={10} style={{ pointerEvents: "none", whiteSpace: "nowrap" }}>
        <span className="space-label">{planet?.hostname ?? (language === "pt" ? "Estrela hospedeira" : "Host star")}</span>
      </Html>
      <mesh rotation={[Math.PI / 2.35, 0, 0]}><torusGeometry args={[orbitRadius, .009, 8, 180]} /><meshBasicMaterial color="#83cfe8" transparent opacity={.38} /></mesh>
      <group ref={orbitGroup}><group position={[orbitRadius, 0, 0]}>
        <mesh ref={planetRef}><sphereGeometry args={[planetRadius, 64, 64]} /><meshStandardMaterial map={texture ?? undefined} color="#d5a18a" roughness={.9} metalness={.01} bumpMap={texture ?? undefined} bumpScale={.025} /></mesh>
        <mesh scale={planetRadius * 1.12}><sphereGeometry args={[1, 48, 48]} /><meshBasicMaterial color="#91c9ef" transparent opacity={.07} side={THREE.BackSide} /></mesh>
        <Html position={[0, planetRadius + .22, 0]} center distanceFactor={10} style={{ pointerEvents: "none", whiteSpace: "nowrap" }}>
          <span className="space-label">{planet?.pl_name ?? (language === "pt" ? "Exoplaneta" : "Exoplanet")}</span>
        </Html>
      </group></group>
    </group>
    <OrbitControls enablePan={false} enableDamping dampingFactor={.075} rotateSpeed={.55} zoomSpeed={.7} minDistance={4.5} maxDistance={11} minPolarAngle={Math.PI / 3.2} maxPolarAngle={Math.PI / 1.65} />
  </>;
}

export default function UniverseScene({ planet, language }: Props) {
  return <Canvas camera={{ position: [0, 3.1, 8.5], fov: 42 }} dpr={[1, 1.3]} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}>
    <SystemScene planet={planet} language={language} />
  </Canvas>;
}
