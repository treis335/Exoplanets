"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls, Stars } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Eye, EyeOff, Orbit, Pause, Play } from "lucide-react";
import type { Exoplanet } from "@/lib/catalog/types";

type Props = { planet: Exoplanet | null; language: "en" | "pt" };
type SystemPlanet = Pick<Exoplanet, "pl_name" | "hostname" | "pl_rade" | "pl_orbper" | "pl_orbsmax">;

function createSurfaceTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const gradient = ctx.createLinearGradient(0, 0, 1024, 512);
  gradient.addColorStop(0, "#342b3b");
  gradient.addColorStop(.28, "#76504f");
  gradient.addColorStop(.55, "#b17b68");
  gradient.addColorStop(.78, "#634958");
  gradient.addColorStop(1, "#292d45");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1024, 512);
  let seed = 43127;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = random() > .5 ? "rgba(12,16,29,.13)" : "rgba(255,207,165,.09)";
    ctx.fillRect(random() * 1024, random() * 512, 1 + random() * 4, 1 + random() * 2);
  }
  for (let i = 0; i < 100; i++) {
    ctx.beginPath();
    ctx.ellipse(random() * 1024, random() * 512, 10 + random() * 90, 4 + random() * 30, random() * Math.PI, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(20,25,42,${.025 + random() * .1})`;
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function orbitDistance(au: number | undefined, index: number) {
  if (typeof au !== "number" || !Number.isFinite(au) || au <= 0) return 2.15 + index * .72;
  return THREE.MathUtils.clamp(1.75 + Math.log10(au + 1) * 1.65, 2.05, 5.2);
}

function PlanetOrbit({ item, index, texture, selected, showOrbits }: {
  item: SystemPlanet;
  index: number;
  texture: THREE.Texture | null;
  selected: boolean;
  showOrbits: boolean;
}) {
  const orbit = useRef<THREE.Group>(null);
  const sphere = useRef<THREE.Mesh>(null);
  const distance = orbitDistance(item.pl_orbsmax, index);
  const radius = typeof item.pl_rade === "number" && item.pl_rade > 0
    ? THREE.MathUtils.clamp(.14 + Math.log10(item.pl_rade + 1) * .12, .16, .34)
    : .21;
  const speed = item.pl_orbper && item.pl_orbper > 0
    ? THREE.MathUtils.clamp(1.25 / Math.sqrt(item.pl_orbper), .035, .48)
    : .1 + index * .018;

  useFrame((state, delta) => {
    if (orbit.current) orbit.current.rotation.y += delta * speed;
    if (sphere.current) sphere.current.rotation.y += delta * .12;
  });

  return (
    <>
      {showOrbits && <mesh rotation={[Math.PI / 2.35, 0, 0]}>
        <torusGeometry args={[distance, selected ? .014 : .008, 8, 160]} />
        <meshBasicMaterial color={selected ? "#c4efff" : "#83cfe8"} transparent opacity={selected ? .72 : .28} />
      </mesh>}
      <group ref={orbit}>
        <group position={[distance, 0, 0]}>
          <mesh ref={sphere}>
            <sphereGeometry args={[radius, 40, 40]} />
            <meshStandardMaterial map={texture ?? undefined} color={selected ? "#e5b29a" : "#9b8eaa"} roughness={.9} />
          </mesh>
          {selected && <mesh scale={radius * 1.2}>
            <sphereGeometry args={[1, 32, 32]} />
            <meshBasicMaterial color="#91c9ef" transparent opacity={.1} side={THREE.BackSide} />
          </mesh>}
          <Html position={[0, radius + .2, 0]} center distanceFactor={10} style={{ pointerEvents: "none", whiteSpace: "nowrap" }}>
            <span className={selected ? "space-label space-label-selected" : "space-label"}>{item.pl_name}</span>
          </Html>
        </group>
      </group>
    </>
  );
}

function SystemScene({ planet, language, system, autoRotate, showOrbits }: Props & { system: SystemPlanet[]; autoRotate: boolean; showOrbits: boolean }) {
  const starRef = useRef<THREE.Mesh>(null);
  const texture = useMemo(() => createSurfaceTexture(), []);
  useEffect(() => () => texture?.dispose(), [texture]);

  const starRadius = planet?.st_rad && planet.st_rad > 0
    ? THREE.MathUtils.clamp(.38 + Math.log10(planet.st_rad + 1) * .22, .4, .78)
    : .58;
  const starColor = useMemo(() => {
    const temp = planet?.st_teff ?? 5600;
    if (temp < 3900) return "#ff9b62";
    if (temp < 5200) return "#ffd09a";
    if (temp < 6500) return "#fff0ce";
    if (temp < 9000) return "#d7e5ff";
    return "#a9c8ff";
  }, [planet?.st_teff]);

  useFrame((_, delta) => {
    if (starRef.current) starRef.current.rotation.y += delta * .025;
  });

  return (
    <>
      <ambientLight intensity={.22} />
      <Stars radius={90} depth={55} count={2200} factor={3} saturation={.25} fade speed={.12} />
      <pointLight position={[0, 0, 0]} intensity={105} distance={20} decay={2} color={starColor} />
      <group position={[.35, -.15, 0]}>
        <mesh ref={starRef}>
          <sphereGeometry args={[starRadius, 64, 64]} />
          <meshStandardMaterial color={starColor} emissive={starColor} emissiveIntensity={2.2} roughness={.3} />
        </mesh>
        <mesh scale={starRadius * 1.32}>
          <sphereGeometry args={[1, 48, 48]} />
          <meshBasicMaterial color={starColor} transparent opacity={.09} side={THREE.BackSide} />
        </mesh>
        <Html position={[0, starRadius + .32, 0]} center distanceFactor={10} style={{ pointerEvents: "none", whiteSpace: "nowrap" }}>
          <span className="space-label">{planet?.hostname ?? (language === "pt" ? "Estrela hospedeira" : "Host star")}</span>
        </Html>
        {system.map((item, index) => (
          <PlanetOrbit key={item.pl_name} item={item} index={index} texture={texture} selected={item.pl_name === planet?.pl_name} showOrbits={showOrbits} />
        ))}
      </group>
      <OrbitControls enablePan={false} enableDamping dampingFactor={.075} rotateSpeed={.55} zoomSpeed={.7} autoRotate={autoRotate} autoRotateSpeed={.42} minDistance={4.5} maxDistance={13} minPolarAngle={Math.PI / 3.2} maxPolarAngle={Math.PI / 1.65} />
    </>
  );
}

export default function UniverseScene({ planet, language }: Props) {
  const [system, setSystem] = useState<SystemPlanet[]>([]);
  const [autoRotate, setAutoRotate] = useState(false);
  const [showOrbits, setShowOrbits] = useState(true);
  useEffect(() => {
    if (!planet?.hostname) {
      setSystem(planet ? [planet] : []);
      return;
    }
    const controller = new AbortController();
    const fallback = [planet];
    setSystem(fallback);
    fetch(`/api/system?host=${encodeURIComponent(planet.hostname)}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("System lookup failed");
        return response.json();
      })
      .then((data: { planets?: SystemPlanet[] }) => {
        if (!Array.isArray(data.planets) || data.planets.length === 0) return;
        setSystem(data.planets);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name !== "AbortError") setSystem(fallback);
      });
    return () => controller.abort();
  }, [planet?.pl_name, planet?.hostname]);

  return (
    <div className="universe-scene-shell">
      <Canvas camera={{ position: [0, 3.1, 9.2], fov: 42 }} dpr={[1, 1.3]} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}>
        <SystemScene planet={planet} language={language} system={system} autoRotate={autoRotate} showOrbits={showOrbits} />
      </Canvas>
      <div className="scene-controls" role="group" aria-label={language === "pt" ? "Controlos da cena 3D" : "3D scene controls"}>
        <button type="button" onClick={() => setAutoRotate((current) => !current)} aria-pressed={autoRotate} title={language === "pt" ? "Alternar rotação automática" : "Toggle auto-rotation"}>
          {autoRotate ? <Pause size={14} /> : <Play size={14} />}
          <span>{autoRotate ? (language === "pt" ? "Pausar" : "Pause") : (language === "pt" ? "Auto-rotação" : "Auto rotate")}</span>
        </button>
        <button type="button" onClick={() => setShowOrbits((current) => !current)} aria-pressed={showOrbits} title={language === "pt" ? "Mostrar ou ocultar órbitas" : "Show or hide orbits"}>
          {showOrbits ? <Eye size={14} /> : <EyeOff size={14} />}
          <span>{showOrbits ? (language === "pt" ? "Órbitas" : "Orbits") : (language === "pt" ? "Sem órbitas" : "No orbits")}</span>
        </button>
        <span className="scene-control-hint"><Orbit size={12} /> {language === "pt" ? "Arrasta para explorar" : "Drag to explore"}</span>
      </div>
    </div>
  );
}
