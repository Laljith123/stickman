import React,{useMemo,useEffect,useLayoutEffect,Suspense} from "react";
import {AbsoluteFill,Audio,Composition,registerRoot,staticFile,useCurrentFrame,interpolate} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useLoader,useThree} from "@react-three/fiber";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import * as T from "three";
import story from "./mosquito-story.json";
import assetList from "./asset-config.json";
const FPS=30, W=1080,H=1920;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const palette=["#a5c8da","#9cb5c4","#b4c2c9","#7a2937","#174650","#154d57","#507382","#253f55","#a7c4cd","#233f51"];
const labels=["THE STRANGEST INSPIRATION","NATURE'S MICRO-TOOLS","JAPAN • KANSAI UNIVERSITY","ONE SMOOTH NEEDLE","THREE KEY MOUTHPARTS","ALTERNATING MOVEMENT","BIOMIMICRY","ARTIFICIAL SKIN TEST","A PROMISING PROTOTYPE","NATURE IS AN ENGINEER"];
const drawActor=(c,kind,t,emotion,gesture)=>{
 c.clearRect(0,0,512,768);c.save();c.translate(256,0);
 const ink="#181b22";c.lineJoin="round";c.lineCap="round";
 const grad=(x,y,r,a,b)=>{const g=c.createRadialGradient(x-r*.32,y-r*.42,r*.08,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);return g};
 const shape=(fill,fn,sw=5)=>{c.beginPath();fn();c.fillStyle=fill;c.fill();c.strokeStyle=ink;c.lineWidth=sw;c.stroke()};
 const ellipse=(x,y,rx,ry,fill,sw=5)=>shape(fill,()=>c.ellipse(x,y,rx,ry,0,0,Math.PI*2),sw);
 const line=(pts,col,width)=>{c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.strokeStyle=ink;c.lineWidth=width+8;c.stroke();c.strokeStyle=col;c.lineWidth=width;c.stroke()};
 const skin=grad(0,200,180,"#fffdfa","#a3a5b0");
 const shirt=kind==="researcher"?"#d5dce1":"#466985";
 const sway=Math.sin(t*5)*4, crouch=emotion==="fear"?9:0;
 c.translate(0,sway+crouch);
 const step=Math.sin(t*5.2)*12;
 line([[-42,482],[-48+step,584],[-57+step,674]],"#343a48",49);
 line([[42,482],[46-step,583],[54-step,674]],"#343a48",49);
 ellipse(-66+step,688,52,22,grad(-65,680,54,"#586575","#161b22"));
 ellipse(66-step,688,52,22,grad(66,680,54,"#586575","#161b22"));
 const lift=gesture?Math.sin(t*3)*14:0;
 const lHand=emotion==="fear"?[-34,391]:[-143,477+lift];
 const rHand=gesture?[145,318+lift]:emotion==="fear"?[34,390]:[143,479-lift];
 line([[-82,339],[-119,406],lHand],shirt,38);ellipse(...lHand,23,26,skin);
 line([[82,339],[118,gesture?371:412],rHand],shirt,38);ellipse(...rHand,23,26,skin);
 shape(grad(0,390,180,kind==="researcher"?"#f4f5f4":"#668ca8",kind==="researcher"?"#a1a8b5":"#273f58"),()=>{c.moveTo(-88,310);c.quadraticCurveTo(0,282,88,310);c.lineTo(104,509);c.quadraticCurveTo(0,530,-104,509);c.closePath()});
 if(kind==="researcher"){
 shape("#b4c0ca",()=>{c.moveTo(-47,307);c.lineTo(0,394);c.lineTo(48,307);c.lineTo(60,359);c.lineTo(0,429);c.lineTo(-60,359);c.closePath()},3);
 shape("#26496b",()=>{c.moveTo(-12,312);c.lineTo(12,312);c.lineTo(9,385);c.lineTo(0,401);c.lineTo(-9,385);c.closePath()},3);
 c.strokeStyle="#6d7985";c.lineWidth=3;c.beginPath();c.moveTo(0,429);c.lineTo(0,516);c.stroke();c.strokeRect(36,411,36,26);
 }
 ellipse(0,294,30,29,skin);
 ellipse(0,181,128,125,skin,7);
 // hair is a single coherent silhouette, not separate floating geometry
 shape(grad(-20,87,140,"#4a403d","#17171d"),()=>{c.moveTo(-128,165);c.quadraticCurveTo(-154,63,-68,52);c.lineTo(-94,23);c.quadraticCurveTo(-18,29,12,48);c.lineTo(32,20);c.quadraticCurveTo(57,35,72,62);c.quadraticCurveTo(150,72,125,167);c.lineTo(89,127);c.lineTo(67,98);c.lineTo(18,126);c.lineTo(-32,94);c.lineTo(-75,128);c.closePath()},6);
 const blink=(t%3.7)>3.57;const eyeH=blink?3:emotion==="fear"?24:17;
 ellipse(-46,184,19,eyeH,"#fdfdfd",3);ellipse(46,184,19,eyeH,"#fdfdfd",3);
 ellipse(-43,184,8,blink?2:13,"#1c2029",1);ellipse(43,184,8,blink?2:13,"#1c2029",1);
 c.strokeStyle=ink;c.lineWidth=7;c.beginPath();c.moveTo(-66,emotion==="fear"?151:158);c.lineTo(-25,emotion==="fear"?139:151);c.moveTo(26,emotion==="fear"?139:151);c.lineTo(67,emotion==="fear"?151:158);c.stroke();
 if(kind==="researcher"){c.lineWidth=7;c.strokeRect(-77,164,62,44);c.strokeRect(15,164,62,44);c.beginPath();c.moveTo(-15,180);c.lineTo(15,180);c.stroke();}
 if(emotion==="fear")ellipse(0,243,23,28,"#492e35",4);
 else {const talk=Math.sin(t*17)>.15;shape("#3a252d",()=>{c.moveTo(-30,235);c.quadraticCurveTo(0,250,30,235);c.quadraticCurveTo(0,talk?284:259,-30,235)},4)}
 if(emotion==="fear"){ellipse(101,213,8,17,"#73c9f0",2);}
 c.restore();
};
const Actor=({kind="researcher",position=[0,0,0],emotion="smile",gesture=false,scale=1,local})=>{
 const {camera}=useThree();const canvas=useMemo(()=>{const c=document.createElement("canvas");c.width=512;c.height=768;return c},[]);
 const tex=useMemo(()=>{const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;return t},[canvas]);
 drawActor(canvas.getContext("2d"),kind,local/30,emotion,gesture);tex.needsUpdate=true;
 useEffect(()=>()=>tex.dispose(),[tex]);
 return <group position={position}><mesh rotation={[-Math.PI/2,0,0]} position={[0,.013,0]}><circleGeometry args={[.48*scale,40]}/><meshBasicMaterial color="#14212a" transparent opacity={.23} depthWrite={false}/></mesh><mesh quaternion={camera.quaternion} position={[0,1.18*scale,0]}><planeGeometry args={[1.65*scale,2.48*scale]}/><meshBasicMaterial map={tex} transparent alphaTest={.02} depthWrite={false} toneMapped={false}/></mesh></group>;
};
const Box=({p,s,color,metal=0,rough=.65})=><mesh position={p} castShadow receiveShadow><boxGeometry args={s}/><meshStandardMaterial color={color} metalness={metal} roughness={rough}/></mesh>;
const Tube=({p,r=.1,h=1,color="#bec9d2",metal=.5,rotation=[0,0,0]})=><mesh position={p} rotation={rotation}><cylinderGeometry args={[r,r,h,24]}/><meshStandardMaterial color={color} metalness={metal} roughness={.28}/></mesh>;
const Asset=({role,p=[0,0,0],size=1,rotation=[0,0,0]})=>{
 const gltf=useLoader(GLTFLoader,staticFile(role+".glb"));
 const o=useMemo(()=>{const obj=gltf.scene.clone(true);obj.updateMatrixWorld(true);const box=new T.Box3().setFromObject(obj);const b=box.getSize(new T.Vector3());return {obj,scale:size/Math.max(b.x,b.y,b.z),center:box.getCenter(new T.Vector3()),bottom:box.min.y}},[gltf,size]);
 return <group position={p} rotation={rotation}><group scale={o.scale}><group position={[-o.center.x,-o.bottom,-o.center.z]}><primitive object={o.obj}/></group></group></group>;
};
const has=role=>assetList.some(a=>a.role===role);
const Needle=({p=[0,0,0],len=1.7,r=.07,jagged=false,steel="#c2d4e2"})=><group position={p}>
 <Tube p={[0,len/2,0]} r={r} h={len} color={steel}/>
 <mesh position={[0,-.19,0]} rotation={[Math.PI,0,0]}><coneGeometry args={[r,.38,24]}/><meshStandardMaterial color={steel} metalness={.85} roughness={.24}/></mesh>
 {jagged&&Array.from({length:7},(_,i)=><mesh key={i} position={[r*.7,.12+i*.12,0]} rotation={[0,0,-Math.PI/2]}><coneGeometry args={[.085,.17,3]}/><meshStandardMaterial color="#b0c5d1" metalness={.7} roughness={.24}/></mesh>)}
 </group>;
const Syringe=({p=[0,0,0],angle=0})=><group position={p} rotation={[0,0,angle]}><Tube p={[0,.65,0]} r={.24} h={1.3} color="#ccdfeb" metal={.1}/><Tube p={[0,1.49,0]} r={.09} h={.5} color="#e4ecf0"/><Tube p={[0,1.76,0]} r={.3} h={.1} color="#237d92"/><Needle p={[0,-.8,0]} len={.83} r={.025}/>{Array.from({length:6},(_,i)=><Box key={i} p={[.19,.3+i*.15,.15]} s={[.11,.024,.025]} color="#253f55"/>)}</group>;
const Bug=({p=[0,0,0],t=0,size=1})=><group position={p} scale={size} rotation={[0,Math.sin(t*2)*.2,0]}>
 {has("mosquito")?<Asset role="mosquito" size={1.8}/>:<><mesh position={[0,.55,0]} scale={[.35,.33,.7]}><sphereGeometry args={[1,24,20]}/><meshStandardMaterial color="#422c2d"/></mesh><mesh position={[0,.62,-.62]}><sphereGeometry args={[.28,24,20]}/><meshStandardMaterial color="#24262b"/></mesh><group position={[0,.62,-.8]} rotation={[Math.PI/2,0,0]}><Needle len={.75} r={.045}/></group>{[-1,1].map(k=><group key={k} rotation={[0,0,k*(.3+Math.sin(t*30)*.4)]}><mesh position={[k*.55,.65,0]} scale={[.65,.035,.38]}><sphereGeometry args={[1,20,16]}/><meshStandardMaterial color="#c6e1ed" transparent opacity={.75}/></mesh></group>)}</>}
 </group>;
const Lab=({t,scene})=><>
 <Box p={[0,-.1,0]} s={[18,.2,18]} color="#7f959f"/>
 <Box p={[0,3.3,-4.4]} s={[18,6.6,.25]} color="#95aeb7"/>
 <Box p={[-5.6,3.3,0]} s={[.25,6.6,9]} color="#8fa4af"/>
 {[-3,0,3].map(x=><group key={x}><Box p={[x,3.85,-4.23]} s={[2.6,2.1,.13]} color="#d4e4e9"/><Box p={[x,3.85,-4.13]} s={[2.38,1.9,.08]} color="#6b9ab1" metal={.12}/><Box p={[x,3.85,-4.02]} s={[.06,1.9,.08]} color="#b8d1d9"/><Box p={[x,3.85,-4.01]} s={[2.38,.06,.08]} color="#b8d1d9"/></group>)}
 <Box p={[0,1.02,-2.4]} s={[7.9,.2,1.4]} color="#d8e1e1"/>
 {[-2.7,0,2.7].map(x=><group key={x}><Box p={[x,.47,-2.4]} s={[2.5,.9,1.25]} color="#435a65"/><Box p={[x,.65,-1.74]} s={[.7,.045,.07]} color="#b1c4cb" metal={.6}/></group>)}
 {has("microscope")?<Asset role="microscope" p={[.9,1.13,-2.2]} size={1.6}/>:<group position={[.9,1.13,-2.2]}><Box p={[0,.1,0]} s={[.8,.2,.65]} color="#a7b8c0"/><Tube p={[0,.65,0]} r={.19} h={1.05} color="#384e5d"/></group>}
 {has("syringe")&&<Asset role="syringe" p={[-1.7,1.13,-2.2]} size={1.1}/>}
 {Array.from({length:8},(_,i)=><group key={i} position={[-2.9+i*.16,1.38,-2.25]}><Tube p={[0,0,0]} r={.065} h={.5} color={i%2?"#4eacc7":"#d4e3e8"} metal={.05}/><Tube p={[0,.27,0]} r={.072} h={.06} color="#263f54"/></group>)}
 {scene===0&&<><Box p={[1.15,.62,.28]} s={[1.6,.23,.7]} color="#c7d9df"/><Box p={[1.15,.26,.28]} s={[.5,.55,.5]} color="#5a7180"/></>}
 </>;
const Skin=({p=[0,0,0],dent=0})=><group position={p}>
 <Box p={[0,-.42,0]} s={[4.1,.65,2.7]} color="#a74d5a"/>
 <Box p={[0,-.05,0]} s={[4.1,.22,2.7]} color="#eeb0a2"/>
 <Box p={[0,.10-dent*.05,0]} s={[4.1,.10,2.7]} color="#f4cbaf"/>
 {Array.from({length:15},(_,i)=><mesh key={i} position={[-1.85+(i%5)*.89,-.23,-.8+Math.floor(i/5)*.8]}><sphereGeometry args={[.16,12,10]}/><meshStandardMaterial color={i%2?"#d8797a":"#cc6270"}/></mesh>)}
 </group>;
const Macro=({scene,t,half})=>{
 const q=ease(t/5.2),v=Math.sin(t*13);
 if(scene===3)return <><Skin dent={q}/><Needle p={[0,1.7-1.55*q,0]} r={.18} len={1.8}/><mesh position={[0,.17,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.3+q*.2,.35+q*.2,48]}/><meshBasicMaterial color="#ff9b72" transparent opacity={q*.7} side={T.DoubleSide}/></mesh></>;
 if(scene===4)return <><Bug p={[0,-.35,-.85]} t={t} size={1.2}/><group position={[0,.6,.5]}>{[-1,0,1].map((k,i)=><Needle key={k} p={[k*(.32+q*.55),.12*Math.sin(i+t),0]} len={1.8} r={.11} jagged={k!==0}/>)}</group></>;
 if(scene===5)return <><Skin/><group position={[0,1.3-1.35*q,0]}>{[-1,0,1].map(k=><Needle key={k} p={[k*.21,k===0?.10:Math.sin(t*13+k*1.57)*.15,0]} len={1.65} r={.085} jagged={k!==0}/>)}</group></>;
 if(scene===6)return <><Box p={[0,-.3,0]} s={[3.9,.36,2.4]} color="#3b5362" metal={.35}/><Box p={[0,-.07,0]} s={[2.2,.12,1.4]} color="#acc3d3" metal={.8}/>{[-1,0,1].map(k=><Needle key={k} p={[k*(.35+q*.15),.1,0]} r={.09} len={1.5} jagged={k!==0}/>)}<mesh position={[Math.sin(t*2)*1.2,.15,.45]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.15,32]}/><meshBasicMaterial color="#65eaff"/></mesh></>;
 return <><group position={[-1.15,0,0]} scale={[.49,1,.65]}><Skin/><Needle p={[0,1.45-1.35*q,0]} r={.18} len={1.75}/></group><group position={[1.15,0,0]} scale={[.49,1,.65]}><Skin/>{[-1,0,1].map(k=><Needle key={k} p={[k*.24,1.45-1.35*q+Math.sin(t*13+k)*.1,0]} r={.09} len={1.7} jagged={k!==0}/>)}</group></>;
};
const Camera=({scene,t,half})=>{const {camera}=useThree();useLayoutEffect(()=>{const macro=scene>=3&&scene<=7;const orbit=(half===0?-.16:.18)+Math.sin(t*.9)*.09;
 if(macro){camera.position.set(orbit*3,2.7+(half?-.15:.35),7.1-(t%3)*.22);camera.lookAt(0,.85,0)}
 else {camera.position.set(orbit*3,2.2+Math.sin(t)*.10,6.5-(t%3)*.15);camera.lookAt(0,1.28,0)}
 camera.updateProjectionMatrix();},[camera,scene,t,half]);return null};
const World=({scene,local})=>{const t=local/30,half=local>=90?1:0,macro=scene>=3&&scene<=7;
 return <><color attach="background" args={[palette[scene]]}/><fog attach="fog" args={[palette[scene],8,20]}/><Camera scene={scene} t={t} half={half}/><ambientLight intensity={1.25}/><directionalLight position={[-4,7,6]} intensity={2.4} color="#fff1db"/><directionalLight position={[4,4,-5]} intensity={1.65} color="#89cfff"/><Suspense fallback={null}>{macro?<Macro scene={scene} t={t} half={half}/>:<><Lab scene={scene} t={t}/>{scene===0?<><Actor kind="patient" position={[.72,0,.25]} emotion="fear" local={local} scale={1.07}/><Actor position={[-.85,0,-.1]} gesture local={local} scale={1}/><Syringe p={[-.45,1.45,.75]} angle={-.75+Math.sin(t*3)*.13}/></>:scene===1?<><Actor kind="patient" emotion="fear" position={[-.64,0,0]} local={local}/><Bug p={[.7,1.4+Math.sin(t*6)*.18,.55]} t={t} size={.85}/></>:scene===2?<><Actor position={[-.85,0,0]} gesture local={local}/><Bug p={[.85,1.15,-.25]} t={t} size={.68}/></>:scene===8?<><Actor kind="patient" position={[.82,0,.15]} local={local}/><Actor position={[-.78,0,0]} gesture local={local}/><Needle p={[0,1.2,.7]} len={.7} r={.035}/></>:<><Actor position={[-.62,0,0]} gesture local={local}/><Bug p={[.75,1.45+Math.sin(t*5)*.13,.4]} t={t} size={.8}/></>}</>}</Suspense></>};
const Film=()=>{const f=useCurrentFrame(),scene=Math.min(9,Math.floor(f/180)),local=f%180,half=local>=90?1:0;
 const pop=interpolate(local%90,[0,8,80,89],[.94,1,1,.97],{extrapolateRight:"clamp"});
 const words=story[scene][half];
 return <AbsoluteFill style={{backgroundColor:"#263d4b",fontFamily:"Arial, sans-serif",color:"white"}}>
 <ThreeCanvas width={W} height={H} camera={{position:[0,2.2,6.5],fov:43}} gl={{antialias:true,preserveDrawingBuffer:true}}><World scene={scene} local={local}/></ThreeCanvas>
 <AbsoluteFill style={{pointerEvents:"none",background:"linear-gradient(180deg,rgba(9,18,28,.65),transparent 21%,transparent 60%,rgba(6,12,19,.83) 100%)"}}/>
 <div style={{position:"absolute",top:94,left:56,right:56,fontWeight:800,fontSize:39,letterSpacing:3,color:"#d5f2ff",textShadow:"0 3px 8px #172330"}}>{labels[scene]}</div>
 <div style={{position:"absolute",top:155,left:58,width:Math.max(15,960*(f+1)/1800),height:6,background:"#72e4ef",borderRadius:5}}/>
 {scene===4&&<div style={{position:"absolute",top:370,left:100,right:100,textAlign:"center",fontSize:48,fontWeight:800,color:"#a8f3ff",textShadow:"0 3px 5px black"}}>SERRATED • CENTRAL • SERRATED</div>}
 {scene===7&&<div style={{position:"absolute",top:365,left:50,right:50,display:"flex",justifyContent:"space-around",fontWeight:900,fontSize:43,textShadow:"0 4px 8px black"}}><span>SMOOTH</span><span>COOPERATIVE</span></div>}
 <div style={{position:"absolute",bottom:350,left:60,right:60,textAlign:"center",fontSize:72,lineHeight:1.12,fontWeight:900,letterSpacing:-1,WebkitTextStroke:"2px #101722",paintOrder:"stroke fill",textShadow:"0 7px 0 #101722,0 12px 22px #101722",transform:"scale("+pop+")"}}>{words}</div>
 <div style={{position:"absolute",bottom:126,left:0,right:0,textAlign:"center",fontSize:31,fontWeight:800,letterSpacing:5,color:"#a9c6d4"}}>MYTHICAL FACTS</div>
 <Audio src={staticFile("narration.wav")} volume={1}/>
 </AbsoluteFill>};
registerRoot(()=> <Composition id="MosquitoShort" component={Film} durationInFrames={1800} fps={FPS} width={W} height={H}/>);
