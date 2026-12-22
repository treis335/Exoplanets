"use client";

import { useEffect, useMemo, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, OrbitControls, Stars } from "@react-three/drei";
import * as THREE from "three";
import { Maximize2, Scan } from "lucide-react";
import type { Exoplanet } from "@/lib/catalog/types";

type Props = { planet: Exoplanet; distanceLy: number; language: "en" | "pt" };
type ViewMode = "overview" | "destination";

function Route({ destination }: { destination: boolean }) {
  const pulse = useMemo(() => new THREE.Mesh(new THREE.SphereGeometry(.055, 16, 16), new THREE.MeshBasicMaterial({ color: "#b9f4ff" })), []);
  const curve = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.7, 0, 0),
    new THREE.Vector3(-2.2, .5, -.15),
    new THREE.Vector3(-.6, .25, .2),
    new THREE.Vector3(1.1, -.2, -.1),
    new THREE.Vector3(3.65, 0, 0),
  ]), []);
  const tube = useMemo(() => new THREE.TubeGeometry(curve, 100, .012, 8, false), [curve]);
  const pulseRef = useMemo(() => ({ current: null as THREE.Mesh | null }), []);
  useFrame(({ clock }) => {
    const t = (clock.getElapsedTime() * .075) % 1;
    const point = curve.getPoint(t);
    if (pulseRef.current) pulseRef.current.position.copy(point);
  });
  useEffect(() => () => { tube.dispose(); pulse.geometry.dispose(); (pulse.material as THREE.Material).dispose(); }, [tube, pulse]);
  return (
    <>
      <primitive object={tube} attach={undefined} />
      <mesh ref={pulseRef} geometry={pulse.geometry} material={pulse.material} />
    </>
  );
}

function DestinationScene({ planet, language, mode }: Props & { mode: ViewMode }) {
  const { camera } = useThree();
  const destination = planet.hostname ?? planet.pl_name;
  useEffect(() => {
    const target = mode === "destination" ? new THREE.Vector3(1.6, .8, 4.8) : new THREE.Vector3(0, 2.4, 9.5);
    camera.position.copy(target);
    camera.lookAt(0, 0, 0);
  }, [camera, mode]);
  const glow = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffc98f" }), []);
  useEffect(() => () => glow.dispose(), [glow]);
  return (
    <>
      <color attach="background" args={["#050914"]} />
      <fog attach="fog" args={["#050914", 9, 22]} />
      <ambientLight intensity={.4} />
      <pointLight position={[-3.7, 0, 0]} intensity={35} color="#9dcfff" distance={7} />
      <pointLight position={[3.65, 0, 0]} intensity={50} color="#ffd19b" distance={8} />
      <Stars radius={65} depth={45} count={1800} factor={2.5} saturation={.2} fade speed={.12} />
      <mesh position={[-3.7, 0, 0]}>
        <sphereGeometry args={[.34, 48, 48]} />
        <meshStandardMaterial color="#a9d8f6" emissive="#376eaa" emissiveIntensity={1.4} roughness={.7} />
      </mesh>
      <mesh position={[-3.7, 0, 0]} scale={1.5}>
        <sphereGeometry args={[.34, 32, 32]} />
        <meshBasicMaterial color="#69b7ef" transparent opacity={.08} side={THREE.BackSide} />
      </mesh>
      <mesh position={[3.65, 0, 0]}>
        <sphereGeometry args={[.43, 48, 48]} />
        <meshStandardMaterial color="#ffd29d" emissive="#c57a42" emissiveIntensity={1.7} roughness={.35} />
      </mesh>
      <mesh position={[3.65, 0, 0]} scale={1.55}>
        <sphereGeometry args={[.43, 32, 32]} />
        <meshBasicMaterial color="#ffca8c" transparent opacity={.08} side={THREE.BackSide} />
      </mesh>
      <Route destination={mode === "destination"} />
      <Html position={[-3.7, -.62, 0]} center distanceFactor={10} style={{ pointerEvents: "none", whiteSpace: "nowrap" }}>
        <span className="voyage-label">{language === "pt" ? "Terra" : "Earth"}</span>
      </Html>
      <Html position={[3.65, -.68, 0]} center distanceFactor={10} style={{ pointerEvents: "none", whiteSpace: "nowrap" }}>
        <span className="voyage-label voyage-label-destination">{destination}</span>
      </Html>
      <OrbitControls enablePan={false} minDistance={4.5} maxDistance={15} enableDamping dampingFactor={.06} />
    </>
  );
}

export default function InterstellarVoyage({ planet, distanceLy, language }: Props) {
  const [mode, setMode] = useState<ViewMode>("overview");
  const isPt = language === "pt";
  return (
    <section className="interstellar-voyage" aria-label={isPt ? "Exploração 3D interestelar" : "3D interstellar exploration"}>
      <div className="voyage-heading">
        <div><span>{isPt ? "Navegação 3D" : "3D navigation"}</span><strong>{isPt ? "Uma viagem entre estrelas" : "A journey between stars"}</strong></div>
        <div className="voyage-actions">
          <button type="button" className={mode === "overview" ? "is-active" : ""} onClick={() => setMode("overview")} aria-pressed={mode === "overview"}><Maximize2 size={13}/>{isPt ? "Visão geral" : "Overview"}</button>
          <button type="button" className={mode === "destination" ? "is-active" : ""} onClick={() => setMode("destination")} aria-pressed={mode === "destination"}><Scan size={13}/>{isPt ? "Aproximar" : "Approach"}</button>
        </div>
      </div>
      <div className="voyage-canvas">
        <Canvas camera={{ position: [0, 2.4, 9.5], fov: 48 }} dpr={[1, 1.6]}>
          <DestinationScene planet={planet} distanceLy={distanceLy} language={language} mode={mode} />
        </Canvas>
        <div className="voyage-distance-chip"><span>{isPt ? "Distância medida" : "Measured distance"}</span><strong>{distanceLy.toLocaleString(isPt ? "pt-PT" : "en-US", { maximumFractionDigits: 2 })} {isPt ? "anos-luz" : "light-years"}</strong></div>
      </div>
      <p className="voyage-note">{isPt ? "Representação conceptual: a posição, direção e geometria da rota não correspondem às coordenadas reais das estrelas. A distância apresentada é a medição do arquivo NASA." : "Conceptual illustration: the star positions, direction and route geometry do not represent real stellar coordinates. The displayed distance is the NASA archive measurement."}</p>
    </section>
  );
}
