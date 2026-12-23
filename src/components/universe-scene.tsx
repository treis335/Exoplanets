"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls, Stars } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Eye, EyeOff, Orbit, Pause, Play, Sparkles } from "lucide-react";
import type { Exoplanet } from "@/lib/catalog/types";

type Props = { planet: Exoplanet | null; language: "en" | "pt"; onSelect?: (planet: Exoplanet) => void };
type SystemPlanet = Pick<Exoplanet,"pl_name"|"hostname"|"pl_rade"|"pl_orbper"|"pl_orbsmax"|"pl_bmasse"|"pl_eqt">;
const text = {
 en:{system:"Planetary system",reference:"Solar System reference",referenceNote:"Live catalog unavailable · showing the real Solar System as a visual reference",worlds:"worlds",auto:"Auto orbit",pause:"Pause",orbits:"Orbit paths",hidden:"Paths hidden",drag:"Drag · Zoom · Select",scale:"Orbital spacing is logarithmic; missing distances and orbital animation are illustrative. Temperature tint is a visual cue, not observed surface colour.",noRadius:"Radius unavailable"},
 pt:{system:"Sistema planetário",reference:"Referência: Sistema Solar",referenceNote:"Catálogo indisponível · a mostrar o Sistema Solar como referência visual",worlds:"mundos",auto:"Órbita automática",pause:"Pausar",orbits:"Órbitas",hidden:"Órbitas ocultas",drag:"Arrasta · Amplia · Seleciona",scale:"O espaçamento orbital usa escala logarítmica; distâncias em falta e animação são ilustrativas. A cor sugere temperatura, não é uma cor observada da superfície.",noRadius:"Raio indisponível"}
};
const REFERENCE_SYSTEM: SystemPlanet[] = [
 {pl_name:"Mercury",hostname:"Sun",pl_rade:0.383,pl_orbper:87.969,pl_orbsmax:0.387},
 {pl_name:"Venus",hostname:"Sun",pl_rade:0.950,pl_orbper:224.701,pl_orbsmax:0.723},
 {pl_name:"Earth",hostname:"Sun",pl_rade:1,pl_orbper:365.256,pl_orbsmax:1},
 {pl_name:"Mars",hostname:"Sun",pl_rade:0.532,pl_orbper:686.98,pl_orbsmax:1.524},
 {pl_name:"Jupiter",hostname:"Sun",pl_rade:10.97,pl_orbper:4332.59,pl_orbsmax:5.204},
 {pl_name:"Saturn",hostname:"Sun",pl_rade:9.14,pl_orbper:10759.2,pl_orbsmax:9.583},
 {pl_name:"Uranus",hostname:"Sun",pl_rade:3.98,pl_orbper:30688.5,pl_orbsmax:19.191},
 {pl_name:"Neptune",hostname:"Sun",pl_rade:3.86,pl_orbper:60182,pl_orbsmax:30.07},
];
function makeTexture(){
 const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=512;const ctx=canvas.getContext("2d");if(!ctx)return null;
 const g=ctx.createLinearGradient(0,0,1024,512);g.addColorStop(0,"#202d45");g.addColorStop(.3,"#80616a");g.addColorStop(.58,"#b58a70");g.addColorStop(.82,"#526b79");g.addColorStop(1,"#22283d");ctx.fillStyle=g;ctx.fillRect(0,0,1024,512);
 let seed=43127;const rand=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};
 for(let i=0;i<2400;i++){ctx.fillStyle=rand()>.5?"rgba(12,16,29,.16)":"rgba(255,207,165,.11)";ctx.fillRect(rand()*1024,rand()*512,1+rand()*5,1+rand()*3)}
 for(let i=0;i<120;i++){ctx.beginPath();ctx.ellipse(rand()*1024,rand()*512,8+rand()*90,3+rand()*25,rand()*Math.PI,0,Math.PI*2);ctx.fillStyle="rgba(20,25,42,.07)";ctx.fill()}
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;return texture;
}
function colour(temp:number|undefined,known:boolean){if(!known)return "#66758b";if(typeof temp!=="number")return "#9a91a8";if(temp<180)return "#78a9cf";if(temp<350)return "#65b9b1";if(temp<650)return "#d7a16d";if(temp<1100)return "#d8795f";return "#c75d77"}
function distance(au:number|undefined,index:number){return typeof au==="number"&&au>0?THREE.MathUtils.clamp(1.85+Math.log10(au+1)*1.8,2.15,6.4):2.15+index*.76}
function Planet({item,index,texture,selected,orbits,onSelect}:{item:SystemPlanet;index:number;texture:THREE.Texture|null;selected:boolean;orbits:boolean;onSelect:()=>void}){
 const group=useRef<THREE.Group>(null);const mesh=useRef<THREE.Mesh>(null);const known=typeof item.pl_rade==="number"&&item.pl_rade>0;
 const r=known?THREE.MathUtils.clamp(.13+Math.log10(item.pl_rade!+1)*.14,.15,.48):.17;
 const speed=item.pl_orbper&&item.pl_orbper>0?THREE.MathUtils.clamp(1.15/Math.sqrt(item.pl_orbper),.025,.42):.075+index*.012;const d=distance(item.pl_orbsmax,index);const tint=colour(item.pl_eqt,known);
 useFrame((_,dt)=>{if(group.current)group.current.rotation.y+=dt*speed;if(mesh.current)mesh.current.rotation.y+=dt*.12});
 return <>{orbits&&<mesh rotation={[Math.PI/2.35,0,0]}><torusGeometry args={[d,selected ? .014 : .007,8,180]}/><meshBasicMaterial color={selected?"#c4efff":"#83cfe8"} transparent opacity={item.pl_orbsmax?(selected ? .72 : .28):.1}/></mesh>}
 <group ref={group}><group position={[d,0,0]}><mesh ref={mesh} onClick={e=>{e.stopPropagation();onSelect()}} onPointerOver={e=>{e.stopPropagation();document.body.style.cursor="pointer"}} onPointerOut={()=>{document.body.style.cursor="auto"}}><sphereGeometry args={[r,48,48]}/><meshStandardMaterial map={texture??undefined} color={tint} roughness={.82} transparent={!known} opacity={known?1:.7}/></mesh>
 {selected&&<mesh scale={r*1.32}><sphereGeometry args={[1,40,40]}/><meshBasicMaterial color="#91dfff" transparent opacity={.13} side={THREE.BackSide}/></mesh>}
 <Html position={[0,r+.22,0]} center distanceFactor={10} style={{pointerEvents:"none",whiteSpace:"nowrap"}}><span className={selected?"space-label space-label-selected":"space-label"}>{item.pl_name}</span></Html></group></group></>
}
function Scene({planet,language,system,auto,orbits,onSelect}:{planet:Exoplanet|null;language:"en"|"pt";system:SystemPlanet[];auto:boolean;orbits:boolean;onSelect?:(planet:Exoplanet)=>void}){
 const star=useRef<THREE.Mesh>(null);const texture=useMemo(()=>makeTexture(),[]);useEffect(()=>()=>texture?.dispose(),[texture]);
 const starRadius=planet?.st_rad&&planet.st_rad>0?THREE.MathUtils.clamp(.38+Math.log10(planet.st_rad+1)*.22,.4,.78):.58;
 const starColour=useMemo(()=>{const t=planet?.st_teff??5600;return t<3900?"#ff9b62":t<5200?"#ffd09a":t<6500?"#fff0ce":t<9000?"#d7e5ff":"#a9c8ff"},[planet?.st_teff]);
 useFrame((_,dt)=>{if(star.current)star.current.rotation.y+=dt*.025});
 return <><ambientLight intensity={.18}/><Stars radius={100} depth={65} count={3200} factor={3.5} saturation={.3} fade speed={.16}/><pointLight position={[0,0,0]} intensity={125} distance={24} decay={2} color={starColour}/>
 <group position={[.35,-.15,0]}><mesh ref={star}><sphereGeometry args={[starRadius,72,72]}/><meshStandardMaterial color={starColour} emissive={starColour} emissiveIntensity={2.5} roughness={.28}/></mesh><mesh scale={starRadius*1.34}><sphereGeometry args={[1,48,48]}/><meshBasicMaterial color={starColour} transparent opacity={.11} side={THREE.BackSide}/></mesh><Html position={[0,starRadius+.34,0]} center distanceFactor={10} style={{pointerEvents:"none",whiteSpace:"nowrap"}}><span className="space-label">{planet?.hostname??(language==="pt"?"Sol":"Sun")}</span></Html>
 {system.map((item,i)=><Planet key={item.pl_name} item={item} index={i} texture={texture} selected={item.pl_name===planet?.pl_name} orbits={orbits} onSelect={()=>onSelect?.(item as Exoplanet)}/>)}</group>
 <OrbitControls enablePan={false} enableDamping dampingFactor={.075} rotateSpeed={.62} zoomSpeed={.78} autoRotate={auto} autoRotateSpeed={.48} minDistance={4} maxDistance={18} minPolarAngle={Math.PI/3.2} maxPolarAngle={Math.PI/1.65}/></>
}
export default function UniverseScene({planet,language,onSelect}:Props){
 const [system,setSystem]=useState<SystemPlanet[]>(REFERENCE_SYSTEM);const [auto,setAuto]=useState(true);const [orbits,setOrbits]=useState(true);const t=text[language];const latestPlanet=useRef(planet);
 useEffect(()=>{latestPlanet.current=planet},[planet]);
 useEffect(()=>{const current=latestPlanet.current;if(!current?.hostname){setSystem(REFERENCE_SYSTEM);return}const controller=new AbortController();const fallback=[current];setSystem(fallback);
 fetch(`/api/system?host=${encodeURIComponent(current.hostname)}`,{signal:controller.signal}).then(async r=>{if(!r.ok)throw new Error("System lookup failed");return r.json()}).then((data:{planets?:SystemPlanet[]})=>{if(Array.isArray(data.planets)&&data.planets.length)setSystem(data.planets)}).catch((e:unknown)=>{if(e instanceof Error&&e.name!=="AbortError")setSystem(fallback)});
 return()=>controller.abort()},[planet?.hostname]);
 return <div className="universe-scene-shell"><Canvas camera={{position:[0,3.2,10.5],fov:39}} dpr={[1,1.5]} gl={{antialias:true,alpha:true,powerPreference:"high-performance"}}><Scene planet={planet} language={language} system={system} auto={auto} orbits={orbits} onSelect={planet ? onSelect : undefined}/></Canvas>
 {!planet&&<div className="scene-fallback-note"><Sparkles size={13}/><span>{t.referenceNote}</span></div>}
 <div className="scene-system-dock"><div className="scene-dock-heading"><span><Sparkles size={12}/>{planet ? t.system : t.reference}</span><small>{system.length} {t.worlds}</small></div><div className="scene-dock-planets">{system.map(item=><button type="button" key={item.pl_name} className={item.pl_name===planet?.pl_name?"is-active":""} onClick={()=>{if(planet)onSelect?.(item as Exoplanet)}} disabled={!planet} title={typeof item.pl_rade==="number"&&item.pl_rade>0?`${item.pl_name} · ${item.pl_rade} R⊕`:`${item.pl_name} · ${t.noRadius}`} aria-pressed={item.pl_name===planet?.pl_name}><i style={{background:colour(item.pl_eqt,typeof item.pl_rade==="number"&&item.pl_rade>0)}}/><span>{item.pl_name}</span></button>)}</div><p>{t.scale}</p></div>
 <div className="scene-controls" role="group" aria-label={language==="pt"?"Controlos da cena 3D":"3D scene controls"}><button type="button" onClick={()=>setAuto(v=>!v)} aria-pressed={auto}>{auto?<Pause size={14}/>:<Play size={14}/>}<span>{auto?t.pause:t.auto}</span></button><button type="button" onClick={()=>setOrbits(v=>!v)} aria-pressed={orbits}>{orbits?<Eye size={14}/>:<EyeOff size={14}/>}<span>{orbits?t.orbits:t.hidden}</span></button><span className="scene-control-hint"><Orbit size={12}/>{t.drag}</span></div></div>
}
