import React,{useEffect,useRef,useState} from "react";
import{createRoot}from"react-dom/client";
import*as THREE from"three";
import{Glasses,Hand,Smartphone,Power,Info,RotateCcw,Maximize2}from"lucide-react";
import"./style.css";

function XRCanvas({mode,onStatus,onHands}){
 const mount=useRef(null),engine=useRef(null);
 useEffect(()=>{
  if(!mount.current)return;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x080d20);
  const camera=new THREE.PerspectiveCamera(72,1,.05,100);camera.position.set(0,1.6,4);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.setSize(mount.current.clientWidth,mount.current.clientHeight);
  renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType("local-floor");
  mount.current.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xb9caff,0x15162b,2));
  const point=new THREE.PointLight(0x587dff,45,20);point.position.set(0,3,1);scene.add(point);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(12,64),new THREE.MeshStandardMaterial({color:0x101a37,metalness:.2,roughness:.7}));
  floor.rotation.x=-Math.PI/2;floor.position.y=0;scene.add(floor);
  const grid=new THREE.GridHelper(20,40,0x4562bc,0x1e2c53);grid.position.y=.008;scene.add(grid);
  const orb=new THREE.Mesh(new THREE.TorusKnotGeometry(.7,.16,128,20),new THREE.MeshStandardMaterial({color:0x7d9dff,metalness:.6,roughness:.2,emissive:0x172b70}));
  orb.position.set(0,1.8,-2.5);scene.add(orb);
  const panels=[];
  for(let i=0;i<6;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(.55,.48,.06),new THREE.MeshStandardMaterial({color:[0x638dff,0xa27bff,0x55d6c1][i%3],metalness:.35,roughness:.3}));const a=i/6*Math.PI*2;m.position.set(Math.sin(a)*1.8,1.55+Math.cos(a)*.35,-2.7+Math.cos(a)*.2);scene.add(m);panels.push(m);}
  // Joint markers are placed from real WebXR hand joint poses during immersive sessions.
  const handDots=[];
  const dotGeo=new THREE.SphereGeometry(.018,8,8),dotMat=new THREE.MeshBasicMaterial({color:0x61f5d2});
  for(let h=0;h<2;h++){const arr=[];for(let j=0;j<25;j++){const d=new THREE.Mesh(dotGeo,dotMat);d.visible=false;scene.add(d);arr.push(d);}handDots.push(arr);}
  const state={renderer,scene,camera,handDots,session:null,mode,raf:0};engine.current=state;
  const resize=()=>{if(!mount.current)return;renderer.setSize(mount.current.clientWidth,mount.current.clientHeight);camera.aspect=mount.current.clientWidth/mount.current.clientHeight;camera.updateProjectionMatrix();};
  const observer=new ResizeObserver(resize);observer.observe(mount.current);
  const render=()=>{
    orb.rotation.y+=.004;orb.rotation.x+=.001;
    if(mode==="cardboard"&&!state.session){
      // Cardboard-style side-by-side stereo: two offset eye views in landscape.
      // Device orientation controls the shared head pose on supported mobile browsers.
      const w=renderer.domElement.width,h=renderer.domElement.height;
      renderer.setScissorTest(true);
      camera.aspect=(w/2)/h;camera.updateProjectionMatrix();
      camera.position.set(-.032,1.6,4);camera.lookAt(0,1.6,-2.5);
      renderer.setViewport(0,0,w/2,h);renderer.setScissor(0,0,w/2,h);renderer.render(scene,camera);
      camera.position.set(.032,1.6,4);camera.lookAt(0,1.6,-2.5);
      renderer.setViewport(w/2,0,w/2,h);renderer.setScissor(w/2,0,w/2,h);renderer.render(scene,camera);
      renderer.setScissorTest(false);
    }else if(!state.session){renderer.render(scene,camera);}
    state.raf=requestAnimationFrame(render);
  };render();
  return()=>{cancelAnimationFrame(state.raf);observer.disconnect();if(state.session)state.session.end().catch(()=>{});renderer.dispose();mount.current?.removeChild(renderer.domElement);};
 },[mode]);
 useEffect(()=>{
  if(mode!=="cardboard")return;
  let active=true;
  const handle=e=>{if(!active||!mount.current)return;const beta=THREE.MathUtils.degToRad(e.beta||0),gamma=THREE.MathUtils.degToRad(e.gamma||0);const s=engine.current;if(s&&!s.session){s.camera.rotation.order="YXZ";s.camera.rotation.set(beta-Math.PI/2, -gamma, 0);}};
  const request=async()=>{try{if(typeof DeviceOrientationEvent!=="undefined"&&typeof DeviceOrientationEvent.requestPermission==="function"){const p=await DeviceOrientationEvent.requestPermission();if(p!=="granted")throw new Error("Permesso sensori negato");}window.addEventListener("deviceorientation",handle,true);onStatus("Cardboard: sensori di orientamento attivi.");}catch(e){onStatus("Ruota il telefono in orizzontale e consenti i sensori: "+e.message);}};
  request();return()=>{active=false;window.removeEventListener("deviceorientation",handle,true);};
 },[mode]);
 const startVR=async()=>{
  const s=engine.current;if(!s)return;
  if(!navigator.xr){onStatus("WebXR non trovato: serve un browser e un dispositivo compatibili, con HTTPS.");return;}
  try{
   const supported=await navigator.xr.isSessionSupported("immersive-vr");
   if(!supported){onStatus("Il dispositivo non supporta una sessione WebXR immersive-vr.");return;}
   const session=await navigator.xr.requestSession("immersive-vr",{optionalFeatures:["local-floor","bounded-floor","hand-tracking"]});
   await s.renderer.xr.setSession(session);s.session=session;
   session.addEventListener("end",()=>{s.session=null;onStatus("Sessione WebXR terminata.");onHands(false);});
   onStatus("WebXR attivo. Se il visore supporta hand-tracking, le articolazioni delle mani saranno tracciate.");
   const jointNames=["wrist","thumb-metacarpal","thumb-phalanx-proximal","thumb-phalanx-distal","thumb-tip","index-finger-metacarpal","index-finger-phalanx-proximal","index-finger-phalanx-intermediate","index-finger-phalanx-distal","index-finger-tip","middle-finger-metacarpal","middle-finger-phalanx-proximal","middle-finger-phalanx-intermediate","middle-finger-phalanx-distal","middle-finger-tip","ring-finger-metacarpal","ring-finger-phalanx-proximal","ring-finger-phalanx-intermediate","ring-finger-phalanx-distal","ring-finger-tip","pinky-finger-metacarpal","pinky-finger-phalanx-proximal","pinky-finger-phalanx-intermediate","pinky-finger-phalanx-distal","pinky-finger-tip"];
   const refSpace=await session.requestReferenceSpace("local-floor").catch(()=>session.requestReferenceSpace("local"));
   const tick=(_,frame)=>{
    if(!frame||!s.session)return;
    let found=false;const inputs=frame.session.inputSources||[];
    inputs.forEach((source,index)=>{if(!source.hand)return;found=true;const target=s.handDots[index]||s.handDots[0];jointNames.forEach((name,j)=>{const joint=source.hand.get(name);const pose=joint&&frame.getJointPose(joint,refSpace);if(pose){target[j].visible=true;target[j].position.set(pose.transform.position.x,pose.transform.position.y,pose.transform.position.z);}else target[j].visible=false;});});
    onHands(found);
   };
   session.requestAnimationFrame(tick);
   session.addEventListener("inputsourceschange",()=>onStatus("Dispositivi di input VR aggiornati."));
   // Three.js drives the render loop; use session RAF for hand joint updates.
   const handLoop=(_,frame)=>{if(!frame||!s.session)return;tick(_,frame);s.session.requestAnimationFrame(handLoop);};
   session.requestAnimationFrame(handLoop);
  }catch(e){onStatus("Avvio WebXR non riuscito: "+(e?.message||"controlla permessi e compatibilità."));}
 };
 return <div className="viewport"><div className="three-host" ref={mount}/><div className="view-label">{mode==="cardboard"?"CARDBOARD • STEREO 2 OCCHI":"NOVA XR • 3D SPACE"}</div>{mode!=="cardboard"&&<button className="vr-launch" onClick={startVR}><Glasses size={17}/> ENTRA IN WEBXR</button>}</div>;
}

function App(){
 const[mode,setMode]=useState("home"),[status,setStatus]=useState("Sistema pronto"),[hands,setHands]=useState(false),[info,setInfo]=useState(true);
 const go=async m=>{setMode(m);if(m==="cardboard"){try{await document.documentElement.requestFullscreen?.();await screen.orientation?.lock?.("landscape");}catch{setStatus("Ruota il telefono manualmente in orizzontale.");}}else{try{await screen.orientation?.unlock?.();if(document.fullscreenElement)await document.exitFullscreen();}catch{}}};
 return <main className="app">{mode!=="home"&&<header><div className="brand"><b>N</b><span>NOVA<em>XR</em><small>SPATIAL EXPERIENCE</small></span></div><div className="ready"><i/> ONLINE</div><button className="info" onClick={()=>setInfo(!info)}><Info/></button></header>}
 {mode==="home"?<section className="xr-home">
  <div className="city-sky" aria-hidden="true"><div className="sun-glow"/><div className="cityline">{Array.from({length:24},(_,i)=><i key={i} style={{height:`${90+(i*47)%220}px`,width:`${22+(i*13)%30}px`,left:`${i*4.4}%`,animationDelay:`${i%5*.2}s`}}/>)}</div><div className="horizon"/></div>
  <div className="xr-topline"><div className="brand"><b>N</b><span>NOVA<em>XR</em><small>SPATIAL HOME</small></span></div><div className="ready"><i/> ONLINE</div></div>
  <div className="xr-panels">
   <section className="glass-panel library-panel"><div className="panel-top"><span>⌕　Cerca nella libreria</span><span>•••</span></div><h3>Scopri NovaXR</h3><div className="tile-grid"><button className="media-tile tile-violet" onClick={()=>setStatus("Libreria NovaXR selezionata")}> <b>ESPLORA</b><small>Mondi e ambienti</small></button><button className="media-tile tile-blue" onClick={()=>setStatus("Esperienze recenti")}> <b>RECENTI</b><small>Le tue esperienze</small></button><button className="media-tile tile-orange" onClick={()=>go("cardboard")}> <b>CARDBOARD</b><small>Avvia modalità VR</small></button><button className="media-tile tile-dark" onClick={()=>go("webxr")}> <b>WEBXR</b><small>Visore compatibile</small></button></div><h3 className="subheading">Applicazioni consigliate</h3><div className="mini-apps"><button onClick={()=>setStatus("Galleria selezionata")}>▧　Galleria</button><button onClick={()=>setStatus("Video selezionati")}>▶　Video</button></div></section>
   <section className="glass-panel featured-panel"><div className="panel-top"><span>NovaXR • In primo piano</span><span>⌂　☆　•••</span></div><div className="feature-hero"><span>IL TUO SPAZIO VIRTUALE</span><h2>Entra in<br/><em>NovaXR</em></h2><p>Esplora nuovi mondi in realtà virtuale.</p><button onClick={()=>go("cardboard")}>AVVIA ORA　↗</button></div><h3>Le tue esperienze</h3><div className="experience-row"><button className="experience exp-one" onClick={()=>go("cardboard")}>Mondi 3D</button><button className="experience exp-two" onClick={()=>go("webxr")}>Spazio XR</button><button className="experience exp-three" onClick={()=>setStatus("Oggetti interattivi: demo in preparazione")}>Oggetti</button><button className="experience exp-four" onClick={()=>setStatus("Impostazioni esperienze")}>Scopri</button></div></section>
   <section className="glass-panel apps-panel"><div className="panel-top"><span>⌕　Cerca</span><span>•••</span></div><h3>Applicazioni</h3><div className="app-buttons"><button className="app-button pink" onClick={()=>setStatus("Fotocamera: funzione in preparazione")}>▣<b>Fotocamera</b></button><button className="app-button purple" onClick={()=>setStatus("Libreria aperta")}>▤<b>Libreria</b></button><button className="app-button green" onClick={()=>setStatus("Impostazioni NovaXR")}>⚙<b>Impostazioni</b></button><button className="app-button teal" onClick={()=>setStatus("Connessione e dispositivi")}>⌁<b>Dispositivi</b></button></div><h3 className="subheading">Modalità VR</h3><button className="wide-action" onClick={()=>go("cardboard")}>◉　Avvia Cardboard 2014</button><button className="wide-action" onClick={()=>go("webxr")}>◇　Avvia WebXR</button></section>
  </div>
  <nav className="dock"><button onClick={()=>setStatus("Home NovaXR")}>⌂</button><button onClick={()=>setStatus("Libreria NovaXR")}>▦</button><button onClick={()=>go("cardboard")}>◉</button><button onClick={()=>setStatus("Fotocamera non disponibile in questa demo")}>▣</button><button onClick={()=>setStatus("Impostazioni NovaXR")}>⚙</button><button onClick={()=>go("webxr")}>◇</button></nav>
  <div className="home-status"><span className="status-dot"/>{status}</div>
 </section>
 :<><div className="toolbar"><button onClick={()=>go("home")}>← HOME</button><strong>{mode==="cardboard"?"CARDBOARD MODE":"WEBXR MODE"}</strong><button onClick={()=>go("home")}><Power size={16}/> EXIT</button></div><XRCanvas mode={mode} onStatus={setStatus} onHands={setHands}/></>}
 {mode!=="home"&&<footer><span className="status-dot"/>{status}<span className="hand-status">{hands?"✋ HANDS DETECTED":"HAND TRACKING: "+(mode==="webxr"?"WAITING FOR XR":"XR HEADSET REQUIRED")}</span></footer>}
 {info&&mode==="home"&&false&&<aside className="notice"><b>Compatibilità</b><p>Cardboard usa due viste affiancate e i sensori del telefono. Hand Tracking reale richiede un visore WebXR con controller/mani supportati; non è disponibile sul solo telefono.</p><button onClick={()=>setInfo(false)}>OK</button></aside>}
 </main>;
}
createRoot(document.getElementById("root")).render(<App/>);
