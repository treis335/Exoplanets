"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, OrbitControls, PerformanceMonitor, PointerLockControls, Stars, useGLTF } from "@react-three/drei";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MutableRefObject, PointerEvent as ReactPointerEvent } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { Eye, EyeOff, Maximize2, Orbit, Pause, Play, RotateCcw, Sparkles, X } from "lucide-react";
import type { Exoplanet } from "@/lib/catalog/types";
import { useExpeditionStore } from "@/lib/game/expedition-store";

type Props = { planet: Exoplanet | null; planets: Exoplanet[]; visitedHosts: string[]; language: "en" | "pt"; onSelect?: (planet: Exoplanet) => void };
type SystemPlanet = Pick<Exoplanet,"pl_name"|"hostname"|"pl_rade"|"pl_orbper"|"pl_orbsmax"|"pl_bmasse"|"pl_eqt">;
const text = {
 en:{galaxy:"Star map",systemMode:"System",galaxyMode:"Galaxy",mapped:"mapped systems",projection:"3D galactic projection · distances compressed for visibility",system:"Planetary system",reference:"Deep-space view",referenceNote:"Catalogue unavailable · showing an uncharted deep-space view instead of sample planets",worlds:"worlds",auto:"Auto orbit",pause:"Pause",orbits:"Orbit paths",hidden:"Paths hidden",drag:"Drag · Zoom · Select",scale:"Orbital spacing is logarithmic; missing distances and orbital animation are illustrative. Temperature tint is a visual cue, not observed surface colour.",noRadius:"Radius unavailable",reset:"Reset view",mapControls:"Drag to explore · scroll to zoom · click a star to select",destination:"Destination selected",travel:"Travel to system",cockpit:"Pilot ship",exitCockpit:"Exit flight",flightHint:"WASD gentle flight · Q/E rise and descend · Shift careful acceleration · move mouse to look",lockHint:"Click the view to capture mouse · Esc to release"},
 pt:{galaxy:"Mapa estelar",systemMode:"Sistema",galaxyMode:"Galáxia",mapped:"sistemas mapeados",projection:"Projeção galáctica 3D · distâncias comprimidas para visualização",system:"Sistema planetário",reference:"Vista do espaço profundo",referenceNote:"Catálogo indisponível · a mostrar uma região espacial por mapear, sem planetas de exemplo",worlds:"mundos",auto:"Órbita automática",pause:"Pausar",orbits:"Órbitas",hidden:"Órbitas ocultas",drag:"Arrasta · Amplia · Seleciona",scale:"O espaçamento orbital usa escala logarítmica; distâncias em falta e animação são ilustrativas. A cor sugere temperatura, não é uma cor observada da superfície.",noRadius:"Raio indisponível",reset:"Recentrar vista",mapControls:"Arrasta · amplia · clica numa estrela para selecionar",destination:"Destino selecionado",travel:"Viajar para o sistema",cockpit:"Pilotar nave",exitCockpit:"Sair da nave",flightHint:"WASD voo suave · Q/E subir e descer · Shift acelerar com cuidado · rato para olhar",lockHint:"Clica na vista para capturar o rato · Esc para libertar"}
};
function makePlanetTexture(item:Pick<SystemPlanet,"pl_name"|"pl_eqt"|"pl_rade">){
 const canvas=document.createElement("canvas");
 canvas.width=768;canvas.height=384;
 const ctx=canvas.getContext("2d");
 if(!ctx)return null;
 const giant=typeof item.pl_rade==="number"&&item.pl_rade>=6;
 const temp=item.pl_eqt??280;
 const palette=temp<180?["#182f49","#47718c","#a7c3d0","#dce8e8"]:temp<350?["#1b3938","#527d72","#a4ad87","#d8c8a4"]:temp<650?["#392d31","#795044","#c18b62","#e4bd8c"]:["#321d2b","#783d42","#c66d58","#e5a078"];
 const [deep,mid,high,light]=palette;
 const gradient=ctx.createLinearGradient(0,0,0,384);
 gradient.addColorStop(0,light);gradient.addColorStop(.28,high);gradient.addColorStop(.62,mid);gradient.addColorStop(1,deep);
 ctx.fillStyle=gradient;ctx.fillRect(0,0,768,384);
 let seed=Array.from(item.pl_name).reduce((v,ch)=>(v*31+ch.charCodeAt(0))%2147483647,7919);
 const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};
 if(giant){
  for(let y=0;y<384;y+=1){
   const wave=Math.sin(y*.055+random()*1.8)*5+Math.sin(y*.13)*2;
   const alpha=.08+random()*.2;
   ctx.fillStyle=y%3===0?`rgba(245,224,190,${alpha})`:`rgba(23,30,48,${alpha})`;
   ctx.fillRect(0,y,768,Math.max(1,2+wave));
  }
  for(let i=0;i<16;i++){
   const y=random()*384;
   ctx.beginPath();ctx.ellipse(random()*768,y,24+random()*90,3+random()*12,0,0,Math.PI*2);
   ctx.fillStyle="rgba(255,224,185,.12)";ctx.fill();
  }
 }else{
  const width=384,height=192,image=ctx.createImageData(width,height);
  const grids=[new Float32Array(17*9),new Float32Array(33*17),new Float32Array(65*33),new Float32Array(129*65)];
  const sizes=[17,33,65,129];
  for(let g=0;g<grids.length;g++)for(let i=0;i<grids[g].length;i++)grids[g][i]=random();
  const smooth=(v:number)=>v*v*(3-2*v);
  const field=(x:number,y:number,g:number)=>{
   const size=sizes[g],gx=x*(size-1),gy=y*(Math.ceil(size/2)-1),ix=Math.floor(gx),iy=Math.floor(gy),fx=smooth(gx-ix),fy=smooth(gy-iy),h=Math.ceil(size/2);
   const at=(a:number,b:number)=>grids[g][(Math.min(h-1,b)*size+((a%size)+size)%size)];
   return THREE.MathUtils.lerp(THREE.MathUtils.lerp(at(ix,iy),at(ix+1,iy),fx),THREE.MathUtils.lerp(at(ix,iy+1),at(ix+1,iy+1),fx),fy);
  };
  const parse=(hex:string)=>({r:parseInt(hex.slice(1,3),16),g:parseInt(hex.slice(3,5),16),b:parseInt(hex.slice(5,7),16)});
  const stops=[parse(deep),parse(mid),parse(high),parse(light)];
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const u=x/width,v=y/height;
   const n=field(u,v,0)*.46+field(u,v,1)*.27+field(u,v,2)*.17+field(u,v,3)*.1;
   const ridge=1-Math.abs(n-.5)*2;
   const h=THREE.MathUtils.clamp((n-.28)*2.65+ridge*.08,0,1);
   const band=h<.34?0:h<.68?1:2;
   const blend=THREE.MathUtils.smoothstep(h,band===0?.04:band===1?.34:.68,band===0?.34:band===1?.68:1);
   const a=stops[band],b=stops[band+1],shade=.76+n*.34;
   const index=(y*width+x)*4;
   image.data[index]=Math.round(THREE.MathUtils.lerp(a.r,b.r,blend)*shade);
   image.data[index+1]=Math.round(THREE.MathUtils.lerp(a.g,b.g,blend)*shade);
   image.data[index+2]=Math.round(THREE.MathUtils.lerp(a.b,b.b,blend)*shade);
   image.data[index+3]=255;
  }
  const terrain=document.createElement("canvas");terrain.width=width;terrain.height=height;
  const terrainContext=terrain.getContext("2d");
  if(terrainContext){terrainContext.putImageData(image,0,0);ctx.imageSmoothingEnabled=true;ctx.drawImage(terrain,0,0,768,384)}
  for(let i=0;i<115;i++){
   const x=random()*768,y=random()*384,rx=2+random()*18,ry=rx*(.5+random()*.4);
   const crater=ctx.createRadialGradient(x-rx*.18,y-ry*.18,rx*.08,x,y,rx);
   crater.addColorStop(0,"rgba(12,20,30,.18)");crater.addColorStop(.72,"rgba(12,20,30,.04)");crater.addColorStop(.88,"rgba(255,239,210,.16)");crater.addColorStop(1,"rgba(10,18,28,0)");
   ctx.fillStyle=crater;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
  }
 }
 const texture=new THREE.CanvasTexture(canvas);
 texture.colorSpace=THREE.SRGBColorSpace;
 texture.anisotropy=8;
 return texture;
}
function colour(temp:number|undefined,known:boolean){if(!known)return "#66758b";if(typeof temp!=="number")return "#9a91a8";if(temp<180)return "#78a9cf";if(temp<350)return "#65b9b1";if(temp<650)return "#d7a16d";if(temp<1100)return "#d8795f";return "#c75d77"}
function distance(au:number|undefined,index:number){return typeof au==="number"&&au>0?THREE.MathUtils.clamp(1.85+Math.log10(au+1)*1.8,2.15,6.4):2.15+index*.76}

function FresnelGlow({radius,color,intensity=1}:{radius:number;color:string;intensity?:number}){
 const material=useRef<THREE.ShaderMaterial>(null);
 useFrame(({clock})=>{if(material.current)material.current.uniforms.uTime.value=clock.elapsedTime});
 const vertexShader=`
 varying vec3 vNormal;
 varying vec3 vViewPosition;
 void main(){vec4 mvPosition=modelViewMatrix*vec4(position,1.0);vNormal=normalize(normalMatrix*normal);vViewPosition=-mvPosition.xyz;gl_Position=projectionMatrix*mvPosition;}
 `;
 const fragmentShader=`
 uniform vec3 uColor;
 uniform float uTime;
 uniform float uIntensity;
 varying vec3 vNormal;
 varying vec3 vViewPosition;
 void main(){
  float fresnel=pow(1.0-max(dot(normalize(vNormal),normalize(vViewPosition)),0.0),2.15);
  float pulse=.94+.06*sin(uTime*1.35);
  float alpha=smoothstep(.12,.95,fresnel)*pulse*.42*uIntensity;
  gl_FragColor=vec4(uColor,alpha);
 }
 `;
 return <mesh scale={radius*1.16} renderOrder={2}>
  <sphereGeometry args={[1,48,36]}/>
  <shaderMaterial ref={material} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={{uColor:{value:new THREE.Color(color)},uTime:{value:0},uIntensity:{value:intensity}}} transparent side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false}/>
 </mesh>;
}

function PlanetCloudLayer({radius,temperature}:{radius:number;temperature:number|undefined}){
 const material=useRef<THREE.ShaderMaterial>(null);
 useFrame(({clock})=>{if(material.current)material.current.uniforms.uTime.value=clock.elapsedTime});
 const cool=typeof temperature==="number"&&temperature<220,hot=typeof temperature==="number"&&temperature>450;
 const vertexShader=`varying vec2 vUv;varying vec3 vNormal;varying vec3 vViewPosition;void main(){vUv=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.0);vNormal=normalize(normalMatrix*normal);vViewPosition=-mvPosition.xyz;gl_Position=projectionMatrix*mvPosition;}`;
 const fragmentShader=`
 uniform float uTime;uniform vec3 uCloudColor;varying vec2 vUv;varying vec3 vNormal;varying vec3 vViewPosition;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
 void main(){vec2 p=vUv*vec2(34.0,17.0);float n=noise(p+vec2(uTime*.018,0.0))*.55+noise(p*2.1-vec2(uTime*.032,0.0))*.3+noise(p*.48+vec2(0.0,uTime*.009))*.15;float bands=.5+.5*sin(vUv.y*105.0+sin(vUv.x*17.0+uTime*.08)*2.1);float clouds=smoothstep(.48,.78,n+bands*.11);float fresnel=pow(1.0-max(dot(normalize(vNormal),normalize(vViewPosition)),0.0),1.25);float alpha=clouds*(.16+fresnel*.12);gl_FragColor=vec4(uCloudColor,alpha);}
 `;
 const cloudColor=cool?"#c5e7f4":hot?"#f2b89e":"#dce8e7";
 return <mesh scale={radius*1.018} renderOrder={1}><sphereGeometry args={[1,96,64]}/><shaderMaterial ref={material} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={{uTime:{value:0},uCloudColor:{value:new THREE.Color(cloudColor)}}} transparent depthWrite={false} side={THREE.FrontSide}/></mesh>;
}
function PlanetRing({radius}:{radius:number}){
 const material=useRef<THREE.ShaderMaterial>(null);
 useFrame(({clock})=>{if(material.current)material.current.uniforms.uTime.value=clock.elapsedTime});
 const vertexShader=`varying vec2 vUv;varying float vRadius;void main(){vUv=uv;vRadius=length(position.xy);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
 const fragmentShader=`uniform float uTime;varying vec2 vUv;varying float vRadius;float hash(float n){return fract(sin(n)*43758.5453);}void main(){float band=sin(vRadius*175.0+sin(vRadius*29.0)*2.0+uTime*.012)*.5+.5;float gaps=smoothstep(.17,.48,band);float grain=hash(floor(vRadius*950.0));float alpha=(.2+gaps*.48)*(.72+grain*.28);vec3 ice=mix(vec3(.24,.34,.43),vec3(.78,.72,.61),smoothstep(.15,.88,band));gl_FragColor=vec4(ice,alpha);}`;
 return <mesh rotation={[1.18,.18,.12]} scale={radius*1.48}><ringGeometry args={[1,1.34,192]}/><shaderMaterial ref={material} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={{uTime:{value:0}}} transparent side={THREE.DoubleSide} depthWrite={false}/></mesh>;
}

function Planet({item,index,selected,orbits,onSelect}:{item:SystemPlanet;index:number;selected:boolean;orbits:boolean;onSelect:(position:THREE.Vector3)=>void}){
 const group=useRef<THREE.Group>(null);
 const mesh=useRef<THREE.Mesh>(null);
 const known=typeof item.pl_rade==="number"&&item.pl_rade>0;
 const giant=known&&item.pl_rade!>=6;
 const r=known?THREE.MathUtils.clamp(.16+Math.log10(item.pl_rade!+1)*.19,.18,.76):.2;
 const speed=item.pl_orbper&&item.pl_orbper>0?THREE.MathUtils.clamp(1.15/Math.sqrt(item.pl_orbper),.025,.42):.075+index*.012;
 const d=distance(item.pl_orbsmax,index);
 const tint=colour(item.pl_eqt,known);
 const {pl_name,pl_eqt,pl_rade}=item;
 const texture=useMemo(()=>makePlanetTexture({pl_name,pl_eqt,pl_rade}),[pl_name,pl_eqt,pl_rade]);
 useEffect(()=>()=>texture?.dispose(),[texture]);
 useFrame((_,dt)=>{
  if(group.current)group.current.rotation.y+=dt*speed;
  if(mesh.current)mesh.current.rotation.y+=dt*.12;
 });
 const select=(event:{stopPropagation:()=>void})=>{
  event.stopPropagation();
  onSelect(mesh.current?.getWorldPosition(new THREE.Vector3())??new THREE.Vector3());
 };
 return <>
  {orbits&&<mesh rotation={[Math.PI/2.35,0,0]}>
   <torusGeometry args={[d,selected ? .016 : .007,8,180]}/>
   <meshBasicMaterial color={selected?"#c4efff":"#83cfe8"} transparent opacity={item.pl_orbsmax?(selected ? .72 : .28):.1}/>
  </mesh>}
  <group ref={group}>
   <group position={[d,0,0]}>
    <mesh ref={mesh} onClick={select} onPointerOver={e=>{e.stopPropagation();document.body.style.cursor="pointer"}} onPointerOut={()=>{document.body.style.cursor="auto"}}>
     <sphereGeometry args={[r,64,48]}/>
     <meshStandardMaterial map={texture??undefined} color={tint} roughness={giant ? .58 : .88} metalness={0.02}/>
    </mesh>
    {known&&<mesh scale={r*1.075}>
     <sphereGeometry args={[1,48,36]}/>
     <meshBasicMaterial color={tint} transparent opacity={.075} side={THREE.BackSide} depthWrite={false}/>
    </mesh>}
     {known&&<FresnelGlow radius={r} color={tint} intensity={1.15}/>}
    {known&&<PlanetCloudLayer radius={r} temperature={item.pl_eqt}/>}
    {giant&&<PlanetRing radius={r}/>}
    <mesh onClick={select}>
     <sphereGeometry args={[Math.max(r*2.8,.68),20,20]}/>
     <meshBasicMaterial transparent opacity={0} depthWrite={false}/>
    </mesh>
    {selected&&<mesh scale={r*1.32}>
     <sphereGeometry args={[1,40,40]}/>
     <meshBasicMaterial color="#91dfff" transparent opacity={.13} side={THREE.BackSide}/>
    </mesh>}
    <Html position={[0,r+(giant ? .34 : .22),0]} center distanceFactor={10} style={{pointerEvents:"none",whiteSpace:"nowrap"}}>
     <span className={selected?"space-label space-label-selected":"space-label"}>{item.pl_name}</span>
    </Html>
   </group>
  </group>
 </>;
}


function WarpField() {
 const geometry = useMemo(() => {
  const positions = new Float32Array(360 * 6);
  let seed = 193733;
  const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i=0;i<360;i+=1) {
   const x=(random()-.5)*68, y=(random()-.5)*42, z=-100+random()*130;
   const length=1.5+random()*7;
   positions.set([x,y,z,x,y,z+length],i*6);
  }
  const value=new THREE.BufferGeometry();
  value.setAttribute("position",new THREE.BufferAttribute(positions,3));
  return value;
 },[]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 useFrame((_,delta)=>{
  const attribute=geometry.getAttribute("position") as THREE.BufferAttribute;
  const positions=attribute.array as Float32Array;
  for(let i=0;i<positions.length;i+=6){
   positions[i+2]+=delta*25;
   positions[i+5]+=delta*25;
   if(positions[i+2]>35){const z=-100;positions[i+2]=z;positions[i+5]=z+(1.5+((i*13)%70)/10);}
  }
  attribute.needsUpdate=true;
 });
 return <lineSegments geometry={geometry}><lineBasicMaterial color="#a6eaff" transparent opacity={.56} depthWrite={false}/></lineSegments>;
}

type StickInput = { x: number; y: number };
function TouchStick({label,onChange,side="left"}:{label:string;onChange:(value:StickInput)=>void;side?:"left"|"right"}){
 const ref=useRef<HTMLDivElement>(null),pointer=useRef<number|null>(null),onChangeRef=useRef(onChange);
 useEffect(()=>{onChangeRef.current=onChange},[onChange]);
 const reset=useCallback(()=>{pointer.current=null;const thumb=ref.current?.querySelector<HTMLElement>(".touch-stick-thumb");if(thumb)thumb.style.transform="translate(-50%,-50%)";onChangeRef.current({x:0,y:0})},[]);
 useEffect(()=>{const release=()=>reset();const visibility=()=>{if(document.visibilityState!=="visible")release()};window.addEventListener("blur",release);document.addEventListener("visibilitychange",visibility);return()=>{window.removeEventListener("blur",release);document.removeEventListener("visibilitychange",visibility);release()}},[reset]);
 const update=(event:ReactPointerEvent<HTMLDivElement>)=>{const el=ref.current;if(!el)return;const rect=el.getBoundingClientRect(),radius=rect.width*.36,cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;let x=(event.clientX-cx)/radius,y=(event.clientY-cy)/radius;const length=Math.hypot(x,y);if(length<.12){x=0;y=0}else if(length>1){x/=length;y/=length}const thumb=el.querySelector<HTMLElement>(".touch-stick-thumb");if(thumb)thumb.style.transform=`translate(calc(-50% + ${x*radius}px),calc(-50% + ${y*radius}px))`;onChange({x,y})};
 return <div ref={ref} className={`touch-stick touch-stick-${side}`} role="group" aria-label={label} onPointerDown={event=>{event.preventDefault();event.stopPropagation();pointer.current=event.pointerId;event.currentTarget.setPointerCapture(event.pointerId);update(event)}} onPointerMove={event=>{if(pointer.current===event.pointerId){event.preventDefault();update(event)}}} onPointerUp={event=>{if(pointer.current===event.pointerId)reset()}} onPointerCancel={event=>{if(pointer.current===event.pointerId)reset()}} onLostPointerCapture={event=>{if(pointer.current===event.pointerId)reset()}}><span className="touch-stick-ring"/><span className="touch-stick-thumb"/><span className="touch-stick-label">{label}</span></div>;
}
function TouchActionButton({label,onChange}:{label:string;onChange:(pressed:boolean)=>void}){
 const [pressed,setPressed]=useState(false);
 const update=(value:boolean)=>{setPressed(value);onChange(value)};
 const release=()=>update(false);
 return <button type="button" className={pressed?"touch-action-button is-active":"touch-action-button"} aria-label={label} aria-pressed={pressed}
  onPointerDown={event=>{event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);update(true)}}
  onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>{label}</button>;
}
type FlightTelemetry = { speed: number; verticalSpeed: number; boosting: boolean };

function FirstPersonFlight({ onTelemetry, moveStick, lookStick, sprint, viewMode }: { onTelemetry: (telemetry: FlightTelemetry) => void; moveStick: MutableRefObject<StickInput>; lookStick: MutableRefObject<StickInput>; sprint: MutableRefObject<boolean>; viewMode: "cockpit" | "chase" }) {
 const camera=useThree(state=>state.camera);
 const shipModel=useRef<THREE.Group>(null);
 const cockpit=useRef<THREE.Group>(null);
 const telemetryClock=useRef(0);
 const keys=useRef(new Set<string>());
 const shipPosition=useRef(new THREE.Vector3(0,2.2,24));
 const shipRotation=useRef(new THREE.Euler(0,0,0,"YXZ"));
 const velocity=useRef(new THREE.Vector3());
 const movement=useRef(new THREE.Vector3());
 const forward=useRef(new THREE.Vector3());
 const right=useRef(new THREE.Vector3());
 const acceleration=useRef(new THREE.Vector3());
 const quaternion=useRef(new THREE.Quaternion());
 const flameLeft=useRef<THREE.Mesh>(null),flameRight=useRef<THREE.Mesh>(null);
 const flameMaterial=useRef<THREE.MeshBasicMaterial>(null);

 const hullGeometry=useMemo(()=>{
  const shape=new THREE.Shape();
  shape.moveTo(0,-2.35);shape.lineTo(.34,-1.28);shape.lineTo(.48,-.32);shape.lineTo(2.42,1.05);shape.lineTo(2.55,1.48);shape.lineTo(.66,.82);shape.lineTo(.54,1.72);shape.lineTo(0,1.42);shape.lineTo(-.54,1.72);shape.lineTo(-.66,.82);shape.lineTo(-2.55,1.48);shape.lineTo(-2.42,1.05);shape.lineTo(-.48,-.32);shape.lineTo(-.34,-1.28);shape.closePath();
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:.2,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.055,bevelThickness:.045,curveSegments:8});
  geometry.rotateX(Math.PI/2);geometry.translate(0,.1,0);geometry.computeVertexNormals();return geometry;
 },[]);
 useEffect(()=>()=>hullGeometry.dispose(),[hullGeometry]);
 const [boosting,setBoosting]=useState(false);
 useEffect(()=>{
  const pressed=keys.current;
  const flightVelocity=velocity.current;
  camera.position.copy(shipPosition.current);
  camera.rotation.set(0,0,0);
  const down=(event:KeyboardEvent)=>{
   if(event.target instanceof HTMLElement&&(/INPUT|TEXTAREA|SELECT/.test(event.target.tagName)||event.target.isContentEditable))return;
   if(["KeyW","KeyA","KeyS","KeyD","KeyQ","KeyE","KeyZ","KeyC","Space","ShiftLeft","ShiftRight"].includes(event.code)){event.preventDefault();pressed.add(event.code)}
  };
  const up=(event:KeyboardEvent)=>pressed.delete(event.code);
  const clear=()=>pressed.clear();
  const mouse=(event:MouseEvent)=>{
   if(!document.pointerLockElement)return;
   shipRotation.current.y-=event.movementX*.0018;
   shipRotation.current.x=THREE.MathUtils.clamp(shipRotation.current.x-event.movementY*.0015,-1.12,1.12);
  };
  window.addEventListener("keydown",down,{passive:false});
  window.addEventListener("keyup",up);
  window.addEventListener("blur",clear);
  document.addEventListener("mousemove",mouse);
  return()=>{
   window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);
   window.removeEventListener("blur",clear);document.removeEventListener("mousemove",mouse);
   pressed.clear();flightVelocity.set(0,0,0);
  };
 },[camera]);
 useEffect(()=>{const frame=cockpit.current;if(!frame)return;camera.add(frame);frame.visible=viewMode==="cockpit";return()=>{camera.remove(frame)}},[camera,viewMode]);
 useFrame((_,rawDelta)=>{
  const dt=Math.min(rawDelta,.05),input=keys.current;
  shipRotation.current.y-=lookStick.current.x*dt*1.45;
  shipRotation.current.x=THREE.MathUtils.clamp(shipRotation.current.x-lookStick.current.y*dt*1.2,-1.12,1.12);
  quaternion.current.setFromEuler(shipRotation.current);
  forward.current.set(0,0,-1).applyQuaternion(quaternion.current).normalize();
  right.current.set(1,0,0).applyQuaternion(quaternion.current).normalize();
  movement.current.set(0,0,0);
  if(input.has("KeyW"))movement.current.add(forward.current);
  if(input.has("KeyS"))movement.current.sub(forward.current);
  if(input.has("KeyD"))movement.current.add(right.current);
  if(input.has("KeyA"))movement.current.sub(right.current);
  movement.current.addScaledVector(right.current,moveStick.current.x);
  movement.current.addScaledVector(forward.current,-moveStick.current.y);
  if(input.has("KeyE"))movement.current.y+=1;
  if(input.has("KeyQ"))movement.current.y-=1;
  const isBoosting=input.has("ShiftLeft")||input.has("ShiftRight")||sprint.current;
  const braking=input.has("Space");
  if(movement.current.lengthSq()>1)movement.current.normalize();
  acceleration.current.copy(movement.current).multiplyScalar(isBoosting?15:7.5);
  velocity.current.addScaledVector(acceleration.current,dt);
  velocity.current.multiplyScalar(Math.exp(-(braking?5.8:.105)*dt));
  const maxSpeed=isBoosting?32:17;
  if(velocity.current.length()>maxSpeed)velocity.current.setLength(maxSpeed);
  shipPosition.current.addScaledVector(velocity.current,dt);
  const lateral=THREE.MathUtils.clamp(movement.current.dot(right.current),-1,1);
  const manualRoll=(input.has("KeyC")?1:0)-(input.has("KeyZ")?1:0);
  const bank=THREE.MathUtils.clamp(-lateral*.34-lookStick.current.x*.12+manualRoll*.28,-.48,.48);
  shipRotation.current.z=THREE.MathUtils.damp(shipRotation.current.z,bank,2.8,dt);
  quaternion.current.setFromEuler(shipRotation.current);
  if(shipModel.current){shipModel.current.position.copy(shipPosition.current);shipModel.current.quaternion.copy(quaternion.current)}
  if(viewMode==="cockpit"){
   camera.position.copy(shipPosition.current);
   camera.quaternion.copy(quaternion.current);
  }else{
   camera.position.copy(shipPosition.current).addScaledVector(forward.current,-4.25).add(new THREE.Vector3(0,1.42,0));
   camera.lookAt(shipPosition.current.clone().addScaledVector(forward.current,.48));
   camera.rotateZ(shipRotation.current.z*.55);
  }
  if(flameLeft.current&&flameRight.current){
   const pulse=.82+Math.sin(performance.now()*.018)*.13;
   const scale=isBoosting?2.3:1;
   flameLeft.current.scale.set(1,scale*pulse,scale*pulse);
   flameRight.current.scale.set(1,scale*pulse,scale*pulse);
  }
  if(flameMaterial.current)flameMaterial.current.opacity=isBoosting?.82:.48;
  if(boosting!==isBoosting)setBoosting(isBoosting);
  telemetryClock.current+=dt;
  if(telemetryClock.current>=.12){telemetryClock.current=0;onTelemetry({speed:velocity.current.length(),verticalSpeed:velocity.current.y,boosting:isBoosting})}
 });
 return <>
  <PointerLockControls />
  <group ref={shipModel} visible={viewMode==="chase"} scale={0.28}>
   {/* Exterior hull: layered alloy fuselage, swept wings, canopy and engine nacelles. */}
   <mesh geometry={hullGeometry} castShadow receiveShadow><meshPhysicalMaterial color="#9eafbf" metalness={.86} roughness={.26} clearcoat={.8} clearcoatRoughness={.22}/></mesh>
   <mesh position={[0,.12,-.05]} scale={[.29,.1,1.46]}><boxGeometry args={[1,1,1]}/><meshStandardMaterial color="#d5e0e9" metalness={.92} roughness={.2}/></mesh>
   <mesh position={[0,.19,-.82]} scale={[.22,.13,.72]}><sphereGeometry args={[1,24,16]}/><meshPhysicalMaterial color="#6edfff" metalness={.18} roughness={.08} transmission={.38} transparent opacity={.88} clearcoat={1}/></mesh>
   <mesh position={[0,.34,-.42]} scale={[.2,.045,.78]}><boxGeometry args={[1,1,1]}/><meshStandardMaterial color="#dce8f1" metalness={.9} roughness={.22}/></mesh>
   <mesh position={[0,.48,.42]}><boxGeometry args={[.18,.16,.72]}/><meshStandardMaterial color="#536d85" metalness={.86} roughness={.3}/></mesh>
   {[-1,1].map(side=><group key={`detail-${side}`} position={[side*.82,.075,.22]}>
    <mesh rotation={[0,0,side*.12]}><boxGeometry args={[.11,.16,1.18]}/><meshStandardMaterial color="#b9cbd8" metalness={.86} roughness={.26}/></mesh>
    <mesh position={[0,.105,-.18]}><boxGeometry args={[.08,.025,.42]}/><meshBasicMaterial color="#77eaff" toneMapped={false}/></mesh>
    <mesh position={[0,.025,.82]} rotation={[0,0,side*.18]}><boxGeometry args={[.16,.52,.62]}/><meshStandardMaterial color="#354e65" metalness={.82} roughness={.3}/></mesh>
    <mesh position={[0,-.02,1.18]}><sphereGeometry args={[.075,12,10]}/><meshBasicMaterial color="#ff9c6c" toneMapped={false}/></mesh>
   </group>)}
   <mesh position={[0,-.34,.02]}><boxGeometry args={[.42,.12,1.38]}/><meshStandardMaterial color="#293f55" metalness={.86} roughness={.34}/></mesh>
   {[-1,1].map(side=><group key={`sensor-${side}`} position={[side*.18,.38,-1.02]}>
    <mesh><cylinderGeometry args={[.025,.035,.42,10]}/><meshStandardMaterial color="#8298aa" metalness={.9}/></mesh>
    <mesh position={[0,.22,0]}><sphereGeometry args={[.065,12,10]}/><meshBasicMaterial color="#8cecff" toneMapped={false}/></mesh>
   </group>)}

   <mesh position={[0,-.17,.48]} rotation={[0,0,Math.PI]}><coneGeometry args={[.32,.9,8]}/><meshStandardMaterial color="#425a70" metalness={.85} roughness={.3}/></mesh>
   {[-1,1].map(side=><group key={side} position={[side*.38,0,.12]} rotation={[0,side*.02,side*-.06]}>
    <mesh position={[side*.72,0,.18]} rotation={[0,side*.08,0]} castShadow><boxGeometry args={[1.62,.105,1.72]}/><meshStandardMaterial color="#657f96" metalness={.78} roughness={.32}/></mesh>
    <mesh position={[side*1.02,.065,.12]}><boxGeometry args={[.92,.018,.08]}/><meshBasicMaterial color="#64dfff"/></mesh>
    <mesh position={[side*.62,.02,1.02]} rotation={[0,0,side*.22]}><boxGeometry args={[.22,.42,.68]}/><meshStandardMaterial color="#344d64" metalness={.8} roughness={.3}/></mesh>
   </group>)}
   {[-.25,.25].map((x,i)=><group key={i} position={[x,-.02,1.42]}>
    <mesh rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.2,.24,.42,20]}/><meshStandardMaterial color="#26394d" metalness={.9} roughness={.2}/></mesh>
    <mesh ref={i===0?flameLeft:flameRight} position={[0,0,1.04]} rotation={[Math.PI/2,0,0]}><coneGeometry args={[.16,1.8,16,1,true]}/><meshBasicMaterial ref={flameMaterial} color="#58dfff" transparent opacity={.48} side={THREE.DoubleSide} depthWrite={false}/></mesh>
    <mesh position={[0,0,.24]}><torusGeometry args={[.17,.035,8,24]}/><meshBasicMaterial color="#8cecff"/></mesh>
   </group>)}
   <mesh position={[0,.29,-.86]}><sphereGeometry args={[.055,12,12]}/><meshStandardMaterial color="#ff9d67" emissive="#ff6d36" emissiveIntensity={2}/></mesh>
   <pointLight position={[0,0,2]} color="#43cfff" intensity={boosting?5:2} distance={9}/>
  </group>
  <group ref={cockpit} position={[0,-1.12,-1.92]}>
   <mesh position={[0,1.48,-.18]}><boxGeometry args={[3.55,.13,.22]}/><meshStandardMaterial color="#17283c" metalness={.9} roughness={.24}/></mesh>
   <mesh position={[-1.76,.62,-.18]} rotation={[0,0,-.12]}><boxGeometry args={[.14,1.78,.24]}/><meshStandardMaterial color="#1b3048" metalness={.88} roughness={.25}/></mesh>
   <mesh position={[1.76,.62,-.18]} rotation={[0,0,.12]}><boxGeometry args={[.14,1.78,.24]}/><meshStandardMaterial color="#1b3048" metalness={.88} roughness={.25}/></mesh>
   <mesh position={[0,-.26,-.12]}><boxGeometry args={[3.5,.16,.24]}/><meshStandardMaterial color="#1b3048" metalness={.88} roughness={.25}/></mesh>
   <mesh position={[0,-.56,.04]} rotation={[-.12,0,0]}><boxGeometry args={[3.7,.58,.72]}/><meshStandardMaterial color="#101c2c" metalness={.82} roughness={.3}/></mesh>
   <mesh position={[0,-.08,-.24]} rotation={[-.18,0,0]}><boxGeometry args={[1.02,.43,.045]}/><meshStandardMaterial color="#071522" metalness={.55} roughness={.22} emissive="#075078" emissiveIntensity={.55}/></mesh>
   <mesh position={[-1.12,-.16,-.02]} rotation={[-.28,0,.08]}><boxGeometry args={[.66,.35,.055]}/><meshStandardMaterial color="#081724" emissive="#063b55" emissiveIntensity={.48}/></mesh>
   <mesh position={[1.12,-.16,-.02]} rotation={[-.28,0,-.08]}><boxGeometry args={[.66,.35,.055]}/><meshStandardMaterial color="#081724" emissive="#063b55" emissiveIntensity={.48}/></mesh>
   <mesh position={[0,-.73,.27]}><cylinderGeometry args={[.045,.075,.42,16]}/><meshStandardMaterial color="#526d87" metalness={.9}/></mesh>
   <mesh position={[0,-.51,.27]}><sphereGeometry args={[.105,20,16]}/><meshStandardMaterial color="#263f58" metalness={.86}/></mesh>
   <mesh position={[0,-.42,-.05]}><pointLight color="#36cfff" intensity={.7} distance={2.8}/></mesh>
  </group>
 </>;
}
function CinematicNebula() {
 const material=useRef<THREE.ShaderMaterial>(null);
 useFrame(({clock})=>{if(material.current)material.current.uniforms.uTime.value=clock.elapsedTime});
 const vertexShader=`
 varying vec2 vUv;
 void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
 `;
 const fragmentShader=`
 uniform float uTime;
 varying vec2 vUv;
 float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float noise(vec3 x){
  vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
 }
 float fbm(vec3 p){float v=0.0,a=.52;for(int i=0;i<5;i++){v+=noise(p)*a;p*=2.03;a*=.5;}return v;}
 void main(){
  vec2 uv=vUv;
  vec3 p=vec3(uv.x*7.0,uv.y*4.2,uTime*.012);
  float warp=fbm(p+vec3(0.0,0.0,.4));
  float cloud=fbm(p+vec3(warp*1.8,-warp*1.2,0.0));
  float wisps=smoothstep(.43,.82,cloud)*smoothstep(.15,.72,fbm(p*1.7+4.0));
  float veil=smoothstep(.42,.88,fbm(p*.48+vec3(3.0,1.0,0.0)))*.32;
  float alpha=clamp(wisps*.72+veil,0.0,.52);
  vec3 deep=vec3(.035,.075,.19);
  vec3 violet=vec3(.28,.16,.53);
  vec3 cyan=vec3(.08,.39,.52);
  vec3 colour=mix(deep,violet,smoothstep(.42,.78,cloud));
  colour=mix(colour,cyan,smoothstep(.62,.91,fbm(p*1.35+8.0))*.72);
  gl_FragColor=vec4(colour,alpha);
 }
 `;
 return <mesh scale={[68,48,68]} renderOrder={-2}>
  <sphereGeometry args={[1,64,48]}/>
  <shaderMaterial ref={material} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={{uTime:{value:0}}} side={THREE.BackSide} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false}/>
 </mesh>;
}

function GalaxyStarfield({geometry}:{geometry:THREE.BufferGeometry}) {
 const stars=useMemo(()=>{
  const source=geometry.getAttribute("position") as THREE.BufferAttribute;
  const count=source.count;
  const mesh=new THREE.InstancedMesh(new THREE.SphereGeometry(1,7,6),new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),count);
  const transform=new THREE.Object3D();
  const tint=new THREE.Color();
  for(let i=0;i<count;i++){
   transform.position.fromBufferAttribute(source,i);
   const seed=(i*16807%2147483647)/2147483647;
   const radius=.012+seed*.035;
   transform.scale.setScalar(radius);
   transform.updateMatrix();
   mesh.setMatrixAt(i,transform.matrix);
   tint.setHSL(.54+seed*.22,.28+seed*.45,.68+seed*.3);
   mesh.setColorAt(i,tint);
  }
  mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  mesh.computeBoundingSphere();
  return mesh;
 },[geometry]);
 useEffect(()=>()=>{stars.geometry.dispose();(stars.material as THREE.Material).dispose()},[stars]);
 return <primitive object={stars}/>;
}

function GalaxyMap({ planets, selected, visitedHosts, language, onSelect, onTravelStart, onDestinationSelect, flightMode, navigation }: { planets: Exoplanet[]; selected: Exoplanet | null; visitedHosts: string[]; language: "en" | "pt"; onSelect?: (planet: Exoplanet) => void; onTravelStart: () => void; onDestinationSelect?: (planet: Exoplanet, travel: () => void) => void; flightMode: boolean; navigation: MutableRefObject<StickInput> }) {
 const camera = useThree(state => state.camera);
 const gl = useThree(state => state.gl);
 const raycaster = useThree(state => state.raycaster);
 const viewport = useThree(state => state.size);
 const touchTargets = useRef<THREE.InstancedMesh>(null);
 const touchTargetGeometry = useMemo(() => new THREE.SphereGeometry(0.52, 10, 10), []);
 const touchTargetMaterial = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, colorWrite: false, depthWrite: false }), []);
 const controls = useRef<OrbitControlsImpl | null>(null);
 const dragOrigin = useRef<{x:number;y:number}|null>(null);
 const draggedMap = useRef(false);
 const flight = useRef<{ planet: Exoplanet; from: THREE.Vector3; to: THREE.Vector3; target: THREE.Vector3; elapsed: number } | null>(null);
 useEffect(() => {
  const element = gl.domElement;
  const previousPointThreshold = raycaster.params.Points?.threshold ?? 1;
  raycaster.params.Points = { ...raycaster.params.Points, threshold: viewport.width <= 760 ? 1.15 : previousPointThreshold };
  const onDown = (event: PointerEvent) => { dragOrigin.current = { x: event.clientX, y: event.clientY }; draggedMap.current = false; };
  const onMove = (event: PointerEvent) => {
   if (!dragOrigin.current) return;
   if (Math.hypot(event.clientX - dragOrigin.current.x, event.clientY - dragOrigin.current.y) > 7) draggedMap.current = true;
  };
  const onCancel = () => { dragOrigin.current = null; draggedMap.current = false; };
  // Keep the drag flag through R3F's click dispatch, then always release it.
  // Without this reset, dragging empty space can permanently suppress later star clicks.
  const onUp = () => {
   window.requestAnimationFrame(() => {
    dragOrigin.current = null;
    draggedMap.current = false;
   });
  };
  element.addEventListener("pointerdown", onDown, true);
  element.addEventListener("pointermove", onMove, true);
  element.addEventListener("pointerup", onUp, true);
  element.addEventListener("pointercancel", onCancel, true);
  return () => {
   element.removeEventListener("pointerdown", onDown, true);
   element.removeEventListener("pointermove", onMove, true);
   element.removeEventListener("pointerup", onUp, true);
   element.removeEventListener("pointercancel", onCancel, true);
   dragOrigin.current = null;
   raycaster.params.Points = { ...raycaster.params.Points, threshold: previousPointThreshold };
  };
 }, [gl, raycaster, viewport.width]);
 const [isFlying, setIsFlying] = useState(false);
 const systems = useMemo(() => {
  const grouped = new Map<string, Exoplanet>();
  for (const planet of planets) {
   if (!planet.hostname || grouped.has(planet.hostname)) continue;
   grouped.set(planet.hostname, planet);
  }
  const raw = [...grouped.values()];
  const maxDistance = Math.max(1, ...raw.map(p => typeof p.sy_dist === "number" && p.sy_dist > 0 ? p.sy_dist : 0));
  return raw.map((planet, index) => {
   const hasSkyPosition = typeof planet.ra === "number" && typeof planet.dec === "number" && typeof planet.sy_dist === "number" && planet.sy_dist > 0;
   if (!hasSkyPosition) {
    // Catalogue systems without complete sky coordinates remain selectable.
    // This deterministic placement is a navigation placeholder, not a measured position.
    const angle = index * 2.399963229728653;
    const radius = 3.2 + Math.sqrt(index + 1) * 1.15;
    return { planet, x: Math.cos(angle) * radius, y: Math.sin(index * 1.71) * radius * .28, z: Math.sin(angle) * radius, distance: maxDistance + index + 1 };
   }
   const ra = (planet.ra! * Math.PI) / 180;
   const dec = (planet.dec! * Math.PI) / 180;
   const d = planet.sy_dist!;
   const eqX = d * Math.cos(dec) * Math.cos(ra);
   const eqY = d * Math.cos(dec) * Math.sin(ra);
   const eqZ = d * Math.sin(dec);
   // IAU equatorial-to-galactic rotation; radial distances are logarithmically compressed.
   const gx = -0.05487556 * eqX - 0.87343709 * eqY - 0.48383502 * eqZ;
   const gy =  0.49410943 * eqX - 0.44482963 * eqY + 0.74698224 * eqZ;
   const gz = -0.86766615 * eqX - 0.19807637 * eqY + 0.45598378 * eqZ;
   const visualRadius = 2.2 + Math.log1p(d) / Math.log1p(maxDistance) * 22;
   const norm = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
   return { planet, x: gx / norm * visualRadius, y: gy / norm * visualRadius, z: gz / norm * visualRadius, distance: d };
  });
 }, [planets]);
 const [approaching, setApproaching] = useState<(typeof systems)[number] | null>(null);
 const [hovered, setHovered] = useState<number | null>(null);
 const starMarkerMesh = useRef<THREE.InstancedMesh>(null);
 const starMarkerGeometry = useMemo(() => new THREE.SphereGeometry(0.12, 16, 12), []);
 const starMarkerMaterial = useMemo(() => new THREE.MeshStandardMaterial({
  color: "#ffffff",
  roughness: 0.42,
  metalness: 0.12,
  emissive: "#173d72",
  emissiveIntensity: 0.72,
 }), []);
 useEffect(() => {
  const mesh = starMarkerMesh.current;
  if (!mesh) return;
  const transform = new THREE.Object3D();
  const tint = new THREE.Color();
  systems.forEach((entry, index) => {
   const isSelected = entry.planet.hostname === selected?.hostname;
   transform.position.set(entry.x, entry.y, entry.z);
   transform.scale.setScalar(isSelected ? 1.9 : 1);
   transform.updateMatrix();
   mesh.setMatrixAt(index, transform.matrix);
   tint.set(isSelected ? "#d9f8ff" : visitedHosts.includes(entry.planet.hostname ?? "") ? "#91efff" : "#7298d2");
   mesh.setColorAt(index, tint);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
 }, [systems, visitedHosts, selected?.hostname]);
 useEffect(() => () => {
  starMarkerGeometry.dispose();
  starMarkerMaterial.dispose();
 }, [starMarkerGeometry, starMarkerMaterial]);
 const spiralGeometry = useMemo(() => {
  const positions: number[] = [];
  let seed = 739391;
  const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 4800; i += 1) {
   const arm = i % 4;
   const radius = 1.1 + Math.pow(random(), 0.72) * 17;
   const angle = arm * Math.PI / 2 + radius * 0.34 + (random() - 0.5) * 0.62;
   const spread = 0.16 + radius * 0.045;
   positions.push(Math.cos(angle) * radius + (random() - 0.5) * spread, (random() - 0.5) * (0.12 + radius * 0.035), Math.sin(angle) * radius + (random() - 0.5) * spread);
  }
  const value = new THREE.BufferGeometry();
  value.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return value;
 }, []);
 useEffect(() => () => spiralGeometry.dispose(), [spiralGeometry]);
 const galaxyRef = useRef<THREE.Group>(null);
 useFrame((_, delta) => { if (galaxyRef.current) galaxyRef.current.rotation.y += delta * 0.004; });
 const selectedSystem = systems.find(s => s.planet.hostname === selected?.hostname);
 useEffect(() => {
  const mesh = touchTargets.current;
  if (!mesh || viewport.width > 760) return;
  const transform = new THREE.Object3D();
  systems.forEach((entry, index) => {
   transform.position.set(entry.x, entry.y, entry.z);
   transform.scale.setScalar(1);
   transform.updateMatrix();
   mesh.setMatrixAt(index, transform.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
 }, [systems, viewport.width]);
 useEffect(() => () => { touchTargetGeometry.dispose(); touchTargetMaterial.dispose(); }, [touchTargetGeometry, touchTargetMaterial]);
 useFrame((_, delta) => {
   const input = navigation.current;
   const control = controls.current;
   if (!control || flight.current) return;
   if (Math.abs(input.x) <= .015 && Math.abs(input.y) <= .015) return;
   const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(control.target));
   spherical.theta -= input.x * delta * 1.25;
   if (input.y < -.015) spherical.radius *= 1 - Math.min(.08, (-input.y) * delta * 1.7);
   else if (input.y > .015) spherical.radius *= 1 + Math.min(.08, input.y * delta * 1.7);
   spherical.radius = THREE.MathUtils.clamp(spherical.radius, 4, 58);
   camera.position.copy(control.target).add(new THREE.Vector3().setFromSpherical(spherical));
   camera.lookAt(control.target);
   control.update();
  });
 const beginTravel = (entry: typeof systems[number]) => {
  if (flight.current) return;
  const target = new THREE.Vector3(entry.x, entry.y, entry.z);
  const direction = camera.position.clone().sub(target).normalize();
  const destination = target.clone().add(direction.multiplyScalar(2.15));
  flight.current = { planet: entry.planet, from: camera.position.clone(), to: destination, target, elapsed: 0 };
  setApproaching(entry);
  setIsFlying(true);
  onTravelStart();
 };
 const hoveredSystem = hovered === null ? undefined : systems[hovered];
 useFrame((_, delta) => {
  const active = flight.current;
  if (!active) return;
  active.elapsed += Math.min(delta, .05);
  const progress = THREE.MathUtils.clamp(active.elapsed / 7.5, 0, 1);
  const eased = progress * progress * (3 - 2 * progress);
  camera.position.lerpVectors(active.from, active.to, eased);
  camera.position.y += Math.sin(progress * Math.PI) * .55;
  camera.position.x += Math.sin(progress * Math.PI * 2) * .18;
  camera.lookAt(active.target);
  if (progress >= 1) {
   const destination = active.planet;
   flight.current = null;
   setIsFlying(false);
   setApproaching(null);
   onSelect?.(destination);
  }
 });
 return <>
  <Html fullscreen><div className="mobile-system-picker"><small>{language==="pt"?"ESCOLHE UM SISTEMA":"CHOOSE A STAR SYSTEM"}</small><div>{systems.slice().sort((a,b)=>a.distance-b.distance).slice(0,10).map(entry=><button type="button" key={entry.planet.hostname} onClick={()=>beginTravel(entry)}>{entry.planet.hostname}</button>)}</div></div></Html>
  <ambientLight intensity={.48}/>
  <CinematicNebula/>
  <Stars radius={105} depth={55} count={isFlying ? 2800 : 1900} factor={isFlying ? 3.4 : 3} saturation={.25} fade speed={isFlying ? .85 : .12}/>
  {isFlying && <WarpField/>}
  {approaching && <group position={[approaching.x, approaching.y, approaching.z]}>
   <mesh><sphereGeometry args={[.68,64,64]}/><meshStandardMaterial color={colour(approaching.planet.pl_eqt,true)} emissive={colour(approaching.planet.pl_eqt,true)} emissiveIntensity={.22} roughness={.82}/></mesh>
   <mesh scale={1.16}><sphereGeometry args={[.68,48,48]}/><meshBasicMaterial color="#9feaff" transparent opacity={.1} side={THREE.BackSide}/></mesh>
   <mesh rotation={[.4,.15,.2]}><torusGeometry args={[.92,.012,8,96]}/><meshBasicMaterial color="#a6dff5" transparent opacity={.38}/></mesh>
   <pointLight color="#8fdfff" intensity={2.2} distance={8}/>
  </group>}
  <group ref={galaxyRef} rotation={[-0.34, 0.08, 0]}>
   <GalaxyStarfield geometry={spiralGeometry}/>
   <mesh><sphereGeometry args={[1.15, 32, 32]}/><meshBasicMaterial color="#b6a5ff" transparent opacity={0.075}/></mesh>
   <mesh scale={1.8}><sphereGeometry args={[1.15, 32, 32]}/><meshBasicMaterial color="#7dcfff" transparent opacity={0.035} side={THREE.BackSide}/></mesh>
  </group>
  <group>
   <mesh><sphereGeometry args={[.22,32,32]}/><meshBasicMaterial color="#c5f3ff"/></mesh>
   <mesh scale={1.9}><sphereGeometry args={[.22,24,24]}/><meshBasicMaterial color="#83dfff" transparent opacity={.055} side={THREE.BackSide}/></mesh>
   <mesh rotation={[.22,.15,.08]}><torusGeometry args={[3.8,.012,8,220]}/><meshBasicMaterial color="#77bce8" transparent opacity={.19}/></mesh>
   <mesh rotation={[1.18,.4,-.2]}><torusGeometry args={[7.2,.009,8,240]}/><meshBasicMaterial color="#a18bff" transparent opacity={.12}/></mesh>
   <mesh rotation={[.55,-.7,.3]}><torusGeometry args={[11.4,.007,8,260]}/><meshBasicMaterial color="#75d8ef" transparent opacity={.08}/></mesh>
   <pointLight intensity={1.8} distance={13} color="#6e9fff"/>
  </group>
  {viewport.width <= 760 && systems.length > 0 && <instancedMesh ref={touchTargets} args={[touchTargetGeometry, touchTargetMaterial, systems.length]} frustumCulled={false} onClick={event => { const wasDragged = draggedMap.current || event.delta > 7; draggedMap.current = false; dragOrigin.current = null; if (flightMode || wasDragged) return; const entry = typeof event.instanceId === "number" ? systems[event.instanceId] : undefined; if (!entry) return; event.stopPropagation(); onDestinationSelect?.(entry.planet, () => beginTravel(entry)); }} />}
  <instancedMesh ref={starMarkerMesh} args={[starMarkerGeometry, starMarkerMaterial, systems.length]} frustumCulled={false}
   onClick={event => {
    const wasDragged = draggedMap.current || event.delta > 7;
    draggedMap.current = false;
    dragOrigin.current = null;
    if (flightMode || wasDragged) return;
    const entry = typeof event.instanceId === "number" ? systems[event.instanceId] : undefined;
    if (!entry) return;
    event.stopPropagation();
    onDestinationSelect?.(entry.planet, () => beginTravel(entry));
   }}
   onPointerMove={event => {
    setHovered(typeof event.instanceId === "number" ? event.instanceId : null);
    document.body.style.cursor = "pointer";
   }}
   onPointerOut={() => { setHovered(null); document.body.style.cursor = "auto"; }}
  />
  {hoveredSystem && <Html position={[hoveredSystem.x, hoveredSystem.y + .42, hoveredSystem.z]} center distanceFactor={23} style={{pointerEvents:"none",whiteSpace:"nowrap"}}><span className="space-label">{hoveredSystem.planet.hostname}</span></Html>}
  {selectedSystem && <mesh position={[selectedSystem.x, selectedSystem.y, selectedSystem.z]}>
   <sphereGeometry args={[.24,20,20]}/><meshBasicMaterial color="#e5fbff" transparent opacity={.95}/>
  </mesh>}
  {selectedSystem && <Html position={[selectedSystem.x, selectedSystem.y + .5, selectedSystem.z]} center distanceFactor={23} style={{pointerEvents:"none",whiteSpace:"nowrap"}}><span className="space-label space-label-selected">{selectedSystem.planet.hostname}</span></Html>}

  <OrbitControls ref={controls} enabled={!isFlying && !flightMode} enablePan enableDamping dampingFactor={.08} rotateSpeed={.48} zoomSpeed={.8} minDistance={4} maxDistance={58}/>
 </>;
}


function StarPhotosphere({radius,color}:{radius:number;color:string}){
 const material=useRef<THREE.ShaderMaterial>(null);
 useFrame(({clock})=>{if(material.current)material.current.uniforms.uTime.value=clock.elapsedTime});
 const vertexShader=`varying vec3 vPosition;varying vec3 vNormal;varying vec3 vViewPosition;void main(){vPosition=position;vec4 mvPosition=modelViewMatrix*vec4(position,1.0);vNormal=normalize(normalMatrix*normal);vViewPosition=-mvPosition.xyz;gl_Position=projectionMatrix*mvPosition;}`;
 const fragmentShader=`
 uniform float uTime;uniform vec3 uColor;varying vec3 vPosition;varying vec3 vNormal;varying vec3 vViewPosition;
 float hash(vec3 p){p=fract(p*.3183099+vec3(.1));p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
 void main(){vec3 p=normalize(vPosition)*5.0;float granulation=noise(p+vec3(0.0,uTime*.035,0.0))*.58+noise(p*2.7-vec3(uTime*.06,0.0,0.0))*.28+noise(p*7.0+uTime*.018)*.14;float limb=.68+.32*pow(max(dot(normalize(vNormal),normalize(vViewPosition)),0.0),.55);float flare=smoothstep(.72,.98,granulation)*.24;vec3 colour=uColor*(.78+granulation*.58+flare)*limb;gl_FragColor=vec4(colour,1.0);}
 `;
 return <mesh scale={radius}><sphereGeometry args={[1,96,72]}/><shaderMaterial ref={material} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={{uTime:{value:0},uColor:{value:new THREE.Color(color)}}} toneMapped={false}/></mesh>;
}

function Scene({planet,language,system,auto,orbits,onSelect}:{planet:Exoplanet|null;language:"en"|"pt";system:SystemPlanet[];auto:boolean;orbits:boolean;onSelect?:(planet:Exoplanet)=>void}){
 const star=useRef<THREE.Group>(null);
 const camera=useThree(state=>state.camera);
 const controls=useRef<OrbitControlsImpl | null>(null);
 const focusFlight=useRef<{from:THREE.Vector3;to:THREE.Vector3;target:THREE.Vector3;fromTarget:THREE.Vector3;elapsed:number}|null>(null);
 const focusWorld=(item:SystemPlanet,worldPosition:THREE.Vector3)=>{
  const target=worldPosition;
  const direction=camera.position.clone().sub(target).normalize();
  const radius=typeof item.pl_rade==="number"&&item.pl_rade>0?THREE.MathUtils.clamp(.16+Math.log10(item.pl_rade+1)*.19,.18,.76):.2;
  const destination=target.clone().add(direction.multiplyScalar(Math.max(1.05,radius*4.8)));
  focusFlight.current={from:camera.position.clone(),to:destination,target,fromTarget:controls.current?.target?.clone?.()??new THREE.Vector3(),elapsed:0};
 };
 const starRadius=planet?.st_rad&&planet.st_rad>0?THREE.MathUtils.clamp(.38+Math.log10(planet.st_rad+1)*.22,.4,.78):.58;
 const starColour=useMemo(()=>{const t=planet?.st_teff??5600;return t<3900?"#ff9b62":t<5200?"#ffd09a":t<6500?"#fff0ce":t<9000?"#d7e5ff":"#a9c8ff"},[planet?.st_teff]);
 useFrame((_,dt)=>{
  if(star.current)star.current.rotation.y+=dt*.025;
  const flight=focusFlight.current;
  if(flight){
   flight.elapsed+=Math.min(dt,.05);
   const p=THREE.MathUtils.clamp(flight.elapsed/1.65,0,1),e=p*p*(3-2*p);
   camera.position.lerpVectors(flight.from,flight.to,e);
   const currentTarget=flight.fromTarget.clone().lerp(flight.target,e);
   if(controls.current){controls.current.target.copy(currentTarget);controls.current.update()}
   else camera.lookAt(currentTarget);
   if(p>=1)focusFlight.current=null;
  }
 });
 return <><ambientLight intensity={.18}/><Stars radius={100} depth={65} count={3200} factor={3.5} saturation={.3} fade speed={.16}/><pointLight position={[0,0,0]} intensity={125} distance={24} decay={2} color={starColour}/>
 <group ref={star} position={[.35,-.15,0]}><StarPhotosphere radius={starRadius} color={starColour}/><FresnelGlow radius={starRadius} color={starColour} intensity={2.2}/><mesh scale={starRadius*1.34}><sphereGeometry args={[1,48,48]}/><meshBasicMaterial color={starColour} transparent opacity={.11} side={THREE.BackSide}/></mesh><Html position={[0,starRadius+.34,0]} center distanceFactor={10} style={{pointerEvents:"none",whiteSpace:"nowrap"}}><span className="space-label">{planet?.hostname??(language==="pt"?"Região por mapear":"Uncharted region")}</span></Html>
 {system.map((item,i)=><Planet key={item.pl_name} item={item} index={i} selected={item.pl_name===planet?.pl_name} orbits={orbits} onSelect={(position)=>{focusWorld(item,position);onSelect?.(item as Exoplanet)}}/>)}</group>
 <OrbitControls ref={controls} enablePan={false} enableDamping dampingFactor={.075} rotateSpeed={.62} zoomSpeed={.78} autoRotate={auto} autoRotateSpeed={.48} minDistance={.55} maxDistance={32} minPolarAngle={.08} maxPolarAngle={Math.PI-.08}/></>
}

function terrainHash(x:number,z:number,seed:number){
 let value=Math.imul(x|0,374761393)^Math.imul(z|0,668265263)^Math.imul(seed|0,1442695041);
 value=Math.imul(value^(value>>>13),1274126177);
 return ((value^(value>>>16))>>>0)/4294967295;
}
function terrainNoise(x:number,z:number,seed:number){
 const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;
 const sx=fx*fx*(3-2*fx),sz=fz*fz*(3-2*fz);
 const a=terrainHash(ix,iz,seed),b=terrainHash(ix+1,iz,seed),c=terrainHash(ix,iz+1,seed),d=terrainHash(ix+1,iz+1,seed);
 return THREE.MathUtils.lerp(THREE.MathUtils.lerp(a,b,sx),THREE.MathUtils.lerp(c,d,sx),sz);
}
function terrainFbm(x:number,z:number,seed:number){
 let value=0,amplitude=.5,total=.0,frequency=1;
 for(let octave=0;octave<4;octave++){
  value+=terrainNoise(x*frequency,z*frequency,seed+octave*19)*amplitude;
  total+=amplitude;amplitude*=.5;frequency*=2.07;
 }
 return value/total;
}
function surfaceHeight(x:number,z:number,seed=0){
 const phase=(seed%997)*.006;
 const broad=Math.sin(x*.038+Math.sin(z*.021+phase)*1.8+phase)*1.25+Math.cos(z*.047-x*.018+phase)*.82;
 const ridges=Math.sin(x*.105+z*.072+phase)*.34+Math.cos(x*.16-z*.12-phase)*.2;
 const mountain=Math.pow(Math.max(0,Math.sin(x*.014+z*.009+phase)*Math.cos(z*.018-x*.006+phase)),2)*5.8;
 const macro=(terrainFbm(x*.018,z*.018,seed)-.5)*5.8;
 const meso=(terrainFbm(x*.062,z*.062,seed+31)-.5)*2.1;
 const fine=(terrainFbm(x*.19,z*.19,seed+67)-.5)*.62;
 const craterA=Math.max(0,1-Math.hypot(x-(22+Math.sin(phase)*12),z+28)/12);
 const craterB=Math.max(0,1-Math.hypot(x+34,z-(62+Math.cos(phase)*15))/8);
 const craterRimA=Math.exp(-Math.pow((Math.hypot(x-(22+Math.sin(phase)*12),z+28)-12)/1.35,2))*.72;
 const craterRimB=Math.exp(-Math.pow((Math.hypot(x+34,z-(62+Math.cos(phase)*15))-8)/1.05,2))*.48;
 return broad+ridges+mountain+macro+meso+fine-craterA*2.6-craterB*1.7+craterRimA+craterRimB;
}
const SURFACE_RADIUS=90;
function surfaceNormal(x:number,z:number){
 const lat=z/SURFACE_RADIUS,lon=x/(SURFACE_RADIUS*Math.max(.2,Math.cos(lat)));
 return new THREE.Vector3(Math.cos(lat)*Math.sin(lon),Math.sin(lat),Math.cos(lat)*Math.cos(lon)).normalize();
}
function surfaceGroundAt(normal:THREE.Vector3,seed:number){return surfaceHeight(normal.x*SURFACE_RADIUS,normal.z*SURFACE_RADIUS,seed)}
function surfacePoint(x:number,z:number,seed:number,altitude=0){const normal=surfaceNormal(x,z);return normal.multiplyScalar(SURFACE_RADIUS+surfaceGroundAt(normal,seed)+altitude)}
function surfaceFrame(x:number,z:number){
 const normal=surfaceNormal(x,z);let north=new THREE.Vector3(0,1,0).addScaledVector(normal,-normal.y);
 if(north.lengthSq()<.0001)north.set(0,0,-1).addScaledVector(normal,normal.z);
 north.normalize();const east=new THREE.Vector3().crossVectors(north,normal).normalize();
 return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(east,normal,north.clone().negate()));
}
function surfaceDistance(a:THREE.Vector3,b:THREE.Vector3){return Math.acos(THREE.MathUtils.clamp(a.clone().normalize().dot(b.clone().normalize()),-1,1))*SURFACE_RADIUS}

function createPlanetSurfaceMaterial(){
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:.015});
 material.onBeforeCompile=(shader)=>{
  shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vSurfacePosition;");
  shader.vertexShader=shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvSurfacePosition = position;");
  shader.fragmentShader=shader.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vSurfacePosition;
float surfaceHash(vec3 p){p=fract(p*.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float surfaceNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(surfaceHash(i),surfaceHash(i+vec3(1,0,0)),f.x),mix(surfaceHash(i+vec3(0,1,0)),surfaceHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(surfaceHash(i+vec3(0,0,1)),surfaceHash(i+vec3(1,0,1)),f.x),mix(surfaceHash(i+vec3(0,1,1)),surfaceHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float surfaceFbm(vec3 p){float value=0.0,amp=.5;for(int i=0;i<5;i++){value+=surfaceNoise(p)*amp;p*=2.03;amp*=.5;}return value;}`);
  shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
vec3 planetP=normalize(vSurfacePosition)*vec3(1.0,1.0,.92);
float macroNoise=surfaceFbm(planetP*34.0);
float fineNoise=surfaceFbm(planetP*190.0);
float grain=surfaceNoise(planetP*520.0);
float ridged=1.0-abs(surfaceFbm(planetP*78.0)-.5)*2.0;
float mineralVein=smoothstep(.72,.9,ridged+fineNoise*.18);
vec3 rockShade=mix(vec3(.48,.53,.52),vec3(1.12,.96,.78),mineralVein*.34);
float albedo=0.72+macroNoise*.32+fineNoise*.2+grain*.075;
diffuseColor.rgb*=rockShade*albedo;`);
  shader.fragmentShader=shader.fragmentShader.replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
roughnessFactor=clamp(roughnessFactor+(surfaceNoise(normalize(vSurfacePosition)*310.0)-.5)*.16,.58,1.0);`);
 };
 material.customProgramCacheKey=()=> "planet-surface-pbr-v2";
 return material;
}
function PlanetAtmosphere({temperature}:{temperature:number|null|undefined}){
 const tint=typeof temperature==="number"&&temperature<220?new THREE.Color("#9bdcff"):typeof temperature==="number"&&temperature>450?new THREE.Color("#ff9a72"):new THREE.Color("#77c9e8");
 const vertexShader=`varying vec3 vNormalWorld;varying vec3 vViewWorld;void main(){vec4 world=modelMatrix*vec4(position,1.0);vNormalWorld=normalize(mat3(modelMatrix)*normal);vViewWorld=cameraPosition-world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`;
 const fragmentShader=`uniform vec3 uTint;varying vec3 vNormalWorld;varying vec3 vViewWorld;void main(){vec3 n=normalize(vNormalWorld),v=normalize(vViewWorld);float rim=pow(1.0-max(dot(n,v),0.0),2.35);float alpha=smoothstep(.05,.95,rim)*.34;vec3 colour=uTint*(.72+rim*1.35);gl_FragColor=vec4(colour,alpha);}`;
 return <mesh scale={91.9} renderOrder={4} frustumCulled={false}><sphereGeometry args={[1,128,96]}/><shaderMaterial vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={{uTint:{value:tint}}} transparent side={THREE.FrontSide} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false}/></mesh>;
}
\nfunction SurfaceGeology({seed}:{seed:number}){
 const fields=useMemo(()=>{
  let state=(seed*48271+17)%2147483647;
  const random=()=>{state=(state*16807)%2147483647;return(state-1)/2147483646};
  const rocks=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,2),new THREE.MeshStandardMaterial({color:"#ffffff",roughness:.96,metalness:.04}),420);
  const crystals=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1,2),new THREE.MeshStandardMaterial({color:"#ffffff",roughness:.24,metalness:.28,emissive:"#173e4a",emissiveIntensity:.18}),96);
  const dummy=new THREE.Object3D(),colour=new THREE.Color();
  for(let i=0;i<420;i++){
   const x=(random()-.5)*190,z=(random()-.5)*190;
   const scale=.12+random()*.62;
   dummy.position.copy(surfacePoint(x,z,seed)).addScaledVector(surfaceNormal(x,z),scale*.42);
   dummy.quaternion.copy(surfaceFrame(x,z));dummy.rotateY(random()*Math.PI);dummy.rotateX(random()*.12);
   dummy.scale.set(scale*(.8+random()*.5),scale*(.55+random()*.8),scale*(.8+random()*.5));
   dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);
   colour.setHSL(.085+random()*.055,.12+random()*.16,.28+random()*.2);rocks.setColorAt(i,colour);
  }
  for(let i=0;i<96;i++){
   const angle=random()*Math.PI*2,radius=10+random()*84,x=Math.cos(angle)*radius,z=Math.sin(angle)*radius-18;
   const height=.45+random()*2.2;
   dummy.position.copy(surfacePoint(x,z,seed)).addScaledVector(surfaceNormal(x,z),height*.42);
   dummy.quaternion.copy(surfaceFrame(x,z));dummy.rotateY(random()*Math.PI);dummy.rotateX((random()-.5)*.12);
   dummy.scale.set(.18+random()*.34,height,.18+random()*.34);
   dummy.updateMatrix();crystals.setMatrixAt(i,dummy.matrix);
   colour.setHSL(.48+random()*.1,.38+random()*.3,.38+random()*.24);crystals.setColorAt(i,colour);
  }
  rocks.instanceMatrix.needsUpdate=true;crystals.instanceMatrix.needsUpdate=true;
  if(rocks.instanceColor)rocks.instanceColor.needsUpdate=true;
  if(crystals.instanceColor)crystals.instanceColor.needsUpdate=true;
  rocks.computeBoundingSphere();crystals.computeBoundingSphere();
  return {rocks,crystals};
 },[seed]);
 useEffect(()=>()=>{fields.rocks.geometry.dispose();(fields.rocks.material as THREE.Material).dispose();fields.crystals.geometry.dispose();(fields.crystals.material as THREE.Material).dispose()},[fields]);
 return <><primitive object={fields.rocks}/><primitive object={fields.crystals}/></>;
}

function SurfaceWorldEnvironment({seed,temperature}:{seed:number;temperature:number|null|undefined}){
 const world=useMemo(()=>{
  const cold=typeof temperature==="number"&&temperature<220,hot=typeof temperature==="number"&&temperature>450;
  const horizon=new THREE.Color(cold?"#91b9cf":hot?"#d28c70":"#83b7a9");
  const zenith=new THREE.Color(cold?"#102b48":hot?"#3b2637":"#142b3a");
  const ridgeMaterial=new THREE.MeshStandardMaterial({color:cold?"#718d9e":hot?"#72515a":"#435b59",roughness:1});
  const trunkMaterial=new THREE.MeshStandardMaterial({color:cold?"#668b9d":hot?"#76584c":"#536e5e",roughness:.92});
  const crownMaterial=new THREE.MeshStandardMaterial({color:cold?"#9acbd4":hot?"#c17b55":"#78a88a",roughness:.78,metalness:.04});
  const podMaterial=new THREE.MeshStandardMaterial({color:cold?"#9eeaff":hot?"#ffb27b":"#9ef2d4",emissive:cold?"#4ba7d2":hot?"#b95d35":"#36a98a",emissiveIntensity:1.15,roughness:.28});
  let state=(seed*7919+104729)%2147483647;
  const random=()=>{state=(state*16807)%2147483647;return(state-1)/2147483646};
  const ridges=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,12,5),ridgeMaterial,84);
  const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.055,.16,1,12,6),trunkMaterial,190);
  const crowns=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.72,2),crownMaterial,cold?380:570);
  const pods=new THREE.InstancedMesh(new THREE.SphereGeometry(.13,8,7),podMaterial,380);
  const dustPositions=new Float32Array(1500*3);for(let i=0;i<1500;i++){const a=random()*Math.PI*2,r=8+random()*95;const dust=surfacePoint(Math.cos(a)*r,-12+Math.sin(a)*r,seed,2+random()*15);dustPositions[i*3]=dust.x;dustPositions[i*3+1]=dust.y;dustPositions[i*3+2]=dust.z;}
  const dustGeometry=new THREE.BufferGeometry();dustGeometry.setAttribute("position",new THREE.BufferAttribute(dustPositions,3));
  const dustMaterial=new THREE.PointsMaterial({color:cold?"#b8e9f4":hot?"#ffd0a1":"#b9eadb",size:.075,transparent:true,opacity:.32,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true});
  const dummy=new THREE.Object3D(),colour=new THREE.Color();
  for(let i=0;i<84;i++){
   const a=i/84*Math.PI*2+(random()-.5)*.11,r=24+random()*12,h=8+Math.pow(random(),1.7)*(cold?28:hot?18:25),x=Math.cos(a)*r,z=Math.sin(a)*r;
   dummy.position.copy(surfacePoint(x,z,seed,h*.5));dummy.quaternion.copy(surfaceFrame(x,z));dummy.rotateY(random()*Math.PI);dummy.rotateX((random()-.5)*.12);dummy.scale.set(5+random()*12,h,4+random()*9);dummy.updateMatrix();ridges.setMatrixAt(i,dummy.matrix);
   colour.setHSL(cold?.56:hot?.98:.43,.12+random()*.12,.2+random()*.12);ridges.setColorAt(i,colour);
  }
  let crownIndex=0,podIndex=0;
  for(let i=0;i<190;i++){
   const a=random()*Math.PI*2,r=23+random()*72,x=Math.cos(a)*r,z=-18+Math.sin(a)*r;
   const height=cold?.8+random()*1.7:hot?1.1+random()*2.2:1.5+random()*3.2;
   dummy.position.copy(surfacePoint(x,z,seed)).addScaledVector(surfaceNormal(x,z),height*.48);dummy.quaternion.copy(surfaceFrame(x,z));dummy.rotateY(random()*Math.PI*2);dummy.scale.set(1,height,1);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
   const leaves=cold?2:3;
   for(let j=0;j<leaves;j++){
    const angle=j/leaves*Math.PI*2+random()*.3,leafHeight=height*(.45+random()*.22),leafScale=.62+random()*.5;
    dummy.position.copy(surfacePoint(x+Math.cos(angle)*.35,z+Math.sin(angle)*.35,seed,height*.55+leafHeight*.2));
    dummy.quaternion.copy(surfaceFrame(x+Math.cos(angle)*.35,z+Math.sin(angle)*.35));dummy.rotateY(angle);dummy.rotateX(Math.cos(angle)*.26);dummy.rotateZ(Math.sin(angle)*.26);
    dummy.scale.set(leafScale,leafHeight,leafScale*.72);dummy.updateMatrix();crowns.setMatrixAt(crownIndex,dummy.matrix);
    colour.setHSL(cold?.52+random()*.08:hot?.035+random()*.045:.34+random()*.12,.3+random()*.22,.35+random()*.2);crowns.setColorAt(crownIndex,colour);crownIndex++;
   }
   for(let j=0;j<2;j++){
    const angle=random()*Math.PI*2;
    dummy.position.copy(surfacePoint(x+Math.cos(angle)*.4,z+Math.sin(angle)*.4,seed,height*(.82+random()*.22)));dummy.quaternion.copy(surfaceFrame(x+Math.cos(angle)*.4,z+Math.sin(angle)*.4));dummy.scale.setScalar(.7+random()*.65);dummy.updateMatrix();pods.setMatrixAt(podIndex,dummy.matrix);podIndex++;
   }
  }
  for(const mesh of [ridges,trunks,crowns,pods]){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere()}
  const skyMaterial=new THREE.ShaderMaterial({
   uniforms:{uHorizon:{value:horizon},uZenith:{value:zenith}},
   vertexShader:"varying vec3 vDirection; void main(){vDirection=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
   fragmentShader:"uniform vec3 uHorizon;uniform vec3 uZenith;varying vec3 vDirection;void main(){float h=clamp(normalize(vDirection).y,0.0,1.0);float band=1.0-smoothstep(0.02,0.72,h);vec3 c=mix(uZenith,uHorizon,band);float glow=pow(1.0-abs(h-0.08),5.0)*0.12;c+=uHorizon*glow;gl_FragColor=vec4(c,1.0);}",
   side:THREE.BackSide,depthWrite:false,fog:false
  });
  return {ridges,trunks,crowns,pods,dustGeometry,dustMaterial,skyGeometry:new THREE.SphereGeometry(290,32,20),skyMaterial};
 },[seed,temperature]);
 useEffect(()=>()=>{for(const mesh of [world.ridges,world.trunks,world.crowns,world.pods]){mesh.geometry.dispose();(mesh.material as THREE.Material).dispose()}world.dustGeometry.dispose();world.dustMaterial.dispose();world.skyGeometry.dispose();world.skyMaterial.dispose()},[world]);
 useFrame((state,delta)=>{const position=world.dustGeometry.getAttribute("position") as THREE.BufferAttribute;const values=position.array as Float32Array;for(let i=0;i<values.length;i+=3){values[i+1]+=(.18+(i%7)*.025)*delta;values[i]+=Math.sin(state.clock.elapsedTime*.22+i*.013)*delta*.12;if(values[i+1]>19)values[i+1]=.35+(i%11)*.12;}position.needsUpdate=true});
 return <><mesh geometry={world.skyGeometry} material={world.skyMaterial} frustumCulled={false}/><primitive object={world.ridges}/><primitive object={world.trunks}/><primitive object={world.crowns}/><primitive object={world.pods}/><points geometry={world.dustGeometry} material={world.dustMaterial} frustumCulled={false}/></>;
}

function FaunaCreature({position,rotation,scale,tint,glow,index}:{position:THREE.Vector3;rotation:THREE.Quaternion;scale:number;tint:string;glow:string;index:number}){
 const body=useRef<THREE.Group>(null);
 useFrame(({clock})=>{if(body.current){body.current.position.y=.12+Math.sin(clock.elapsedTime*1.7+index)*.055;body.current.rotation.y=Math.sin(clock.elapsedTime*.55+index)*.12}});
 return <group position={position} quaternion={rotation} scale={scale}>
  <group ref={body}>
   <mesh position={[0,.58,0]} scale={[.42,.28,.7]} castShadow><sphereGeometry args={[1,24,18]}/><meshPhysicalMaterial color={tint} roughness={.34} metalness={.2} clearcoat={.7}/></mesh>
   <mesh position={[0,.61,-.58]} scale={[.29,.24,.3]} castShadow><sphereGeometry args={[1,22,16]}/><meshPhysicalMaterial color={tint} roughness={.28} metalness={.18}/></mesh>
   <mesh position={[0,.68,-.78]}><sphereGeometry args={[.12,16,12]}/><meshBasicMaterial color={glow}/></mesh>
   {[-1,1].map(side=><group key={side}>
    <mesh position={[side*.2,.75,-.82]}><sphereGeometry args={[.065,14,10]}/><meshBasicMaterial color={glow}/></mesh>
    <mesh position={[side*.32,.56,-.52]} rotation={[0,0,side*.4]}><capsuleGeometry args={[.035,.35,4,8]}/><meshStandardMaterial color={tint} roughness={.4}/></mesh>
    {[0,1,2].map(leg=><group key={leg} position={[side*.28,.43,.34-leg*.31]} rotation={[0,0,side*(.72+leg*.09)]}>
     <mesh position={[side*.22,-.13,0]} rotation={[0,0,-side*.75]}><capsuleGeometry args={[.055,.34,4,8]}/><meshStandardMaterial color={tint} roughness={.48}/></mesh>
     <mesh position={[side*.39,-.27,-.015]} rotation={[0,0,-side*.28]}><capsuleGeometry args={[.035,.25,4,8]}/><meshStandardMaterial color={tint} roughness={.5}/></mesh>
    </group>)}
   </group>)}
   <mesh position={[0,.86,.06]} scale={[.2,.12,.34]}><sphereGeometry args={[1,18,12]}/><meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={.55} roughness={.3}/></mesh>
   {[-.14,0,.14].map(x=><mesh key={x} position={[x,.96,.08]}><sphereGeometry args={[.045,10,8]}/><meshBasicMaterial color="#eaffff"/></mesh>)}
  </group>
 </group>;
}
function AlienFauna({seed,temperature}:{seed:number;temperature:number|null|undefined}){
 const creatures=useMemo(()=>{
  let state=(seed*104729+15485863)%2147483647;
  const random=()=>{state=(state*16807)%2147483647;return(state-1)/2147483646};
  return Array.from({length:11},(_,index)=>{
   const angle=random()*Math.PI*2,distance=18+random()*77,x=Math.cos(angle)*distance,z=-12+Math.sin(angle)*distance;
   const point=surfacePoint(x,z,seed,.16+random()*.12);
   return {index,position:point,rotation:surfaceFrame(x,z),scale:.62+random()*.58};
  });
 },[seed]);
 const cold=typeof temperature==="number"&&temperature<220,hot=typeof temperature==="number"&&temperature>450;
 const tint=cold?"#86aebc":hot?"#9b6556":"#668e78",glow=cold?"#9ceaff":hot?"#ffb16e":"#9cf2c8";
 return <>{creatures.map(creature=><FaunaCreature key={creature.index} {...creature} tint={tint} glow={glow}/>)}</>;
}


type PolyHavenAsset = { id: string; model: string; scale?: [number, number]; role?: string; instances?: number; biomes?: string[] };
function PolyHavenAssetModel({ asset, position, rotation, scale }: { asset: PolyHavenAsset; position: THREE.Vector3; rotation: THREE.Quaternion; scale: number }) {
 const { scene } = useGLTF(asset.model);
 const model = useMemo(() => {
  const clone = scene.clone(true);
  clone.traverse((object) => {
   if (object instanceof THREE.Mesh) {
    object.castShadow = true;
    object.receiveShadow = true;
   }
  });
  return clone;
 }, [scene]);
 return <group position={position} quaternion={rotation} scale={scale}><primitive object={model}/></group>;
}
function PolyHavenSurfaceAssets({ seed, temperature }: { seed: number; temperature?: number }) {
 const [assets, setAssets] = useState<PolyHavenAsset[]>([]);
 useEffect(() => {
  const controller = new AbortController();
  fetch("/assets/polyhaven/catalog.json", { signal: controller.signal })
   .then((response) => response.ok ? response.json() : [])
   .then((value: unknown) => { if (Array.isArray(value)) setAssets(value.filter((item): item is PolyHavenAsset => !!item && typeof item === "object" && typeof (item as PolyHavenAsset).id === "string" && typeof (item as PolyHavenAsset).model === "string")); })
   .catch(() => undefined);
  return () => controller.abort();
 }, []);
 const placements = useMemo(() => {
  let state = (seed * 65537 + 7919) % 2147483647;
  const random = () => { state = (state * 16807) % 2147483647; return (state - 1) / 2147483646; };
  const biome = typeof temperature !== "number" ? "temperate" : temperature < 220 ? "cold" : temperature > 500 ? "hot" : "temperate";
  return assets.flatMap((asset) => {
   if (asset.biomes?.length && !asset.biomes.includes(biome)) return [];
   const range = asset.scale ?? [0.7, 1.8];
   const count = THREE.MathUtils.clamp(Math.floor(asset.instances ?? 1), 1, 12);
   return Array.from({ length: count }, (_, instance) => {
    const angle = random() * Math.PI * 2;
    const distance = 7 + Math.sqrt(random()) * 42;
    const x = Math.cos(angle) * distance;
    const z = -8 + Math.sin(angle) * distance;
    const size = THREE.MathUtils.lerp(range[0], range[1], random());
    const roleScale = asset.role === "large-boulder" ? 0.8 : asset.role === "fallen-trunk" ? 0.42 : asset.role === "tree-stump" ? 0.48 : asset.role === "fern" ? 0.62 : asset.role === "shrub" ? 0.5 : asset.role === "canopy-tree" ? 0.72 : asset.role === "coastal-tree" ? 0.44 : 0.55;
    return { asset, position: surfacePoint(x, z, seed, 0.025), rotation: surfaceFrame(x, z).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), random() * Math.PI * 2)), scale: size * roleScale, key: asset.id + "-" + instance };
   });
  });
 }, [assets, seed, temperature]);
 return <><Html fullscreen>{placements.length > 0 && <div aria-label="3D asset attribution" style={{ position: "fixed", left: 14, bottom: 12, zIndex: 5, padding: "5px 9px", borderRadius: 8, background: "rgba(5,12,22,.58)", color: "rgba(220,237,248,.72)", fontSize: 10, letterSpacing: ".04em", pointerEvents: "none" }}>3D assets: Poly Haven · CC0</div>}</Html>{placements.map((item) => <PolyHavenAssetModel key={item.key} asset={item.asset} position={item.position} rotation={item.rotation} scale={item.scale}/>)}</>;
}

function PlanetSurface({planet,moveStick,lookStick,sprint,jetpack,language,onBoardShip}:{planet:Exoplanet;moveStick:MutableRefObject<StickInput>;lookStick:MutableRefObject<StickInput>;sprint:MutableRefObject<boolean>;jetpack:MutableRefObject<boolean>;language:"en"|"pt";onBoardShip:()=>void}){
 const camera=useThree(state=>state.camera),canvas=useThree(state=>state.gl.domElement),keys=useRef(new Set<string>()),astronaut=useRef<THREE.Group>(null),yaw=useRef(0),pitch=useRef(0),lookPointer=useRef<number|null>(null),lastPointer=useRef({x:0,y:0});
 const [nearbyObject,setNearbyObject]=useState<string|null>(null),[openedObject,setOpenedObject]=useState<string|null>(null),[recoveredItems,setRecoveredItems]=useState<string[]>([]),[nearbyShip,setNearbyShip]=useState(false),[jetpackFuel,setJetpackFuel]=useState(100);
 const [surfaceProgress,setSurfaceProgress]=useState<string[]>([]),[recoveredItemsReady,setRecoveredItemsReady]=useState(false),[surfaceProgressReady,setSurfaceProgressReady]=useState(false),[waypoint,setWaypoint]=useState<{id:string;distance:number;bearing:number}|null>(null);
 const [scannedObjects,setScannedObjects]=useState<string[]>([]),[scanProgressReady,setScanProgressReady]=useState(false);
 const [journalOpen,setJournalOpen]=useState(false);
 const discoveries=useExpeditionStore(state=>state.discoveries),recordDiscovery=useExpeditionStore(state=>state.recordDiscovery);
 const [knowledgeOpen,setKnowledgeOpen]=useState(false);
 const waypointClock=useRef(0),verticalVelocity=useRef(0),wasJetpackActive=useRef(false),fuelClock=useRef(0);
 const closeSurfacePanels=()=>{keys.current.clear();moveStick.current={x:0,y:0};lookStick.current={x:0,y:0};sprint.current=false;jetpack.current=false;lookPointer.current=null;setOpenedObject(null);setJournalOpen(false);setKnowledgeOpen(false)};
 useEffect(()=>{const onKeyDown=(event:KeyboardEvent)=>{if(event.key==="Escape"&&(openedObject||journalOpen||knowledgeOpen)){event.preventDefault();keys.current.clear();moveStick.current={x:0,y:0};lookStick.current={x:0,y:0};sprint.current=false;lookPointer.current=null;setOpenedObject(null);setJournalOpen(false);setKnowledgeOpen(false)}};window.addEventListener("keydown",onKeyDown);return()=>window.removeEventListener("keydown",onKeyDown)},[openedObject,journalOpen,knowledgeOpen,moveStick,lookStick,sprint]);
 const progressKey=`exo-surface-discoveries-v1:${planet.hostname??planet.pl_name}`;
 const recoveryKey=`exo-surface-samples-v1:${planet.hostname??planet.pl_name}`;
 const scanKey=`exo-surface-scans-v1:${planet.hostname??planet.pl_name}`;
 const leftLeg=useRef<THREE.Group>(null),rightLeg=useRef<THREE.Group>(null),leftArm=useRef<THREE.Group>(null),rightArm=useRef<THREE.Group>(null);
 const seed=useMemo(()=>Array.from(planet.pl_name).reduce((v,ch)=>(v*31+ch.charCodeAt(0))%1000003,17),[planet.pl_name]);
 const palette=useMemo(()=>typeof planet.pl_eqt==="number"&&planet.pl_eqt<220?["#203b55","#6d9db3","#b6d2d5","#e4eced"]:typeof planet.pl_eqt==="number"&&planet.pl_eqt>450?["#332b36","#65505a","#a36a4c","#d9a36e"]:["#263d45","#64715f","#9b8872","#d0c7b4"],[planet.pl_eqt]);
 const geometry=useMemo(()=>{const value=new THREE.SphereGeometry(SURFACE_RADIUS,512,256),p=value.attributes.position as THREE.BufferAttribute,colours:number[]=[];const [a,b,c,d]=palette,low=new THREE.Color(a),mid=new THREE.Color(b),high=new THREE.Color(c),peak=new THREE.Color(d);for(let i=0;i<p.count;i++){const normal=new THREE.Vector3().fromBufferAttribute(p,i).normalize(),h=surfaceGroundAt(normal,seed);p.setXYZ(i,normal.x*(SURFACE_RADIUS+h),normal.y*(SURFACE_RADIUS+h),normal.z*(SURFACE_RADIUS+h));const col=h<-.4?low.clone().lerp(mid,THREE.MathUtils.clamp((h+2)/2,0,1)):h<2?mid.clone().lerp(high,(h+.4)/2.4):high.clone().lerp(peak,THREE.MathUtils.clamp((h-2)/4,0,1));colours.push(col.r,col.g,col.b)}value.setAttribute("color",new THREE.Float32BufferAttribute(colours,3));value.computeVertexNormals();return value},[palette,seed]);
 const surfaceMaterial=useMemo(()=>createPlanetSurfaceMaterial(),[]);\n useEffect(()=>()=>{geometry.dispose();surfaceMaterial.dispose()},[geometry,surfaceMaterial]);
 useEffect(()=>{try{const saved=localStorage.getItem(progressKey);if(saved){const parsed:unknown=JSON.parse(saved);if(Array.isArray(parsed))setSurfaceProgress(parsed.filter((value):value is string=>typeof value==="string"))}}catch{/* Start with an empty expedition log. */}setSurfaceProgressReady(true);try{const saved=localStorage.getItem(recoveryKey);if(saved){const parsed:unknown=JSON.parse(saved);if(Array.isArray(parsed))setRecoveredItems(parsed.filter((value):value is string=>typeof value==="string"))}}catch{/* Keep the sample archive in memory. */}setRecoveredItemsReady(true);try{const saved=localStorage.getItem(scanKey);if(saved){const parsed:unknown=JSON.parse(saved);if(Array.isArray(parsed))setScannedObjects(parsed.filter((value):value is string=>typeof value==="string"))}}catch{/* Start with an empty scan log. */}setScanProgressReady(true)},[progressKey,recoveryKey,scanKey]);
 useEffect(()=>{if(!surfaceProgressReady)return;try{localStorage.setItem(progressKey,JSON.stringify(surfaceProgress))}catch{/* Keep discoveries for this session. */}},[progressKey,surfaceProgress,surfaceProgressReady]);
 useEffect(()=>{if(!recoveredItemsReady)return;try{localStorage.setItem(recoveryKey,JSON.stringify(recoveredItems))}catch{/* Keep samples for this session. */}},[recoveryKey,recoveredItems,recoveredItemsReady]);
 useEffect(()=>{if(!scanProgressReady)return;try{localStorage.setItem(scanKey,JSON.stringify(scannedObjects))}catch{/* Keep scans for this session. */}},[scanKey,scannedObjects,scanProgressReady]);
 const rocks=useMemo(()=>Array.from({length:78},(_,i)=>{const a=i*2.3999632297,r=7+(i%17)*4.1,x=Math.cos(a)*r,z=-12-Math.sin(a)*r*1.25;return{x,z,y:surfaceHeight(x,z,seed),scale:.35+(i%5)*.24,rotation:i*.71}}),[seed]);
 const surfaceObjects=useMemo(()=>[
  {id:"field-guide",kind:"placard",x:1.5,z:1.5,title:language==="pt"?"Placar planetário":"Planetary field guide"},
  {id:"research-probe",kind:"probe",x:13,z:-17,title:language==="pt"?"Sonda de investigação":"Research probe"},
  {id:"mineral-sample",kind:"mineral",x:-13,z:-34,title:language==="pt"?"Amostra mineral":"Mineral sample"},
  {id:"mission-capsule",kind:"capsule",x:22,z:-55,title:language==="pt"?"Cápsula de missão":"Mission capsule"}
 ],[language]);
 useEffect(()=>{const pressedKeys=keys.current;const spawn=surfacePoint(-16,14,seed,.05),spawnNormal=spawn.clone().normalize(),spawnForward=new THREE.Vector3(0,1,0).addScaledVector(spawnNormal,-spawnNormal.y).normalize();camera.position.copy(spawn).addScaledVector(spawnNormal,3).addScaledVector(spawnForward,-4.8);camera.up.copy(spawnNormal);camera.lookAt(spawn.clone().addScaledVector(spawnNormal,1.2));yaw.current=0;pitch.current=0;const down=(e:KeyboardEvent)=>{if(["KeyW","KeyA","KeyS","KeyD","KeyE","Space","ShiftLeft","ShiftRight"].includes(e.code)&&!(e.target instanceof HTMLElement&&(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable))){e.preventDefault();pressedKeys.add(e.code)}};const up=(e:KeyboardEvent)=>pressedKeys.delete(e.code),clear=()=>{pressedKeys.clear();lookPointer.current=null};const pointerDown=(e:PointerEvent)=>{if(e.pointerType!=="mouse"||e.button!==0)return;lookPointer.current=e.pointerId;lastPointer.current={x:e.clientX,y:e.clientY}};const pointerMove=(e:PointerEvent)=>{if(lookPointer.current!==e.pointerId)return;const dx=e.clientX-lastPointer.current.x,dy=e.clientY-lastPointer.current.y;lastPointer.current={x:e.clientX,y:e.clientY};yaw.current+=dx*.0045;pitch.current=THREE.MathUtils.clamp(pitch.current-dy*.0035,-.78,.78)};const pointerUp=(e:PointerEvent)=>{if(lookPointer.current===e.pointerId)lookPointer.current=null};canvas.addEventListener("pointerdown",pointerDown);window.addEventListener("pointermove",pointerMove);window.addEventListener("pointerup",pointerUp);window.addEventListener("pointercancel",pointerUp);window.addEventListener("keydown",down,{passive:false});window.addEventListener("keyup",up);window.addEventListener("blur",clear);return()=>{canvas.removeEventListener("pointerdown",pointerDown);window.removeEventListener("pointermove",pointerMove);window.removeEventListener("pointerup",pointerUp);window.removeEventListener("pointercancel",pointerUp);window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",clear);pressedKeys.clear();lookPointer.current=null}},[camera,canvas,seed]);
 useFrame((_,rawDelta)=>{const dt=Math.min(rawDelta,.05),input=keys.current;
  if(astronaut.current){const p=astronaut.current.position;const shipNearby=surfaceDistance(p,surfacePoint(6,14,seed))<5.5;setNearbyShip(current=>current===shipNearby?current:shipNearby);let closest:string|null=null,closestDistance=4.8,objective:typeof surfaceObjects[number]|null=null,objectiveDistance=Infinity;for(const item of surfaceObjects){const d=surfaceDistance(p,surfacePoint(item.x,item.z,seed));if(d<closestDistance){closest=item.id;closestDistance=d}if(!surfaceProgress.includes(item.id)&&d<objectiveDistance){objective=item;objectiveDistance=d}}setNearbyObject(current=>current===closest?current:closest);waypointClock.current+=dt;if(waypointClock.current>.22){waypointClock.current=0;if(objective){const radial=p.clone().normalize(),target=surfacePoint(objective.x,objective.z,seed),tangent=target.sub(p).projectOnPlane(radial).normalize(),north=new THREE.Vector3(0,1,0).addScaledVector(radial,-radial.y).normalize(),east=new THREE.Vector3().crossVectors(north,radial).normalize(),bearing=Math.atan2(tangent.dot(east),tangent.dot(north))-yaw.current;setWaypoint({id:objective.id,distance:objectiveDistance,bearing})}else setWaypoint(null)}if(!journalOpen&&!knowledgeOpen&&input.has("KeyE")&&closest){setOpenedObject(current=>current??closest)}}if(openedObject||journalOpen||knowledgeOpen){keys.current.clear();moveStick.current={x:0,y:0};lookStick.current={x:0,y:0};sprint.current=false;jetpack.current=false;return}
if(Math.abs(lookStick.current.x)+Math.abs(lookStick.current.y)>.001){yaw.current+=lookStick.current.x*dt*1.8;pitch.current=THREE.MathUtils.clamp(pitch.current-lookStick.current.y*dt*1.35,-.62,.62)}const radial=astronaut.current?.position.clone().normalize()??new THREE.Vector3(0,0,1);
const north=new THREE.Vector3(0,1,0).addScaledVector(radial,-radial.y);if(north.lengthSq()<.0001)north.set(0,0,-1).addScaledVector(radial,radial.z);north.normalize();
const east=new THREE.Vector3().crossVectors(north,radial).normalize();
const forward=north.clone().multiplyScalar(Math.cos(yaw.current)).addScaledVector(east,Math.sin(yaw.current)).normalize();
const right=new THREE.Vector3().crossVectors(forward,radial).normalize();
const view=forward.clone().multiplyScalar(Math.cos(pitch.current)).addScaledVector(radial,Math.sin(pitch.current)),move=new THREE.Vector3();if(input.has("KeyW"))move.add(forward);if(input.has("KeyS"))move.sub(forward);if(input.has("KeyD"))move.add(right);if(input.has("KeyA"))move.sub(right);move.addScaledVector(right,moveStick.current.x);move.addScaledVector(forward,-moveStick.current.y);const moving=move.lengthSq()>0,isSprinting=input.has("ShiftLeft")||input.has("ShiftRight")||sprint.current;if(moving){move.normalize().multiplyScalar((isSprinting?7:3.6)*dt);const tangent=move.clone().projectOnPlane(radial);if(tangent.lengthSq()>.000001){const axis=new THREE.Vector3().crossVectors(radial,tangent.normalize()).normalize();radial.applyAxisAngle(axis,move.length()/SURFACE_RADIUS).normalize()}}
if(astronaut.current){const p=astronaut.current,ground=surfaceGroundAt(radial,seed),jetpackActive=(input.has("Space")||jetpack.current)&&jetpackFuel>0;
if(jetpackActive){verticalVelocity.current=Math.min(verticalVelocity.current+18*dt,8);fuelClock.current+=dt;if(fuelClock.current>.2){fuelClock.current=0;setJetpackFuel(value=>Math.max(0,value-1.6))}}
else{verticalVelocity.current-=17*dt;if(wasJetpackActive.current&&p.position.length()<=SURFACE_RADIUS+ground+.08)verticalVelocity.current=Math.max(verticalVelocity.current,5.8);if(p.position.length()<=SURFACE_RADIUS+ground+.08&&verticalVelocity.current<0){verticalVelocity.current=0;fuelClock.current+=dt;if(fuelClock.current>.5){fuelClock.current=0;setJetpackFuel(value=>Math.min(100,value+2.2))}}}
wasJetpackActive.current=jetpackActive;const altitude=Math.max(0,p.position.length()-(SURFACE_RADIUS+ground)+verticalVelocity.current*dt);p.position.copy(radial).multiplyScalar(SURFACE_RADIUS+ground+altitude);
const coords=(()=>{const lat=Math.asin(THREE.MathUtils.clamp(radial.y,-1,1)),lon=Math.atan2(radial.x,radial.z);return{x:lon*SURFACE_RADIUS*Math.max(.2,Math.cos(lat)),z:lat*SURFACE_RADIUS}})();p.quaternion.copy(surfaceFrame(coords.x,coords.z));p.rotateY(-yaw.current);
const gait=moving?Math.sin(Date.now()*.012*(isSprinting?1.5:1))*.58:0;if(leftLeg.current)leftLeg.current.rotation.x=gait;if(rightLeg.current)rightLeg.current.rotation.x=-gait;if(leftArm.current)leftArm.current.rotation.x=-gait*.72;if(rightArm.current)rightArm.current.rotation.x=gait*.72;
const desired=p.position.clone().addScaledVector(radial,3.05).addScaledVector(forward,-7.2);camera.position.lerp(desired,1-Math.exp(-5.5*dt));camera.up.copy(radial);camera.lookAt(p.position.clone().addScaledVector(radial,1.35).addScaledVector(view,5))}});
 return <><Html fullscreen><div className="jetpack-status-hud" aria-label={language==="pt"?"Combustível do jetpack":"Jetpack fuel"}><span>JETPACK</span><strong>{Math.round(jetpackFuel)}%</strong><i><b style={{width:`${jetpackFuel}%`}}/></i></div></Html><color attach="background" args={["#070d18"]}/><fog attach="fog" args={["#0b1725",48,205]}/><ambientLight intensity={.24} color="#a8c6e8"/><hemisphereLight args={["#b9d9f3","#302d2b",.48]}/><directionalLight position={[-110,82,-145]} intensity={3.1} color="#fff0d6" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-near={1} shadow-camera-far={260} shadow-camera-left={-125} shadow-camera-right={125} shadow-camera-top={125} shadow-camera-bottom={-125} shadow-bias={-.00012}/><mesh position={[-26,24,-92]}><sphereGeometry args={[7,32,32]}/><meshBasicMaterial color={typeof planet.pl_eqt==="number"&&planet.pl_eqt<220?"#b6e4ff":typeof planet.pl_eqt==="number"&&planet.pl_eqt>450?"#ff9b72":"#ffd8a1"}/></mesh><Stars radius={190} depth={90} count={3000} factor={4} saturation={.25} fade speed={.12}/><SurfaceWorldEnvironment seed={seed} temperature={planet.pl_eqt}/><AlienFauna seed={seed} temperature={planet.pl_eqt}/><mesh geometry={geometry} receiveShadow castShadow material={surfaceMaterial}/><PlanetAtmosphere temperature={planet.pl_eqt}/><SurfaceGeology seed={seed}/><Suspense fallback={null}><PolyHavenSurfaceAssets seed={seed} temperature={planet.pl_eqt}/></Suspense>{rocks.map((rock,i)=><mesh key={i} position={surfacePoint(rock.x,rock.z,seed,rock.scale*.42).toArray()} quaternion={surfaceFrame(rock.x,rock.z).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.1,rock.rotation,.12)))} scale={[rock.scale*.8,rock.scale,rock.scale*.7]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color={i%3===0?"#8b806f":"#4e5e59"} roughness={1}/></mesh>)}
 {surfaceObjects.map(item=><group key={item.id} position={surfacePoint(item.x,item.z,seed).toArray()} quaternion={surfaceFrame(item.x,item.z)}>
  {item.kind==="placard"&&<><mesh position={[0,1.35,0]}><cylinderGeometry args={[.09,.12,2.7,10]}/><meshStandardMaterial color="#8798a7" metalness={.75} roughness={.35}/></mesh><mesh position={[0,2.35,0]}><boxGeometry args={[2.2,1.35,.16]}/><meshStandardMaterial color="#182e43" metalness={.48} roughness={.38}/></mesh><mesh position={[0,2.35,.095]}><boxGeometry args={[1.92,1.08,.025]}/><meshBasicMaterial color="#2a7894"/></mesh><mesh position={[0,2.65,.12]}><boxGeometry args={[1.25,.045,.02]}/><meshBasicMaterial color="#a8efff"/></mesh>{[-.12,-.34,-.56].map(y=><mesh key={y} position={[-.18,2.35+y,.12]}><boxGeometry args={[1.35,.025,.02]}/><meshBasicMaterial color="#8ac4d6"/></mesh>)}</>}
  {item.kind==="probe"&&<><mesh position={[0,.85,0]}><cylinderGeometry args={[.34,.42,1.35,12]}/><meshStandardMaterial color="#b5c7d4" metalness={.8} roughness={.28}/></mesh><mesh position={[0,1.58,0]}><sphereGeometry args={[.25,16,12]}/><meshStandardMaterial color="#59c8e8" metalness={.55} roughness={.18} emissive="#126080" emissiveIntensity={.5}/></mesh><mesh position={[0,2.15,0]}><cylinderGeometry args={[.025,.025,1.1,8]}/><meshStandardMaterial color="#9ab4c7" metalness={.8}/></mesh><mesh position={[-.8,.85,0]}><boxGeometry args={[.85,.08,.42]}/><meshStandardMaterial color="#4d7895" metalness={.6}/></mesh><mesh position={[.8,.85,0]}><boxGeometry args={[.85,.08,.42]}/><meshStandardMaterial color="#4d7895" metalness={.6}/></mesh></>}
  {item.kind==="mineral"&&<><mesh position={[-.24,.48,0]} rotation={[.1,.2,.08]}><octahedronGeometry args={[.58,0]}/><meshStandardMaterial color="#5ac4c6" metalness={.45} roughness={.24} emissive="#1c6670" emissiveIntensity={.38}/></mesh><mesh position={[.28,.35,.12]} rotation={[.2,.5,-.1]}><octahedronGeometry args={[.42,0]}/><meshStandardMaterial color="#a5e5d5" metalness={.35} roughness={.28}/></mesh><mesh position={[0,.78,-.1]}><octahedronGeometry args={[.28,0]}/><meshStandardMaterial color="#75d9e8" metalness={.4} roughness={.2}/></mesh></>}
  {item.kind==="capsule"&&<><mesh position={[0,.7,0]} rotation={[0,0,Math.PI/2]}><capsuleGeometry args={[.42,.85,5,12]}/><meshStandardMaterial color="#c0ccd5" metalness={.72} roughness={.3}/></mesh><mesh position={[0,.7,.48]}><sphereGeometry args={[.2,16,12]}/><meshStandardMaterial color="#65d9ee" emissive="#1c8199" emissiveIntensity={.6}/></mesh><mesh position={[-.72,.62,0]} rotation={[0,0,.2]}><boxGeometry args={[.9,.08,.36]}/><meshStandardMaterial color="#647f99" metalness={.62}/></mesh><mesh position={[.72,.62,0]} rotation={[0,0,-.2]}><boxGeometry args={[.9,.08,.36]}/><meshStandardMaterial color="#647f99" metalness={.62}/></mesh></>}
  <mesh position={[0,item.kind==="placard"?2.35:item.kind==="probe"?1.7:item.kind==="mineral"?.9:1.25,0]} onClick={e=>{e.stopPropagation();if(document.pointerLockElement)document.exitPointerLock();setOpenedObject(item.id)}}><sphereGeometry args={[item.kind==="placard"?1.15:.9,12,12]}/><meshBasicMaterial transparent opacity={0} depthWrite={false}/></mesh>
  <pointLight position={[0,1.6,0]} color={item.kind==="mineral"?"#71e6dc":"#6dcff0"} intensity={item.kind==="mineral"?1.3:.55} distance={5}/>
  {(nearbyObject===item.id||openedObject===item.id)&&<Html position={[0,item.kind==="placard"?3.25:2.55,0]} center distanceFactor={12} style={{pointerEvents:"none",whiteSpace:"nowrap"}}><span style={{padding:"5px 9px",border:"1px solid rgba(135,218,245,.35)",borderRadius:7,background:"rgba(4,14,26,.76)",color:"#dff7ff",fontSize:10,fontWeight:800,letterSpacing:".08em"}}>{item.title}{scannedObjects.includes(item.id)?" · ⌁":""}{item.kind==="mineral"&&recoveredItems.includes(item.id)?" · ✓":""}</span></Html>}
 </group>)}
 {nearbyShip&&<Html fullscreen><div className="surface-ship-action"><span className="surface-ship-status"><i/> {language==="pt"?"NAVE ODYSSEY · PRONTA":"ODYSSEY SHIP · READY"}</span><button type="button" onClick={()=>{keys.current.clear();moveStick.current={x:0,y:0};lookStick.current={x:0,y:0};sprint.current=false;onBoardShip()}}><span className="surface-ship-action-icon">↗</span><span>{language==="pt"?"ENTRAR NA NAVE":"BOARD SHIP"}</span></button></div></Html>}
 {<Html fullscreen><div style={{position:"absolute",top:"calc(12px + env(safe-area-inset-top))",left:12,right:12,display:"flex",justifyContent:"center",pointerEvents:"none"}}><div style={{display:"flex",alignItems:"center",gap:10,maxWidth:"min(520px,100%)",padding:"9px 13px",border:"1px solid rgba(135,218,245,.25)",borderRadius:13,background:"rgba(4,14,26,.82)",backdropFilter:"blur(12px)",color:"#e5f7ff",boxShadow:"0 8px 26px rgba(0,0,0,.24)"}}><span style={{display:"grid",placeItems:"center",width:32,height:32,borderRadius:10,background:"rgba(75,179,211,.14)",color:"#8feaff",fontSize:18,transform:waypoint?`rotate(${waypoint.bearing}rad)`:"none"}}>➤</span><span style={{display:"grid",gap:3,minWidth:0}}><strong style={{fontSize:10,letterSpacing:".08em"}}>{language==="pt"?"EXPEDIÇÃO":"EXPEDITION"} · {surfaceProgress.length}/4</strong><small style={{color:"#a8c4d5",fontSize:10}}>{waypoint?`${surfaceObjects.find(item=>item.id===waypoint.id)?.title} · ${waypoint.distance.toFixed(0)} ${language==="pt"?"unid.":"units"}`:(language==="pt"?"Todas as descobertas registadas":"All discoveries logged")} · {language==="pt"?"ANÁLISES":"SCANS"} {scannedObjects.length}/4</small></span><span style={{marginLeft:4,width:44,height:4,overflow:"hidden",borderRadius:9,background:"rgba(255,255,255,.12)"}}><i style={{display:"block",height:"100%",width:`${surfaceProgress.length/4*100}%`,background:"#78e2f5"}}/></span><button type="button" onClick={()=>setJournalOpen(true)} style={{pointerEvents:"auto",flex:"0 0 auto",minHeight:34,padding:"0 10px",border:"1px solid rgba(135,218,245,.3)",borderRadius:9,background:"rgba(80,160,194,.16)",color:"#dff7ff",fontSize:9,fontWeight:900,letterSpacing:".08em"}}>{language==="pt"?"DIÁRIO":"FIELD LOG"}</button><button type="button" onClick={()=>setKnowledgeOpen(true)} style={{pointerEvents:"auto",flex:"0 0 auto",minHeight:34,padding:"0 10px",border:"1px solid rgba(135,218,245,.3)",borderRadius:9,background:"rgba(80,160,194,.16)",color:"#dff7ff",fontSize:9,fontWeight:900,letterSpacing:".08em"}}>{language==="pt"?"CONHECIMENTO":"KNOWLEDGE"}</button></div></div></Html>}
 {knowledgeOpen&&<Html fullscreen><div className="surface-modal-backdrop" style={{position:"absolute",inset:0,zIndex:120,display:"grid",placeItems:"center",padding:16,background:"rgba(1,6,14,.78)",backdropFilter:"blur(10px)",pointerEvents:"auto"}}><section className="surface-modal-card" role="dialog" aria-modal="true" aria-label={language==="pt"?"Árvore de conhecimento":"Knowledge tree"} style={{width:"min(540px,100%)",maxHeight:"min(84dvh,720px)",overflowY:"auto",padding:20,border:"1px solid rgba(125,205,238,.32)",borderRadius:20,background:"linear-gradient(155deg,rgba(17,35,55,.99),rgba(4,12,25,.99))",boxShadow:"0 24px 90px rgba(0,0,0,.58)",color:"#e9f6ff"}}><header style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12}}><div><small style={{color:"#83d9ef",fontSize:9,fontWeight:900,letterSpacing:".16em"}}>ODYSSEY / KNOWLEDGE</small><h2 style={{margin:"5px 0 0",fontSize:22}}>{language==="pt"?"Árvore de conhecimento":"Knowledge tree"}</h2></div><button type="button" onClick={()=>setKnowledgeOpen(false)} aria-label={language==="pt"?"Fechar":"Close"} style={{width:38,height:38,border:"1px solid rgba(145,190,220,.25)",borderRadius:10,background:"rgba(255,255,255,.06)",color:"#e9f6ff",fontSize:20}}>×</button></header><p style={{color:"#91aec1",fontSize:11,lineHeight:1.6}}>{language==="pt"?"Capacidades desbloqueadas por descobertas científicas arquivadas. Sem moedas nem compras.":"Capabilities unlocked by archived scientific discoveries. No currency or purchases."}</p><div style={{display:"grid",gap:9}}>{[{title:language==="pt"?"Deteção por trânsito":"Transit detection",count:discoveries.filter(item=>/transit/i.test(item.discoverymethod??"")).length,goal:2,desc:language==="pt"?"Arquiva 2 planetas descobertos por trânsito.":"Archive 2 planets discovered by transit."},{title:language==="pt"?"Velocidade radial":"Radial velocity",count:discoveries.filter(item=>/radial velocity/i.test(item.discoverymethod??"")).length,goal:2,desc:language==="pt"?"Arquiva 2 planetas descobertos por velocidade radial.":"Archive 2 planets discovered by radial velocity."},{title:language==="pt"?"Mundos frios":"Cool worlds",count:discoveries.filter(item=>typeof item.equilibriumTemperature==="number"&&item.equilibriumTemperature<300).length,goal:3,desc:language==="pt"?"Arquiva 3 planetas com temperatura de equilíbrio inferior a 300 K.":"Archive 3 planets with equilibrium temperature below 300 K."},{title:language==="pt"?"Alcance interestelar":"Interstellar reach",count:discoveries.filter(item=>typeof item.distancePc==="number"&&item.distancePc>50).length,goal:5,desc:language==="pt"?"Arquiva 5 planetas a mais de 50 parsecs.":"Archive 5 planets more than 50 parsecs away."}].map(node=>{const done=node.count>=node.goal;return <div key={node.title} style={{padding:13,border:"1px solid "+(done?"rgba(108,226,207,.32)":"rgba(139,190,220,.16)"),borderRadius:12,background:done?"rgba(35,112,96,.12)":"rgba(255,255,255,.025)"}}><div style={{display:"flex",justifyContent:"space-between",gap:10}}><strong style={{fontSize:12}}>{node.title}</strong><span style={{color:done?"#8ce8d4":"#8ca9bd",fontSize:9,fontWeight:900}}>{done?(language==="pt"?"DESBLOQUEADO":"UNLOCKED"):`${Math.min(node.count,node.goal)}/${node.goal}`}</span></div><p style={{margin:"6px 0 9px",color:"#91aec1",fontSize:10,lineHeight:1.5}}>{node.desc}</p><div style={{height:4,borderRadius:8,background:"rgba(255,255,255,.1)",overflow:"hidden"}}><i style={{display:"block",height:"100%",width:`${Math.min(100,node.count/node.goal*100)}%`,background:done?"#78e2c7":"#78cfe8"}}/></div></div>})}</div><div style={{marginTop:14,padding:12,border:"1px solid rgba(139,190,220,.16)",borderRadius:11,color:"#9db9ca",fontSize:10,lineHeight:1.55}}>{language==="pt"?`Arquivo persistente · ${discoveries.length} mundos arquivados · Snapshot local NASA PSCompPars. Valores ausentes não são estimados.`:`Persistent archive · ${discoveries.length} worlds archived · Local NASA PSCompPars snapshot. Missing values are not estimated.`}</div></section></div></Html>} {journalOpen&&<Html fullscreen><div className="surface-modal-backdrop" style={{position:"absolute",inset:0,zIndex:110,display:"grid",placeItems:"center",padding:16,background:"rgba(1,6,14,.76)",backdropFilter:"blur(10px)",pointerEvents:"auto"}}><section className="surface-modal-card" role="dialog" aria-modal="true" aria-label={language==="pt"?"Diário de expedição":"Expedition field log"} style={{width:"min(480px,100%)",maxHeight:"min(82dvh,700px)",overflowY:"auto",padding:20,border:"1px solid rgba(125,205,238,.32)",borderRadius:20,background:"linear-gradient(155deg,rgba(17,35,55,.99),rgba(4,12,25,.99))",boxShadow:"0 24px 90px rgba(0,0,0,.58)",color:"#e9f6ff"}}><header className="surface-modal-header" style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,marginBottom:8}}><div><small style={{color:"#83d9ef",fontSize:9,fontWeight:900,letterSpacing:".16em"}}>ODYSSEY / {language==="pt"?"REGISTO CIENTÍFICO":"SCIENCE LOG"}</small><h2 style={{margin:"5px 0 0",fontSize:22,fontWeight:800}}>{language==="pt"?"Diário de expedição":"Expedition field log"}</h2></div><button type="button" className="surface-modal-close" onClick={closeSurfacePanels} aria-label={language==="pt"?"Fechar diário":"Close field log"} style={{width:36,height:36,border:"1px solid rgba(145,190,220,.25)",borderRadius:10,background:"rgba(255,255,255,.06)",color:"#e9f6ff",fontSize:20}}>×</button></header><p style={{margin:"0 0 16px",color:"#91aec1",fontSize:11}}>{planet.pl_name} · {planet.hostname??"—"}</p><div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8,marginBottom:16}}>{[[language==="pt"?"DESCOBERTAS":"DISCOVERIES",surfaceProgress.length],[language==="pt"?"ANÁLISES":"SCANS",scannedObjects.length],[language==="pt"?"AMOSTRAS":"SAMPLES",recoveredItems.length]].map(([label,value])=><div key={label} style={{padding:10,border:"1px solid rgba(139,190,220,.16)",borderRadius:11,background:"rgba(255,255,255,.035)"}}><small style={{display:"block",color:"#87abc3",fontSize:8,letterSpacing:".08em"}}>{label}</small><strong style={{display:"block",marginTop:5,fontSize:21}}>{value}</strong><small style={{color:"#829eb2",fontSize:8}}>{label===(language==="pt"?"AMOSTRAS":"SAMPLES")?"/ 1":"/ 4"}</small></div>)}</div><div style={{display:"grid",gap:8}}>{surfaceObjects.map(item=><div key={item.id} style={{display:"flex",alignItems:"center",gap:10,padding:11,border:"1px solid rgba(139,190,220,.14)",borderRadius:12,background:"rgba(255,255,255,.025)"}}><span style={{display:"grid",placeItems:"center",width:32,height:32,flex:"0 0 auto",borderRadius:9,background:scannedObjects.includes(item.id)?"rgba(73,178,151,.17)":"rgba(115,155,185,.1)",color:scannedObjects.includes(item.id)?"#8ce8d4":"#8ca9bd",fontSize:15}}>{scannedObjects.includes(item.id)?"✓":"⌁"}</span><span style={{display:"grid",gap:3,minWidth:0,flex:1}}><strong style={{fontSize:11}}>{item.title}</strong><small style={{color:"#91aec1",fontSize:9}}>{scannedObjects.includes(item.id)?(language==="pt"?"Análise concluída":"Scan complete"):(language==="pt"?"Pendente de análise":"Awaiting scan")} · {surfaceProgress.includes(item.id)?(language==="pt"?"Descoberta registada":"Discovery logged"):(language==="pt"?"Por descobrir":"Not yet discovered")}</small></span>{item.id==="mineral-sample"&&<small style={{color:recoveredItems.includes(item.id)?"#8ce8d4":"#829eb2",fontSize:8,fontWeight:900}}>{recoveredItems.includes(item.id)?(language==="pt"?"RECOLHIDA":"RECOVERED"):(language==="pt"?"NO LOCAL":"ON SITE")}</small>}</div>)}</div><div style={{marginTop:15,padding:12,border:"1px solid rgba(135,190,220,.16)",borderRadius:11,color:"#9db9ca",fontSize:10,lineHeight:1.55}}>{language==="pt"?"O diário é guardado neste dispositivo e neste navegador. Os elementos visuais do terreno e das amostras são ilustrativos; os dados científicos mantêm a sua origem no catálogo.":"This field log is saved on this device and browser. Terrain and sample visuals are illustrative; scientific data retain their catalogue provenance."}</div></section></div></Html>} {nearbyObject&&!openedObject&&<Html fullscreen><div style={{position:"absolute",left:0,right:0,bottom:"calc(150px + env(safe-area-inset-bottom))",display:"flex",justifyContent:"center",gap:8,pointerEvents:"none",padding:"0 10px"}}><button type="button" onClick={()=>setScannedObjects(items=>items.includes(nearbyObject)?items:[...items,nearbyObject])} disabled={scannedObjects.includes(nearbyObject)} style={{pointerEvents:"auto",padding:"13px 15px",border:"1px solid rgba(108,226,207,.5)",borderRadius:14,background:scannedObjects.includes(nearbyObject)?"rgba(29,91,78,.9)":"rgba(5,35,36,.94)",color:"#dffff6",fontSize:10,fontWeight:900,letterSpacing:".08em",boxShadow:"0 8px 32px rgba(0,0,0,.42)"}}>{scannedObjects.includes(nearbyObject)?(language==="pt"?"✓ ANALISADO":"✓ SCANNED"):(language==="pt"?"⌁ ANALISAR":"⌁ SCAN")}</button><button type="button" onClick={()=>{if(document.pointerLockElement)document.exitPointerLock();setOpenedObject(nearbyObject)}} style={{pointerEvents:"auto",padding:"13px 18px",border:"1px solid rgba(135,226,250,.55)",borderRadius:14,background:"rgba(5,24,39,.96)",color:"#e5faff",fontSize:11,fontWeight:900,letterSpacing:".1em",boxShadow:"0 8px 32px rgba(0,0,0,.42)"}}>{language==="pt"?"E · INTERAGIR":"E · INTERACT"}</button></div></Html>} {openedObject&&<Html fullscreen><div className="surface-modal-backdrop" style={{position:"absolute",inset:0,zIndex:100,display:"grid",placeItems:"center",padding:18,background:"rgba(1,6,14,.72)",backdropFilter:"blur(9px)",pointerEvents:"auto"}}><section className="surface-modal-card" role="dialog" aria-modal="true" style={{width:"min(440px,100%)",maxHeight:"min(82dvh,680px)",overflowY:"auto",padding:22,border:"1px solid rgba(125,205,238,.3)",borderRadius:20,background:"linear-gradient(155deg,rgba(17,35,55,.98),rgba(4,12,25,.99))",boxShadow:"0 24px 90px rgba(0,0,0,.55)",color:"#e9f6ff"}}><div className="surface-modal-header" style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,marginBottom:16}}><small style={{color:"#83d9ef",fontSize:9,fontWeight:900,letterSpacing:".16em"}}>ODYSSEY / {language==="pt"?"DESCOBERTA":"DISCOVERY"}</small><button type="button" className="surface-modal-close" onClick={closeSurfacePanels} aria-label={language==="pt"?"Fechar":"Close"} style={{width:36,height:36,border:"1px solid rgba(145,190,220,.25)",borderRadius:10,background:"rgba(255,255,255,.06)",color:"#e9f6ff",fontSize:20}}>×</button></div><h2 style={{margin:"0 0 10px",fontSize:24,fontWeight:750,letterSpacing:"-.03em"}}>{surfaceObjects.find(item=>item.id===openedObject)?.title}</h2>
  <p style={{margin:"0 0 14px",color:"#8fb9cc",fontSize:10,fontWeight:850,letterSpacing:".1em"}}>{surfaceProgress.includes(openedObject)?(language==="pt"?"DESCOBERTA REGISTADA":"DISCOVERY LOGGED"):(language==="pt"?"NOVO REGISTO DE EXPLORAÇÃO":"NEW EXPLORATION LOG")} · {surfaceProgress.length+ (surfaceProgress.includes(openedObject)?0:1)}/4</p>
  {scannedObjects.includes(openedObject)&&<div style={{margin:"0 0 14px",padding:12,border:"1px solid rgba(108,226,207,.24)",borderRadius:12,background:"rgba(35,112,96,.12)"}}><small style={{display:"block",marginBottom:5,color:"#8ce8d4",fontSize:9,fontWeight:900,letterSpacing:".12em"}}>{language==="pt"?"ANÁLISE DO SCANNER CONCLUÍDA":"SCANNER ANALYSIS COMPLETE"}</small><p style={{margin:0,color:"#c5e8e4",fontSize:11,lineHeight:1.55}}>{openedObject==="mineral-sample"?(language==="pt"?"Objeto visual analisado. Não existe informação confirmada sobre a composição mineral desta superfície.":"Visual object analysed. No confirmed information is available about this surface mineral composition."):openedObject==="field-guide"?(language==="pt"?"Registo do catálogo sincronizado. Os valores apresentados abaixo são dados do exoplaneta, não medições locais.":"Catalogue record synchronized. Values below describe the exoplanet, not local measurements."):openedObject==="research-probe"?(language==="pt"?"Registo de descoberta e proveniência científica identificado.":"Discovery record and scientific provenance identified."): (language==="pt"?"Registo da missão analisado. O terreno apresentado continua a ser uma representação procedural.":"Mission log analysed. The displayed terrain remains a procedural representation.")}</p></div>}
  {openedObject==="field-guide"&&<><p style={{color:"#b9cddd",lineHeight:1.65,fontSize:13}}>{language==="pt"?"Este é o registo científico do exoplaneta. Os valores abaixo vêm do catálogo e só aparecem quando existe um valor publicado.":"This is the scientific record for this exoplanet. Values below come from the catalogue and are shown only when published data are available."}</p><div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:9}}>{[[language==="pt"?"RAIO":"RADIUS",typeof planet.pl_rade==="number"?planet.pl_rade.toFixed(2)+" R⊕":null],[language==="pt"?"MASSA":"MASS",typeof planet.pl_bmasse==="number"?planet.pl_bmasse.toFixed(2)+" M⊕":null],[language==="pt"?"DENSIDADE":"DENSITY",typeof planet.pl_dens==="number"?planet.pl_dens.toFixed(2)+" g/cm³":null],[language==="pt"?"PERÍODO ORBITAL":"ORBITAL PERIOD",typeof planet.pl_orbper==="number"?planet.pl_orbper.toFixed(3)+(language==="pt"?" dias":" days"):null],[language==="pt"?"DISTÂNCIA À ESTRELA":"STAR DISTANCE",typeof planet.pl_orbsmax==="number"?planet.pl_orbsmax.toFixed(4)+" AU":null],[language==="pt"?"TEMPERATURA DE EQUILÍBRIO":"EQUILIBRIUM TEMP.",typeof planet.pl_eqt==="number"?Math.round(planet.pl_eqt)+" K":null],[language==="pt"?"IRRADIAÇÃO":"STELLAR FLUX",typeof planet.pl_insol==="number"?planet.pl_insol.toFixed(2)+" S⊕":null],[language==="pt"?"DISTÂNCIA À TERRA":"DISTANCE FROM EARTH",typeof planet.sy_dist==="number"?planet.sy_dist.toFixed(2)+" pc":null],[language==="pt"?"TEMPERATURA DA ESTRELA":"HOST STAR TEMP.",typeof planet.st_teff==="number"?Math.round(planet.st_teff)+" K":null],[language==="pt"?"PLANETAS NO SISTEMA":"PLANETS IN SYSTEM",typeof planet.sy_pnum==="number"?String(planet.sy_pnum):null]].map(([label,value])=><div key={label} style={{padding:11,minWidth:0,border:"1px solid rgba(139,190,220,.16)",borderRadius:12,background:"rgba(255,255,255,.035)"}}><small style={{display:"block",color:"#87abc3",fontSize:8,letterSpacing:".08em",lineHeight:1.4}}>{label}</small><strong style={{display:"block",marginTop:6,fontSize:16,overflowWrap:"anywhere"}}>{value??(language==="pt"?"Não disponível":"Not available")}</strong></div>)}</div><div style={{display:"grid",gap:7,marginTop:13,padding:12,border:"1px solid rgba(139,190,220,.16)",borderRadius:12,background:"rgba(255,255,255,.025)",fontSize:10,color:"#c4d9e6"}}><strong style={{color:"#8fe2f5",fontSize:9,letterSpacing:".12em"}}>{language==="pt"?"REGISTO DA DESCOBERTA":"DISCOVERY RECORD"}</strong><span>{language==="pt"?"Ano":"Year"}: {planet.disc_year??(language==="pt"?"Não disponível":"Not available")}</span><span>{language==="pt"?"Método":"Method"}: {planet.discoverymethod??(language==="pt"?"Não disponível":"Not available")}</span><span>{language==="pt"?"Observatório":"Facility"}: {planet.disc_facility??(language==="pt"?"Não disponível":"Not available")}</span><span>{language==="pt"?"Estrela hospedeira":"Host star"}: {planet.hostname??"—"}</span></div><div style={{marginTop:13,padding:12,border:"1px solid rgba(108,190,220,.2)",borderRadius:12,background:"rgba(31,91,117,.1)"}}><strong style={{display:"block",marginBottom:6,color:"#a6eafa",fontSize:9,letterSpacing:".1em"}}>{language==="pt"?"COMO LER ESTES DADOS":"HOW TO READ THESE DATA"}</strong><p style={{margin:0,color:"#a9c1d0",fontSize:10,lineHeight:1.65}}>{language==="pt"?"R⊕ e M⊕ comparam o planeta com a Terra; AU é a distância média à estrela; pc são parsecs; S⊕ compara a energia recebida com a da Terra. A temperatura de equilíbrio é uma estimativa, não uma temperatura medida no solo. Campos sem valor publicado aparecem como «Não disponível». O terreno 3D desta expedição é procedural e ilustrativo, não uma fotografia nem um mapa observado.":"R⊕ and M⊕ compare the planet with Earth; AU is mean distance from its star; pc means parsecs; S⊕ compares received stellar energy with Earth. Equilibrium temperature is an estimate, not a measured ground temperature. Fields without a published value are marked “Not available”. This expedition's 3D terrain is procedural and illustrative, not an observed photograph or map."}</p></div><a href={`https://exoplanetarchive.ipac.caltech.edu/overview/${encodeURIComponent(planet.pl_name)}`} target="_blank" rel="noreferrer" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8,minHeight:44,marginTop:12,padding:"0 12px",border:"1px solid rgba(135,218,245,.34)",borderRadius:11,background:"rgba(75,154,190,.12)",color:"#c8f2ff",fontSize:10,fontWeight:900,letterSpacing:".06em",textDecoration:"none"}}>{language==="pt"?"ABRIR REGISTO NO NASA EXOPLANET ARCHIVE ↗":"OPEN NASA EXOPLANET ARCHIVE RECORD ↗"}</a><button type="button" onClick={()=>recordDiscovery(planet)} disabled={discoveries.some(item=>item.planetName===planet.pl_name)} style={{width:"100%",minHeight:44,marginTop:12,border:"1px solid rgba(108,226,207,.35)",borderRadius:12,background:"rgba(35,112,96,.16)",color:"#cffff2",fontWeight:900,letterSpacing:".06em"}}>{discoveries.some(item=>item.planetName===planet.pl_name)?(language==="pt"?"✓ DESCOBERTA ARQUIVADA":"✓ DISCOVERY ARCHIVED"):(language==="pt"?"ARQUIVAR DESCOBERTA CIENTÍFICA":"ARCHIVE SCIENTIFIC DISCOVERY")}</button></>}
  {openedObject==="research-probe"&&<><p style={{color:"#b9cddd",lineHeight:1.65,fontSize:13}}>{language==="pt"?"Esta sonda contém o registo da descoberta do planeta e a sua proveniência científica.":"This probe stores the planet's discovery record and scientific provenance."}</p><div style={{display:"grid",gap:8,color:"#d9eaf4",fontSize:12}}><span>{language==="pt"?"Método":"Method"}: {planet.discoverymethod??"—"}</span><span>{language==="pt"?"Ano":"Year"}: {planet.disc_year??"—"}</span><span>{language==="pt"?"Observatório":"Facility"}: {planet.disc_facility??"—"}</span></div></>}
  {openedObject==="mineral-sample"&&<><p style={{color:"#b9cddd",lineHeight:1.65,fontSize:13}}>{language==="pt"?"Encontraste uma amostra mineral. A sua aparência é uma representação artística para a exploração — não é uma composição mineral medida neste planeta.":"You found a mineral sample. Its appearance is an artistic exploration asset, not a measured mineral composition from this planet."}</p><button type="button" disabled={recoveredItems.includes("mineral-sample")} onClick={()=>setRecoveredItems(items=>items.includes("mineral-sample")?items:[...items,"mineral-sample"])} style={{width:"100%",minHeight:46,marginTop:12,border:0,borderRadius:12,background:recoveredItems.includes("mineral-sample")?"rgba(87,166,135,.22)":"linear-gradient(100deg,#247d8c,#2866a0)",color:"#fff",fontWeight:900,letterSpacing:".08em"}}>{recoveredItems.includes("mineral-sample")?(language==="pt"?"AMOSTRA RECOLHIDA":"SAMPLE RECOVERED"):(language==="pt"?"RECOLHER AMOSTRA":"COLLECT SAMPLE")}</button></>}
  {openedObject==="mission-capsule"&&<><p style={{color:"#b9cddd",lineHeight:1.65,fontSize:13}}>{language==="pt"?"Encontraste uma cápsula de missão. O registo resume a exploração deste mundo e confirma que a superfície apresentada é procedural e ilustrativa.":"You found a mission capsule. Its log summarizes this world exploration and confirms that the displayed surface is procedural and illustrative."}</p><div style={{padding:12,border:"1px solid rgba(139,190,220,.16)",borderRadius:12,color:"#a9c5d6",fontSize:11,lineHeight:1.6}}>{language==="pt"?"REGISTO: ambiente gerado para exploração educativa. Não representa observações diretas da superfície.":"LOG: environment generated for educational exploration. It does not represent direct surface observations."}</div></>}
  <button type="button" onClick={()=>{setSurfaceProgress(items=>items.includes(openedObject)?items:[...items,openedObject]);closeSurfacePanels()}} style={{width:"100%",minHeight:44,marginTop:16,border:"1px solid rgba(132,207,232,.28)",borderRadius:12,background:"rgba(100,174,205,.12)",color:"#e4f7ff",fontWeight:850}}>{language==="pt"?"CONTINUAR A EXPLORAR":"RESUME EXPLORATION"}</button></section></div></Html>}
 <group position={surfacePoint(6,14,seed).toArray()} quaternion={surfaceFrame(6,14).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI))} scale={1.25}>
  <mesh position={[0,.42,0]} rotation={[Math.PI/2,0,0]} castShadow><capsuleGeometry args={[.48,1.55,7,16]}/><meshStandardMaterial color="#aebdca" metalness={.78} roughness={.26}/></mesh>
  <mesh position={[0,.58,-.34]} scale={[.37,.25,.5]}><sphereGeometry args={[1,24,16]}/><meshPhysicalMaterial color="#173e58" metalness={.68} roughness={.12} clearcoat={1} emissive="#1684aa" emissiveIntensity={.42}/></mesh>
  <mesh position={[0,.15,-1.05]} rotation={[Math.PI/2,0,0]}><coneGeometry args={[.48,.78,20]}/><meshStandardMaterial color="#dce8f1" metalness={.72} roughness={.22}/></mesh>
  <mesh position={[-1.28,.22,.12]} rotation={[0,0,-.04]}><boxGeometry args={[1.65,.13,.92]}/><meshStandardMaterial color="#637b94" metalness={.82} roughness={.3}/></mesh>
  <mesh position={[1.28,.22,.12]} rotation={[0,0,.04]}><boxGeometry args={[1.65,.13,.92]}/><meshStandardMaterial color="#637b94" metalness={.82} roughness={.3}/></mesh>
  {[-1,1].map(side=><group key={side} position={[side*.48,-.05,.72]}><mesh rotation={[0,0,-side*.12]}><cylinderGeometry args={[.035,.045,.58,10]}/><meshStandardMaterial color="#8197aa" metalness={.8}/></mesh><mesh position={[0,-.32,0]}><sphereGeometry args={[.12,12,10]}/><meshStandardMaterial color="#263b50" metalness={.5}/></mesh></group>)}
  <mesh position={[0,.36,1.05]}><cylinderGeometry args={[.25,.31,.2,16]}/><meshStandardMaterial color="#344e68" metalness={.8}/></mesh>
  <mesh position={[0,.36,1.2]}><sphereGeometry args={[.2,16,12]}/><meshBasicMaterial color="#65dfff"/></mesh>
  <pointLight position={[0,.4,1.5]} color="#62dfff" intensity={1.8} distance={5}/>
  <mesh position={[-1.96,.28,-.05]}><boxGeometry args={[.08,.12,.08]}/><meshBasicMaterial color="#65e6ff"/></mesh><mesh position={[1.96,.28,-.05]}><boxGeometry args={[.08,.12,.08]}/><meshBasicMaterial color="#65e6ff"/></mesh>
  </group>
 <group ref={astronaut} position={surfacePoint(-16,14,seed,.05).toArray()} quaternion={surfaceFrame(-16,14)}>
  <mesh position={[0,1.08,0]} castShadow><capsuleGeometry args={[.34,.66,8,16]}/><meshPhysicalMaterial color="#dce8ee" metalness={.24} roughness={.42} clearcoat={.38}/></mesh>
  <mesh position={[0,1.08,-.015]} scale={[.345,.42,.31]}><sphereGeometry args={[1,24,18]}/><meshStandardMaterial color="#edf3f5" roughness={.55}/></mesh>
  <mesh position={[0,2.02,0]} castShadow><sphereGeometry args={[.37,40,28]}/><meshPhysicalMaterial color="#e6edf0" metalness={.24} roughness={.24} clearcoat={1}/></mesh>
  <mesh position={[0,2.02,-.29]} scale={[.275,.205,.105]}><sphereGeometry args={[1,32,20]}/><meshPhysicalMaterial color="#082b43" metalness={.82} roughness={.09} clearcoat={1} emissive="#12678a" emissiveIntensity={.22}/></mesh>
  <mesh position={[0,2.02,-.382]} scale={[.19,.018,.012]}><sphereGeometry args={[1,20,12]}/><meshBasicMaterial color="#8beaff"/></mesh>
  <mesh position={[0,1.72,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.36,.055,12,40]}/><meshStandardMaterial color="#6e8494" metalness={.72} roughness={.28}/></mesh>
  <mesh position={[0,1.48,.39]} castShadow><boxGeometry args={[.62,.68,.34]}/><meshPhysicalMaterial color="#536d80" metalness={.62} roughness={.4}/></mesh>
  <mesh position={[0,1.52,-.205]}><boxGeometry args={[.34,.29,.045]}/><meshStandardMaterial color="#142f43" metalness={.68} roughness={.28}/></mesh>
  <mesh position={[0,1.55,-.234]}><boxGeometry args={[.25,.18,.012]}/><meshBasicMaterial color="#164d63"/></mesh>
  <mesh position={[-.075,1.58,-.245]}><boxGeometry args={[.035,.105,.012]}/><meshBasicMaterial color="#77eaff"/></mesh>
  <mesh position={[.015,1.58,-.245]}><boxGeometry args={[.035,.07,.012]}/><meshBasicMaterial color="#9ce9d2"/></mesh>
  <mesh position={[.1,1.58,-.245]}><boxGeometry args={[.035,.13,.012]}/><meshBasicMaterial color="#e6c68a"/></mesh>
  <mesh position={[0,1.27,-.23]}><boxGeometry args={[.28,.055,.025]}/><meshStandardMaterial color="#9eb4c1" metalness={.8}/></mesh>
  <mesh position={[-.47,1.55,0]}><sphereGeometry args={[.19,20,16]}/><meshStandardMaterial color="#aebfc8" metalness={.55} roughness={.38}/></mesh>
  <mesh position={[.47,1.55,0]}><sphereGeometry args={[.19,20,16]}/><meshStandardMaterial color="#aebfc8" metalness={.55} roughness={.38}/></mesh>
  <group ref={leftArm} position={[-.48,1.43,0]}>
   <mesh position={[0,-.27,0]} castShadow><capsuleGeometry args={[.115,.46,6,12]}/><meshPhysicalMaterial color="#d4e0e5" roughness={.48}/></mesh>
   <mesh position={[0,-.53,-.01]}><cylinderGeometry args={[.13,.12,.12,16]}/><meshStandardMaterial color="#607e91" metalness={.62}/></mesh>
   <mesh position={[0,-.68,-.015]}><sphereGeometry args={[.14,18,14]}/><meshStandardMaterial color="#243b4d" metalness={.45}/></mesh>
   {[-.075,0,.075].map(x=><mesh key={x} position={[x,-.76,-.07]}><capsuleGeometry args={[.027,.1,3,6]}/><meshStandardMaterial color="#b9cbd3" roughness={.55}/></mesh>)}
  </group>
  <group ref={rightArm} position={[.48,1.43,0]}>
   <mesh position={[0,-.27,0]} castShadow><capsuleGeometry args={[.115,.46,6,12]}/><meshPhysicalMaterial color="#d4e0e5" roughness={.48}/></mesh>
   <mesh position={[0,-.53,-.01]}><cylinderGeometry args={[.13,.12,.12,16]}/><meshStandardMaterial color="#607e91" metalness={.62}/></mesh>
   <mesh position={[0,-.68,-.015]}><sphereGeometry args={[.14,18,14]}/><meshStandardMaterial color="#243b4d" metalness={.45}/></mesh>
   {[-.075,0,.075].map(x=><mesh key={x} position={[x,-.76,-.07]}><capsuleGeometry args={[.027,.1,3,6]}/><meshStandardMaterial color="#b9cbd3" roughness={.55}/></mesh>)}
  </group>
  <group ref={leftLeg} position={[-.19,.67,0]}>
   <mesh position={[0,-.28,0]} castShadow><capsuleGeometry args={[.14,.48,6,12]}/><meshPhysicalMaterial color="#b8c8d0" roughness={.58}/></mesh>
   <mesh position={[0,-.54,0]}><cylinderGeometry args={[.145,.14,.12,16]}/><meshStandardMaterial color="#71899a" metalness={.52}/></mesh>
   <mesh position={[0,-.64,-.08]} castShadow><boxGeometry args={[.28,.16,.43]}/><meshStandardMaterial color="#263d50" metalness={.48} roughness={.5}/></mesh>
   <mesh position={[0,-.725,-.08]}><boxGeometry args={[.27,.035,.4]}/><meshStandardMaterial color="#101d2a" roughness={.9}/></mesh>
  </group>
  <group ref={rightLeg} position={[.19,.67,0]}>
   <mesh position={[0,-.28,0]} castShadow><capsuleGeometry args={[.14,.48,6,12]}/><meshPhysicalMaterial color="#b8c8d0" roughness={.58}/></mesh>
   <mesh position={[0,-.54,0]}><cylinderGeometry args={[.145,.14,.12,16]}/><meshStandardMaterial color="#71899a" metalness={.52}/></mesh>
   <mesh position={[0,-.64,-.08]} castShadow><boxGeometry args={[.28,.16,.43]}/><meshStandardMaterial color="#263d50" metalness={.48} roughness={.5}/></mesh>
   <mesh position={[0,-.725,-.08]}><boxGeometry args={[.27,.035,.4]}/><meshStandardMaterial color="#101d2a" roughness={.9}/></mesh>
  </group>
  <mesh position={[0,1.22,.55]} castShadow><boxGeometry args={[.72,.92,.3]}/><meshPhysicalMaterial color="#344e63" metalness={.68} roughness={.46}/></mesh>
  <mesh position={[0,1.68,.56]}><boxGeometry args={[.54,.12,.32]}/><meshStandardMaterial color="#8095a1" metalness={.72}/></mesh>
  <mesh position={[-.24,1.25,.72]}><boxGeometry args={[.12,.62,.08]}/><meshStandardMaterial color="#9eafba" metalness={.72}/></mesh>
  <mesh position={[.24,1.25,.72]}><boxGeometry args={[.12,.62,.08]}/><meshStandardMaterial color="#9eafba" metalness={.72}/></mesh>
  <mesh position={[0,1.02,.715]}><boxGeometry args={[.3,.25,.045]}/><meshStandardMaterial color="#182c3d" metalness={.7}/></mesh>
  <mesh position={[0,2.39,.02]}><cylinderGeometry args={[.025,.035,.24,10]}/><meshStandardMaterial color="#8197a7" metalness={.7}/></mesh>
  <mesh position={[0,2.52,.02]}><sphereGeometry args={[.065,12,10]}/><meshBasicMaterial color="#75eaff"/></mesh>
  {[-.57,.57].map(x=><group key={x}><mesh position={[x,1.82,0]}><sphereGeometry args={[.075,16,12]}/><meshBasicMaterial color="#78eaff"/></mesh><pointLight position={[x,1.82,0]} color="#62dfff" intensity={.24} distance={1.8}/></group>)}
  <mesh position={[0,.36,1.05]}><cylinderGeometry args={[.25,.31,.2,16]}/><meshStandardMaterial color="#344e68" metalness={.8}/></mesh>
  <mesh position={[0,.36,1.2]}><sphereGeometry args={[.2,16,12]}/><meshBasicMaterial color="#65dfff"/></mesh>
  <pointLight position={[0,.4,1.5]} color="#62dfff" intensity={1.8} distance={5}/>
 </group></>
}
export default function UniverseScene({planet,planets,visitedHosts,language,onSelect}:Props){
 const [mode,setMode]=useState<"galaxy"|"system"|"surface">("galaxy");
 const [sceneRevision,setSceneRevision]=useState(0);
 const [renderDpr,setRenderDpr]=useState(1.1);
 const [travelling,setTravelling]=useState(false);
 const [flightMode,setFlightMode]=useState(false);
 const [flightViewMode,setFlightViewMode]=useState<"chase"|"cockpit">("chase");
 const [pseudoFullscreen,setPseudoFullscreen]=useState(false);
 const [isFullscreen,setIsFullscreen]=useState(false);
 const [flightTelemetry,setFlightTelemetry]=useState<FlightTelemetry>({speed:0,verticalSpeed:0,boosting:false});
  const galaxyStick=useRef<StickInput>({x:0,y:0}),moveStick=useRef<StickInput>({x:0,y:0}),lookStick=useRef<StickInput>({x:0,y:0}),sprintStick=useRef(false),jetpackStick=useRef(false);
 const shellRef=useRef<HTMLDivElement>(null);
  const [destination,setDestination]=useState<{planet:Exoplanet;travel:()=>void}|null>(null);
 const [bridgeOpen,setBridgeOpen]=useState(false);
 const [surfaceHudOpen,setSurfaceHudOpen]=useState(false);
 const [focusedPlanet,setFocusedPlanet]=useState<Exoplanet|null>(null);
 const [system,setSystem]=useState<SystemPlanet[]>([]);const [auto,setAuto]=useState(true);const [orbits,setOrbits]=useState(true);const t=text[language];const latestPlanet=useRef(planet);
 useEffect(()=>{latestPlanet.current=planet},[planet]);
 useEffect(()=>{const sync=()=>{setIsFullscreen(Boolean(document.fullscreenElement));if(!document.fullscreenElement){setPseudoFullscreen(false);setFlightMode(false);try{screen.orientation.unlock()}catch{/* Orientation lock is not available in every browser. */}}else setPseudoFullscreen(false)};document.addEventListener("fullscreenchange",sync);return()=>document.removeEventListener("fullscreenchange",sync)},[]);
 const toggleSceneFullscreen=()=>{if(document.fullscreenElement===shellRef.current){void document.exitFullscreen().catch(()=>{});return}if(pseudoFullscreen){setPseudoFullscreen(false);return}const shell=shellRef.current;if(!shell)return;if(shell.requestFullscreen){void shell.requestFullscreen().then(()=>{if(window.matchMedia("(max-width: 760px)").matches){try{const orientation=screen.orientation as ScreenOrientation & {lock?:(value:string)=>Promise<void>};if(typeof orientation.lock==="function")void orientation.lock("landscape").catch(()=>{})}catch{/* Optional device orientation lock. */}}}).catch(()=>setPseudoFullscreen(true))}else setPseudoFullscreen(true)};
 const enterCockpit=()=>{setFlightMode(true);if(shellRef.current&&!document.fullscreenElement){void shellRef.current.requestFullscreen().then(()=>{if(window.matchMedia("(max-width: 760px)").matches){try{const orientation=screen.orientation as ScreenOrientation & {lock?:(value:string)=>Promise<void>};if(typeof orientation.lock==="function")void orientation.lock("landscape").catch(()=>{})}catch{/* The browser may not support orientation locking. */}}}).catch(()=>setFlightMode(false))}};
 const exitCockpit=()=>{setFlightMode(false);if(document.pointerLockElement)document.exitPointerLock();try{screen.orientation.unlock()}catch{/* Orientation lock is not available in every browser. */}if(document.fullscreenElement===shellRef.current)void document.exitFullscreen().catch(()=>{})};
 useEffect(()=>{const current=latestPlanet.current;if(!current?.hostname){setSystem([]);return}const controller=new AbortController();const fallback=[current];setSystem(fallback);
 fetch(`/api/system?host=${encodeURIComponent(current.hostname)}`,{signal:controller.signal}).then(async r=>{if(!r.ok)throw new Error("System lookup failed");return r.json()}).then((data:{planets?:SystemPlanet[]})=>{if(Array.isArray(data.planets)&&data.planets.length)setSystem(data.planets)}).catch((e:unknown)=>{if(e instanceof Error&&e.name!=="AbortError")setSystem(fallback)});
 return()=>controller.abort()},[planet?.hostname]);
 return (
  <div className={`universe-scene-shell${mode === "surface" ? " is-surface-exploration" : ""}${pseudoFullscreen ? " is-pseudo-fullscreen" : ""}`} ref={shellRef}>
   <Canvas shadows key={`${mode}-${sceneRevision}`} camera={mode === "galaxy" ? { position: [0, 5, 28], fov: 48 } : mode === "system" ? { position: [0, 3.2, 10.5], fov: 39 } : { position: [0, 2.2, 14], fov: 68 }} dpr={renderDpr} gl={{antialias:true,alpha:true,powerPreference:"high-performance",toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.12}}>
    <PerformanceMonitor flipflops={2} onDecline={() => setRenderDpr(1)} onIncline={() => setRenderDpr(1.2)} onFallback={() => setRenderDpr(1)}/>
    {mode === "galaxy"
     ? <GalaxyMap planets={planets} selected={planet} visitedHosts={visitedHosts} language={language} flightMode={flightMode} navigation={galaxyStick} onTravelStart={() => { setDestination(null); setTravelling(true); }} onDestinationSelect={(_next, travel) => { setDestination(null); travel(); }} onSelect={(next) => { onSelect?.(next); setFocusedPlanet(next); setTravelling(false); setMode("system"); }}/>
     : mode === "system" ? <Scene planet={planet} language={language} system={system} auto={auto} orbits={orbits} onSelect={planet ? (next)=>{const complete=planets.find(entry=>entry.pl_name===next.pl_name)??next;onSelect?.(complete);setFocusedPlanet(complete)} : undefined}/> : null}
    {mode === "galaxy" && flightMode && <FirstPersonFlight onTelemetry={setFlightTelemetry} moveStick={moveStick} lookStick={lookStick} sprint={sprintStick} viewMode={flightViewMode}/>}
    {mode === "surface" && focusedPlanet && <PlanetSurface planet={focusedPlanet} moveStick={moveStick} lookStick={lookStick} sprint={sprintStick} jetpack={jetpackStick} language={language} onBoardShip={()=>{setMode("galaxy");setFlightMode(true);setTravelling(false);setSceneRevision(value=>value+1)}}/>}
   </Canvas>
   {mode === "surface" && focusedPlanet && <><div className="touch-controls touch-controls-surface"><TouchStick side="left" label={language==="pt"?"Mover astronauta":"Move astronaut"} onChange={value=>{moveStick.current=value}}/><TouchStick side="right" label={language==="pt"?"Olhar em redor":"Look around"} onChange={value=>{lookStick.current=value}}/><TouchActionButton label={language==="pt"?"Correr":"Sprint"} onChange={value=>{sprintStick.current=value}}/><TouchActionButton label="Jetpack" onChange={value=>{jetpackStick.current=value}}/></div><aside className={surfaceHudOpen ? "planet-surface-hud is-open" : "planet-surface-hud"}><button type="button" className="surface-hud-toggle" onClick={()=>setSurfaceHudOpen(value=>!value)} aria-expanded={surfaceHudOpen}><span><small>ODYSSEY / {language==="pt"?"EXPLORAÇÃO À SUPERFÍCIE":"SURFACE EXPLORATION"}</small><strong>{focusedPlanet.pl_name}</strong></span>{surfaceHudOpen?<X size={15}/>:<Orbit size={15}/>}</button>{surfaceHudOpen&&<div className="surface-hud-details"><small>{language==="pt"?"Exploração procedural artística · superfície não observada":"Artistic procedural exploration · unobserved surface"}</small><small className="planet-surface-controls">{language==="pt"?"WASD mover · arrastar o rato para olhar · Shift correr":"WASD move · mouse look · Shift sprint"}</small></div>}</aside><button type="button" className="surface-return-orbit" onClick={()=>{if(document.pointerLockElement)document.exitPointerLock();setMode("system");setSceneRevision(value=>value+1)}}><Orbit size={16}/><span>{language==="pt"?"REGRESSAR À ÓRBITA":"RETURN TO ORBIT"}</span><kbd>ESC</kbd></button><div className="surface-avatar-hud"><span className="surface-avatar-dot"/><span>{language==="pt"?"MODO ASTRONAUTA · 3.ª PESSOA":"ASTRONAUT MODE · 3RD PERSON"}</span></div></>}
   <button type="button" className="scene-fullscreen-button" onClick={toggleSceneFullscreen} aria-label={pseudoFullscreen||isFullscreen?(language==="pt"?"Sair do ecrã inteiro":"Exit fullscreen"):(language==="pt"?"Ecrã inteiro":"Fullscreen")}><Maximize2 size={15}/><span>{pseudoFullscreen||isFullscreen?(language==="pt"?"SAIR":"EXIT"):(language==="pt"?"ECRÃ INTEIRO":"FULLSCREEN")}</span></button>
   {mode === "galaxy" && !flightMode && !travelling && <button type="button" className="cockpit-enter-button" onClick={enterCockpit}><Maximize2 size={14}/>{t.cockpit}</button>}
   {mode === "galaxy" && flightMode && <button type="button" className="flight-view-toggle" onClick={()=>setFlightViewMode(value=>value==="chase"?"cockpit":"chase")}><Eye size={14}/>{flightViewMode==="chase"?(language==="pt"?"VISTA DO COCKPIT":"COCKPIT VIEW"):(language==="pt"?"TERCEIRA PESSOA":"THIRD PERSON")}</button>}
    {mode === "galaxy" && flightMode && flightViewMode === "chase" && <div className="chase-flight-hud"><span>ODYSSEY / FLIGHT SYSTEMS</span><strong>{flightTelemetry.speed.toFixed(1)} <small>u/s</small></strong><i>{flightTelemetry.boosting?(language==="pt"?"PROPULSÃO MÁXIMA":"FULL THRUST"):(language==="pt"?"PROPULSÃO NOMINAL":"CRUISE THRUST")}</i><small>{language==="pt"?"WASD / Q E · ESPAÇO TRAVAR · SHIFT IMPULSO":"WASD / Q E · SPACE BRAKE · SHIFT BOOST"}</small><button type="button" onClick={exitCockpit}>{language==="pt"?"SAIR DO VOO":"EXIT FLIGHT"}</button></div>}
    {mode === "galaxy" && flightMode && <div className="touch-controls touch-controls-flight"><TouchStick side="left" label={language==="pt"?"Pilotar nave":"Pilot ship"} onChange={value=>{moveStick.current=value}}/><TouchStick side="right" label={language==="pt"?"Orientar nave":"Steer ship"} onChange={value=>{lookStick.current=value}}/><TouchActionButton label={language==="pt"?"Manter para acelerar":"Hold to boost"} onChange={value=>{sprintStick.current=value}}/></div>}
    {mode === "galaxy" && (flightMode || travelling) && (flightMode ? flightViewMode === "cockpit" : true) && <><div className="odyssey-cockpit-overlay" aria-hidden="true"><div className="cockpit-canopy-top"/><div className="cockpit-canopy-left"/><div className="cockpit-canopy-right"/><div className="cockpit-dashboard"><div className="cockpit-screen cockpit-screen-left"><small>TACTICAL SCAN</small><i/><i/><div className="cockpit-radar"><b/></div><em>SECTOR 04 · LIVE</em></div><div className="cockpit-screen cockpit-screen-main"><small>FLIGHT NAVIGATION</small><i/><b/><i/><em>ODYSSEY · NAV READY</em></div><div className="cockpit-screen cockpit-screen-right"><small>SHIP SYSTEMS</small><i/><i/><div className="cockpit-system-readouts"><span>VELOCITY <b>{flightTelemetry.speed.toFixed(1)} u/s</b></span><span>VERTICAL <b>{flightTelemetry.verticalSpeed >= 0 ? "+" : ""}{flightTelemetry.verticalSpeed.toFixed(1)}</b></span><span>THRUST <b>{flightTelemetry.boosting ? "BOOST" : "CRUISE"}</b></span></div><em>ALL SYSTEMS NOMINAL</em></div><div className="cockpit-flight-stick"><i/></div><div className="cockpit-dashboard-light"/></div></div><div className="cockpit-reticle" aria-hidden="true"><i/><b/></div><div className="cockpit-flight-hud"><span>ODYSSEY / {flightMode ? "MANUAL FLIGHT" : "AUTOPILOT"}</span><strong>{flightMode ? t.flightHint : (language === "pt" ? "A nave está a aproximar-se do mundo selecionado" : "The ship is approaching the selected world")}</strong><small>{flightMode ? t.lockHint : (language === "pt" ? "Aproximação automática · mantém a vista no planeta" : "Autopilot approach · keep your eyes on the planet")}</small></div>{flightMode && <button type="button" className="cockpit-exit-button" onClick={exitCockpit}><X size={14}/>{t.exitCockpit}</button>}</>}
   {mode === "galaxy" && destination && !travelling && !flightMode && <aside className="galaxy-destination-card" aria-live="polite"><div className="galaxy-destination-copy"><small>{t.destination}</small><strong>{destination.planet.hostname}</strong><span>{typeof destination.planet.sy_dist === "number" ? (destination.planet.sy_dist * 3.26156).toLocaleString(language === "pt" ? "pt-PT" : "en-US",{maximumFractionDigits:1}) + " ly" : (language === "pt" ? "Distância indisponível" : "Distance unavailable")}</span></div><button type="button" onClick={destination.travel}><Sparkles size={14}/>{t.travel}</button><button type="button" className="galaxy-destination-close" onClick={() => { setDestination(null); }} aria-label={language === "pt" ? "Cancelar destino" : "Clear destination"}><X size={15}/></button></aside>}
   {travelling && <div className="planet-approach-status" role="status" aria-live="polite"><span/><strong>{language === "pt" ? "APROXIMAÇÃO PLANETÁRIA" : "PLANETARY APPROACH"}</strong><small>{language === "pt" ? "Aproximação visual contínua" : "Continuous visual approach"}</small></div>}
   {mode !== "surface" && <button type="button" className={bridgeOpen ? "odyssey-bridge-trigger is-active" : "odyssey-bridge-trigger"} onClick={() => setBridgeOpen(value => !value)} aria-expanded={bridgeOpen} aria-controls="odyssey-bridge-panel"><Sparkles size={13}/><span>{language === "pt" ? "PONTE DE COMANDO" : "MISSION BRIDGE"}</span><i/></button>}
   {mode !== "surface" && bridgeOpen && <aside id="odyssey-bridge-panel" className="odyssey-bridge-panel" aria-label={language === "pt" ? "Ponte de comando" : "Mission bridge"}>
    <div className="odyssey-bridge-heading"><span><small>ODYSSEY / 01</small><strong>{language === "pt" ? "Ponte de comando" : "Mission bridge"}</strong></span><button type="button" onClick={() => setBridgeOpen(false)} aria-label={language === "pt" ? "Fechar ponte de comando" : "Close mission bridge"}><X size={15}/></button></div>
    <div className="odyssey-bridge-status"><i/><span>{language === "pt" ? "SISTEMAS OPERACIONAIS" : "ALL SYSTEMS NOMINAL"}</span></div>
    <div className="odyssey-bridge-target"><small>{language === "pt" ? "DESTINO ATUAL" : "CURRENT DESTINATION"}</small><strong>{planet?.hostname ?? (language === "pt" ? "Sem destino selecionado" : "No destination selected")}</strong></div>
    <div className="odyssey-bridge-metrics">
     <div><small>{language === "pt" ? "DISTÂNCIA" : "DISTANCE"}</small><strong>{typeof planet?.sy_dist === "number" ? (planet.sy_dist * 3.26156).toLocaleString(language === "pt" ? "pt-PT" : "en-US",{maximumFractionDigits:1}) + " ly" : "—"}</strong></div>
     <div><small>{language === "pt" ? "MUNDOS NO SISTEMA" : "WORLDS IN SYSTEM"}</small><strong>{planet?.hostname ? planets.filter(item => item.hostname === planet.hostname).length : "—"}</strong></div>
    </div>
    <div className="odyssey-bridge-footer"><span>{language === "pt" ? "FONTE: NASA EXOPLANET ARCHIVE" : "SOURCE: NASA EXOPLANET ARCHIVE"}</span><span>{planet ? (language === "pt" ? "ALVO IDENTIFICADO" : "TARGET LOCKED") : (language === "pt" ? "À ESPERA DE ALVO" : "AWAITING TARGET")}</span></div>
   </aside>}
   {mode === "galaxy" && <div className="odyssey-status"><span className="odyssey-status-light"/><span className="odyssey-status-name">ODYSSEY</span><span className="odyssey-status-divider"/><span className="odyssey-status-detail">{language === "pt" ? "NAVE DE EXPLORAÇÃO · NAVEGAÇÃO ONLINE" : "DEEP-SPACE VESSEL · NAV ONLINE"}</span></div>}
   <div className="scene-mode-switch" role="group" aria-label={language === "pt" ? "Modo de exploração" : "Exploration mode"}>
    <button type="button" className={mode === "galaxy" ? "is-active" : ""} onClick={() => {setFocusedPlanet(null);setMode("galaxy")}} aria-pressed={mode === "galaxy"}><Sparkles size={13}/>{t.galaxyMode}</button>
    <button type="button" className={mode !== "galaxy" ? "is-active" : ""} onClick={() => {setMode("system");}} aria-pressed={mode === "system"}><Orbit size={13}/>{t.systemMode}</button>
    <button type="button" className="scene-reset-button" onClick={() => {setFocusedPlanet(null);setSceneRevision(value => value + 1)}} disabled={travelling} aria-label={t.reset} title={t.reset}><RotateCcw size={13}/><span>{t.reset}</span></button>
   </div>
   {mode === "galaxy" && <div className="scene-fallback-note galaxy-map-note"><Sparkles size={13}/><span>{planets.length ? new Set(planets.filter(p => p.hostname && typeof p.ra === "number" && typeof p.dec === "number" && typeof p.sy_dist === "number").map(p => p.hostname)).size.toLocaleString(language === "pt" ? "pt-PT" : "en-US") + " " + t.mapped : t.referenceNote}<br/>{t.projection}</span></div>}
   {mode === "galaxy" && !flightMode && !travelling && <div className="touch-controls touch-controls-galaxy"><TouchStick label={language==="pt"?"Navegar pela galáxia":"Navigate the galaxy"} onChange={value=>{galaxyStick.current=value}}/></div>}
    {mode === "galaxy" && <div className="galaxy-controls-hint"><Orbit size={12}/><span>{t.mapControls}</span></div>}
   {mode === "galaxy" && <div className="galaxy-progress-legend"><span><i className="is-visited"/> {language === "pt" ? "Visitados" : "Visited"}</span><span><i/> {language === "pt" ? "Por explorar" : "Unexplored"}</span></div>}
   {mode === "system" && !planet && <div className="scene-fallback-note"><Sparkles size={13}/><span>{t.referenceNote}</span></div>}
   {mode === "system" && <div className="scene-system-dock">
    <div className="scene-dock-heading"><span><Sparkles size={12}/>{planet ? t.system : t.reference}</span><small>{system.length} {t.worlds}</small></div>
    <div className="scene-dock-planets">{system.map(item => <button type="button" key={item.pl_name} className={item.pl_name === planet?.pl_name ? "is-active" : ""} onClick={() => { if (planet) { const complete=planets.find(entry=>entry.pl_name===item.pl_name)??item as Exoplanet; onSelect?.(complete); setFocusedPlanet(complete); } }} disabled={!planet} title={typeof item.pl_rade === "number" && item.pl_rade > 0 ? `${item.pl_name} · ${item.pl_rade} R⊕` : `${item.pl_name} · ${t.noRadius}`} aria-pressed={item.pl_name === planet?.pl_name}><i style={{background:colour(item.pl_eqt,typeof item.pl_rade === "number" && item.pl_rade > 0)}}/><span>{item.pl_name}</span></button>)}</div>
    <p>{t.scale}</p>
   </div>}
   {mode === "system" && focusedPlanet && <aside className="planet-orbit-profile" aria-live="polite" aria-label={language==="pt"?"Ficha educativa do planeta":"Planet learning panel"}>
<div className="planet-profile-top"><span><Sparkles size={13}/>{language==="pt"?"DIÁRIO DE EXPLORAÇÃO":"EXPLORER FIELD NOTES"}</span><button type="button" onClick={()=>setFocusedPlanet(null)} aria-label={language==="pt"?"Fechar ficha":"Close planet panel"}><X size={16}/></button></div>
<div className="planet-profile-kicker">{language==="pt"?"PLANETA VISITADO":"PLANET VISITED"}</div>
<h3>{focusedPlanet.pl_name}</h3>
<p className="planet-profile-host">{language==="pt"?"Estrela hospedeira":"Host star"} · {focusedPlanet.hostname??"—"}</p>
<div className="planet-profile-stats">
<div><small>{language==="pt"?"RAIO":"RADIUS"}</small><strong>{typeof focusedPlanet.pl_rade==="number"?focusedPlanet.pl_rade.toLocaleString(language==="pt"?"pt-PT":"en-US",{maximumFractionDigits:2})+" R⊕":"—"}</strong><span>{language==="pt"?"Tamanho comparado com a Terra":"Size compared with Earth"}</span></div>
<div><small>{language==="pt"?"MASSA":"MASS"}</small><strong>{typeof focusedPlanet.pl_bmasse==="number"?focusedPlanet.pl_bmasse.toLocaleString(language==="pt"?"pt-PT":"en-US",{maximumFractionDigits:2})+" M⊕":"—"}</strong><span>{language==="pt"?"Massa comparada com a Terra":"Mass compared with Earth"}</span></div>
<div><small>{language==="pt"?"ANO ORBITAL":"ORBITAL PERIOD"}</small><strong>{typeof focusedPlanet.pl_orbper==="number"?focusedPlanet.pl_orbper.toLocaleString(language==="pt"?"pt-PT":"en-US",{maximumFractionDigits:2})+(language==="pt"?" dias":" days"):"—"}</strong><span>{language==="pt"?"Tempo para dar uma volta à estrela":"Time to orbit its star once"}</span></div>
<div><small>{language==="pt"?"DISTÂNCIA À ESTRELA":"STAR DISTANCE"}</small><strong>{typeof focusedPlanet.pl_orbsmax==="number"?focusedPlanet.pl_orbsmax.toLocaleString(language==="pt"?"pt-PT":"en-US",{maximumFractionDigits:3})+" AU":"—"}</strong><span>{language==="pt"?"1 AU é a distância Terra–Sol":"1 AU is the Earth–Sun distance"}</span></div>
<div><small>{language==="pt"?"TEMP. DE EQUILÍBRIO":"EQUILIBRIUM TEMP."}</small><strong>{typeof focusedPlanet.pl_eqt==="number"?Math.round(focusedPlanet.pl_eqt)+" K":"—"}</strong><span>{language==="pt"?"Estimativa térmica, não temperatura medida no solo":"Thermal estimate, not a measured ground temperature"}</span></div>
<div><small>{language==="pt"?"DENSIDADE":"DENSITY"}</small><strong>{typeof focusedPlanet.pl_dens==="number"?focusedPlanet.pl_dens.toLocaleString(language==="pt"?"pt-PT":"en-US",{maximumFractionDigits:2})+" g/cm³":"—"}</strong><span>{language==="pt"?"Massa por unidade de volume":"Mass per unit of volume"}</span></div>
</div>
{(focusedPlanet.discoverymethod||focusedPlanet.disc_year||focusedPlanet.disc_facility)&&<div className="planet-profile-discovery"><small>{language==="pt"?"DESCOBERTA":"DISCOVERY"}</small><strong>{focusedPlanet.discoverymethod??(language==="pt"?"Método não indicado":"Method not listed")}{focusedPlanet.disc_year?" · "+focusedPlanet.disc_year:""}</strong>{focusedPlanet.disc_facility&&<span>{focusedPlanet.disc_facility}</span>}</div>}
<div className="planet-profile-learning"><strong>{language==="pt"?"O QUE ESTAMOS A VER?":"WHAT ARE WE LOOKING AT?"}</strong><p>{language==="pt"?"Os valores são dados científicos do catálogo. R⊕ e M⊕ comparam o planeta com a Terra; AU mede distâncias dentro de sistemas planetários. Um traço significa que o valor não está disponível — não significa zero.":"These are scientific catalogue values. R⊕ and M⊕ compare the planet with Earth; AU measures distances within planetary systems. A dash means the value is unavailable, not zero."}</p></div>
<p className="planet-profile-note">{language==="pt"?"A forma, cor e textura 3D são artísticas: não são fotografias nem uma reconstrução confirmada da superfície.":"The 3D shape, colour and texture are artistic, not photographs or confirmed surface reconstructions."}</p>
</aside>}
   {mode === "system" && <button type="button" className="scene-back-galaxy" onClick={()=>{setMode("galaxy");setFocusedPlanet(null)}}><Orbit size={14}/><span>{language==="pt"?"REGRESSAR À GALÁXIA":"BACK TO GALAXY"}</span></button>}
   {mode === "system" && focusedPlanet && <button type="button" className="planet-surface-launch" onClick={()=>setMode("surface")}><Sparkles size={14}/><span>{language==="pt"?"EXPLORAR SUPERFÍCIE":"EXPLORE SURFACE"}</span><strong>↗</strong></button>}
   {mode === "system" && <div className="scene-controls" role="group" aria-label={language === "pt" ? "Controlos da cena 3D" : "3D scene controls"}>
    <button type="button" onClick={() => setAuto(v => !v)} aria-pressed={auto}>{auto ? <Pause size={14}/> : <Play size={14}/>}<span>{auto ? t.pause : t.auto}</span></button>
    <button type="button" onClick={() => setOrbits(v => !v)} aria-pressed={orbits}>{orbits ? <Eye size={14}/> : <EyeOff size={14}/>}<span>{orbits ? t.orbits : t.hidden}</span></button>
    <span className="scene-control-hint"><Orbit size={12}/>{t.drag}</span>
   </div>}
  </div>
 );
}
