import React,{useMemo,useEffect,useLayoutEffect,useState,Suspense} from "react";
import {AbsoluteFill,Audio,Composition,registerRoot,staticFile,useCurrentFrame,interpolate,delayRender,continueRender} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useLoader,useThree} from "@react-three/fiber";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import * as T from "three";
import story from "./mosquito-full-story.json";
import captionTimes from "./mosquito-caption-times.json";
import {ApprovedOpening} from "./scenes/approved-opening.jsx";
import {Puppet,contact,smooth,mix,poseAt,blendPose,stepPose} from "./puppet-full";
import assetList from "./asset-config.json";
const FPS=30, W=1080,H=1920;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const palette=["#a5c8da","#9cb5c4","#b4c2c9","#7a2937","#174650","#154d57","#507382","#253f55","#a7c4cd","#233f51"];
const labels=["THE STRANGEST INSPIRATION","NATURE'S MICRO-TOOLS","JAPAN • KANSAI UNIVERSITY","ONE SMOOTH NEEDLE","THREE KEY MOUTHPARTS","ALTERNATING MOVEMENT","BIOMIMICRY","ARTIFICIAL SKIN TEST","A PROMISING PROTOTYPE","NATURE IS AN ENGINEER"];
const Box=({p,s,color,metal=0,rough=.65})=><mesh position={p} castShadow receiveShadow><boxGeometry args={s}/><meshStandardMaterial color={color} metalness={metal} roughness={rough}/></mesh>;
const Tube=({p,r=.1,h=1,color="#bec9d2",metal=.5,rotation=[0,0,0]})=><mesh position={p} rotation={rotation}><cylinderGeometry args={[r,r,h,24]}/><meshStandardMaterial color={color} metalness={metal} roughness={.28}/></mesh>;
const LoadedAsset=({role,p=[0,0,0],size=1,rotation=[0,0,0],handle})=>{
 const gltf=useLoader(GLTFLoader,staticFile(role+".glb"));
 useLayoutEffect(()=>{continueRender(handle)},[handle]);
 const o=useMemo(()=>{const obj=gltf.scene.clone(true);obj.updateMatrixWorld(true);const box=new T.Box3().setFromObject(obj);const b=box.getSize(new T.Vector3());return {obj,scale:size/Math.max(b.x,b.y,b.z),center:box.getCenter(new T.Vector3()),bottom:box.min.y}},[gltf,size]);
 return <group position={p} rotation={rotation}><group scale={o.scale}><group position={[-o.center.x,-o.bottom,-o.center.z]}><primitive object={o.obj}/></group></group></group>;
};
// Each model has its own suspense boundary; a late model can no longer blank a whole shot.
const Asset=props=>{const [handle]=useState(()=>delayRender("Load licensed model "+props.role));return <Suspense fallback={null}><LoadedAsset {...props} handle={handle}/></Suspense>};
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
const Floor=()=>{const tex=useMemo(()=>{const c=document.createElement("canvas");c.width=c.height=256;const g=c.getContext("2d");g.fillStyle="#83939c";g.fillRect(0,0,256,256);let seed=71;for(let i=0;i<8000;i++){seed=(seed*1664525+1013904223)>>>0;let x=seed%256;seed=(seed*1664525+1013904223)>>>0;let y=(seed>>>8)%256;g.fillStyle=i%2?"rgba(238,245,248,.10)":"rgba(37,51,61,.10)";g.fillRect(x,y,1+i%3,1+i%2)}g.strokeStyle="#566873";g.lineWidth=2;g.strokeRect(1,1,254,254);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(12,12);return tx},[]);return <mesh rotation={[-Math.PI/2,0,0]} position={[0,.002,0]}><planeGeometry args={[18,18]}/><meshStandardMaterial map={tex} roughness={.6}/></mesh>};
const Lab=({t,scene})=><>
 <Box p={[-3.8,1.05,.9]} s={[1.1,.12,.86]} color="#a4b6bf" metal={.3}/><Box p={[-3.8,.48,.9]} s={[.95,.95,.70]} color="#435967"/>
 <Box p={[-.85,1.58,-2.25]} s={[.94,.60,.10]} color="#263742"/><mesh position={[-.85,1.58,-2.19]}><planeGeometry args={[.84,.50]}/><meshBasicMaterial color="#173d4c"/></mesh>{Array.from({length:12},(_,i)=><Box key={i} p={[-1.23+i*.067,1.53+.06*Math.sin(i*1.4+t*2),-2.177]} s={[.053,.05+.08*(1+Math.sin(i*1.8+t*3)),.008]} color={i>8?"#dac776":"#6cb9c2"}/>)}
 <Floor/>
 <Box p={[0,-.1,0]} s={[18,.2,18]} color="#7f959f"/>
 <Box p={[0,3.3,-4.4]} s={[18,6.6,.25]} color="#95aeb7"/>
 <Box p={[-5.6,3.3,0]} s={[.25,6.6,9]} color="#8fa4af"/>
 {[-3,0,3].map(x=><group key={x}><Box p={[x,3.85,-4.23]} s={[2.6,2.1,.13]} color="#d4e4e9"/><Box p={[x,3.85,-4.13]} s={[2.38,1.9,.08]} color="#6b9ab1" metal={.12}/><Box p={[x,3.85,-4.02]} s={[.06,1.9,.08]} color="#b8d1d9"/><Box p={[x,3.85,-4.01]} s={[2.38,.06,.08]} color="#b8d1d9"/></group>)}
 <Box p={[0,1.02,-2.4]} s={[7.9,.2,1.4]} color="#d8e1e1"/>
 {[-2.7,0,2.7].map(x=><group key={x}><Box p={[x,.47,-2.4]} s={[2.5,.9,1.25]} color="#435a65"/><Box p={[x,.65,-1.74]} s={[.7,.045,.07]} color="#b1c4cb" metal={.6}/></group>)}
 {has("microscope")?<Asset role="microscope" p={[.9,1.13,-2.2]} size={1.6}/>:<group position={[.9,1.13,-2.2]}><Box p={[0,.1,0]} s={[.8,.2,.65]} color="#a7b8c0"/><Tube p={[0,.65,0]} r={.19} h={1.05} color="#384e5d"/></group>}
 {has("syringe")&&<Asset role="syringe" p={[-1.7,1.13,-2.2]} size={1.1}/>}
 {Array.from({length:8},(_,i)=><group key={i} position={[-2.9+i*.16,1.38,-2.25]}><Tube p={[0,0,0]} r={.065} h={.5} color={i%2?"#4eacc7":"#d4e3e8"} metal={.05}/><Tube p={[0,.27,0]} r={.072} h={.06} color="#263f54"/></group>)}

 </>;
const SkinSurface=({dent=0})=>{const geo=useMemo(()=>{const g=new T.PlaneGeometry(4.1,2.7,56,40);g.rotateX(-Math.PI/2);return g},[]);const attr=geo.attributes.position;for(let i=0;i<attr.count;i++){const x=attr.getX(i),z=attr.getZ(i);attr.setY(i,.15-dent*.12*Math.exp(-(x*x+z*z)*14));}attr.needsUpdate=true;geo.computeVertexNormals();return <mesh geometry={geo}><meshStandardMaterial color="#f1bc9e" roughness={.58} side={T.DoubleSide}/></mesh>};
const Skin=({p=[0,0,0],dent=0})=><group position={p}>
 <Box p={[0,-.42,0]} s={[4.1,.65,2.7]} color="#a74d5a"/>
 <Box p={[0,-.05,0]} s={[4.1,.22,2.7]} color="#eeb0a2"/>
 <SkinSurface dent={dent}/>
 {Array.from({length:15},(_,i)=><mesh key={i} position={[-1.85+(i%5)*.89,-.23,-.8+Math.floor(i/5)*.8]}><sphereGeometry args={[.16,12,10]}/><meshStandardMaterial color={i%2?"#d8797a":"#cc6270"}/></mesh>)}
 </group>;
const Macro=({scene,t,half})=>{
 const q=ease((t-.25)/4.6),v=Math.sin(t*13);
 if(scene===3)return <><Skin dent={q}/><Needle p={[0,1.7-1.55*q,0]} r={.18} len={1.8}/>{Array.from({length:8},(_,i)=><mesh key={i} position={[Math.cos(i*Math.PI/4)*(.15+q*.42),.157,Math.sin(i*Math.PI/4)*(.15+q*.42)]} scale={[.08+q*.03,.014,.035]}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color="#dd8c78" transparent opacity={.65*q}/></mesh>)}<mesh position={[0,.17,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.3+q*.2,.35+q*.2,48]}/><meshBasicMaterial color="#ff9b72" transparent opacity={q*.7} side={T.DoubleSide}/></mesh></>;
 if(scene===4)return t<3?<><Bug p={[0,.05,0]} t={t} size={2.15}/><mesh position={[0,.65,.65]}><torusGeometry args={[.49,.025,12,56]}/><meshBasicMaterial color="#8feaff"/></mesh></>:<group position={[0,.52,0]}>{[-1,0,1].map((k,i)=><group key={k} position={[k*(.29+.48*smooth((t-3)/1.8)),0,0]} rotation={[0,k===-1?Math.PI:0,0]}><Needle p={[0,.05*Math.sin(i+t),0]} len={1.85} r={k===0?.105:.085} jagged={k!==0} steel={k===0?"#ccdae5":"#79aebc"}/></group>)}</group>;
 if(scene===5)return <><Skin dent={q*.3}/><group position={[0,1.28-1.32*q,0]}>{[-1,0,1].map(k=><group key={k} position={[k*.23,0,0]} rotation={[0,k===-1?Math.PI:0,0]}><Needle p={[0,k===0?.11:Math.sin(t*13+k*1.57)*.13,0]} len={1.65} r={.085} jagged={k!==0} steel={k===0?"#d1e3ee":"#7db1c0"}/></group>)}</group></>;
 if(scene===6)return <><group position={[Math.sin(t*1.2)*.8,1.76+.13*Math.cos(t*2),-.3]}><Box p={[0,.33,0]} s={[.55,.42,.55]} color="#41596c" metal={.55}/><Tube p={[0,0,0]} r={.105} h={.42} color="#c6d5df"/><mesh position={[0,-.23,0]}><coneGeometry args={[.09,.2,18]}/><meshStandardMaterial color="#94e5f1" emissive="#397d98" emissiveIntensity={.6}/></mesh></group><Box p={[0,-.3,0]} s={[3.9,.36,2.4]} color="#3b5362" metal={.35}/><Box p={[0,-.07,0]} s={[2.2,.12,1.4]} color="#acc3d3" metal={.8}/>{[-1,0,1].map(k=><Needle key={k} p={[k*(.35+q*.15),.1,0]} r={.09} len={1.5} jagged={k!==0}/>)}<mesh position={[Math.sin(t*2)*1.2,.15,.45]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.15,32]}/><meshBasicMaterial color="#65eaff"/></mesh></>;
 return <><group position={[-1.15,0,0]} scale={[.49,1,.65]}><Skin dent={q}/><Needle p={[0,1.45-1.35*q,0]} r={.18} len={1.75}/></group><group position={[1.15,0,0]} scale={[.49,1,.65]}><Skin dent={q*.28}/>{[-1,0,1].map(k=><Needle key={k} p={[k*.24,1.45-1.35*q+Math.sin(t*13+k)*.1,0]} r={.09} len={1.7} jagged={k!==0}/>)}</group></>;
};
const Camera=({scene,t,half})=>{const {camera}=useThree();useLayoutEffect(()=>{const macro=scene>=3&&scene<=7;const orbit=(half===0?-.16:.18)+Math.sin(t*.9)*.09;
 if(macro){camera.position.set(orbit*3,2.7+(half?-.15:.35),7.1-(t%3)*.22);camera.lookAt(0,.85,0)}
 else {camera.position.set(orbit*3,2.2+Math.sin(t)*.10,6.5-(t%3)*.15);camera.lookAt(0,1.28,0)}
 camera.updateProjectionMatrix();},[camera,scene,t,half]);return null};
const Grip=({radius=.073})=><group><mesh position={[-radius*.65,-.015,0]} scale={[radius*.95,radius*.72,radius*.68]}><sphereGeometry args={[1,18,14]}/><meshToonMaterial color="#eae4df"/></mesh>{[-.75,-.25,.25,.75].map((k,i)=><group key={i} position={[0,k*radius,.027]} rotation={[Math.PI/2,0,0]}><mesh><torusGeometry args={[radius*.95,radius*.22,8,18,Math.PI*1.35]}/><meshToonMaterial color="#f0e9e2"/></mesh><mesh scale={[1.05,1.05,1.12]}><torusGeometry args={[radius*.95,radius*.22,8,18,Math.PI*1.35]}/><meshBasicMaterial color="#26222b" side={T.BackSide}/></mesh></group>)}<mesh position={[-radius*.65,radius*.65,.025]} rotation={[0,0,-.8]}><capsuleGeometry args={[radius*.27,radius*.66,4,8]}/><meshToonMaterial color="#eae4df"/></mesh></group>;
const HeldSyringe=({t,pose})=><group position={contact("rest",t,1,"right",pose)} rotation={[0,0,Math.PI/2-.10+.11*Math.sin(t*2)]}><group scale={.28}><Syringe p={[0,-.55,.015]}/></group><Grip radius={.072}/></group>;
const HeldNeedle=({t,pose})=><group position={contact("rest",t,1,"right",pose)} rotation={[0,0,Math.PI/2-.12+.16*Math.sin(t*1.8)]}><group scale={.40}><Needle p={[0,-.32,.015]} len={.8} r={.045}/><Tube p={[0,.30,.015]} r={.12} h={.32} color="#86aebe" metal={.3}/></group><Grip radius={.052}/></group>;
const Dish=({p})=><group position={p}><mesh position={[0,0,0]}><cylinderGeometry args={[.18,.18,.055,32]}/><meshStandardMaterial color="#c1e6eb" roughness={.20} metalness={.12}/></mesh><mesh position={[0,.033,0]} rotation={[-Math.PI/2,0,0]}><torusGeometry args={[.17,.017,10,40]}/><meshStandardMaterial color="#f3fdff" roughness={.25}/></mesh><Box p={[0,.035,0]} s={[.12,.018,.07]} color="#8c5844"/></group>;
const CameraV3=({scene,t,half})=>{const {camera}=useThree();useLayoutEffect(()=>{
 const beat=Math.min(2,Math.floor(t/2)),u=smooth((t%2)/2);
 // Independently composed focal subjects rather than repeated wide shots.
 const shot=[
 [[0,2.1,8.4,0,1.12,0],[1.1,1.82,5.0,1.14,1.53,0]],
 [[0,2.0,8.0,0,1.25,0],[1.5,1.8,4.7,1.0,1.65,.08]],
 [[0,2.1,8.1,-.1,1.12,0],[.5,1.85,4.6,.18,1.17,0]],
 [[-.32,2.75,8.7,0,.82,0],[.05,1.65,5.7,0,.45,0]],
 [[.3,2.5,8.2,0,.95,0],[.05,1.9,6.8,0,1.25,0]],
 [[-.20,2.35,7.7,0,.82,0],[.08,1.6,5.7,0,.42,0]],
 [[-.35,2.7,7.8,0,.72,0],[.3,2.2,6.3,0,.83,0]],
 [[-.18,2.65,10.2,0,.75,0],[.18,2.55,9.5,0,.7,0]],
 [[0,2.05,8.4,0,1.12,0],[-.9,1.75,5.2,-.73,1.45,0]],
 [[0,2.0,8.0,0,1.24,0],[-.9,1.85,5.0,-.94,1.52,0]]
 ][scene];
 const base=beat===0?shot[0]:beat===2?shot[1]:shot[0].map((v,i)=>mix(v,shot[1][i],.55));
 const macro=scene>=3&&scene<=7;const focus=[base[3],base[4]+(macro&&beat===2?-.12:0),base[5]],dx=base[0]-focus[0],dz=(base[2]-focus[2])*(macro&&scene!==7?.78:1),a=(beat===1?.22:-.15)+(u-.5)*(macro?.36:.23);
 camera.position.set(focus[0]+dx*Math.cos(a)+dz*Math.sin(a),base[1]+u*(macro?.23:.12),focus[2]+dz*Math.cos(a)-dx*Math.sin(a)-u*.24);camera.lookAt(...focus);camera.updateProjectionMatrix();
 },[camera,scene,t,half]);return null};
const World=({scene,local})=>{
 const t=local/30,half=local>=90?1:0,macro=scene>=3&&scene<=7;
 const rest=poseAt("rest",0),hold=poseAt("hold",0),reach=poseAt("reach",0),point=poseAt("point",0),place=poseAt("place",0),recoil=poseAt("recoil",0),celebrate=poseAt("celebrate",0);
 const walk=stepPose(t/1.5,1,2,true);
 const docX=-1.14,patientX=1.14;
 const docPose=scene===0?blendPose(reach,hold,smooth((t-2)/1.5)):scene===8?blendPose(hold,reach,smooth((t-.35)/1.1)*(1-smooth((t-3.5)/1.3))):blendPose(rest,point,smooth(t/.7)*(1-.48*smooth((t-3.5)/1.6)));if(scene===0||scene===8){docPose.lh=[-80-25*smooth((t-2.4)/.8),225+50*smooth((t-2.7)/.9)];docPose.rh[1]+=10*Math.sin(t*2.4);docPose.lean+=.035*Math.sin(t*1.7);}
 const reaction=scene===0?blendPose(recoil,rest,smooth((t-2.2)/2.9)):scene===8?blendPose(recoil,rest,smooth((t-1)/2.2)):rest;if(scene===0||scene===8){reaction.lh[1]+=28*Math.sin(t*2.3);reaction.rh[1]-=14*Math.sin(t*1.8);reaction.lean+=.035*Math.sin(t*2);reaction.rf[0]+=18*smooth((t-2)/1.2);}
 const scale=.88, actorX=-1.17+walk.x*scale;
 const endX=-1.17+stepPose(1,1,2,true).x*scale;
 const specimenPose=t<1.5?walk.pose:t<3?blendPose(stepPose(1,1,2,true).pose,place,smooth((t-1.5)/1.5)):blendPose(place,point,smooth((t-3)/.9)*(1-.42*smooth((t-4.6)/1.3)));
 const dishPoint=(pose,x)=>{const h=contact("rest",0,1,"right",pose);return [x+h[0]*scale+.105,h[1]*scale+.055,.025+h[2]*scale]};
 const fixedDish=dishPoint(place,endX);
 // The object follows the very same wrist solution until the release frame; after that its world pose is frozen.
 const specimen=t<3?dishPoint(specimenPose,actorX):fixedDish;
 const benchTop=fixedDish[1]-.0275;
 return <><color attach="background" args={[palette[scene]]}/><fog attach="fog" args={[palette[scene],12,25]}/><CameraV3 scene={scene} t={t} half={half}/><ambientLight intensity={.36}/><hemisphereLight intensity={.65} color="#c9e2ec" groundColor="#465664"/><directionalLight position={[-4,7,6]} intensity={2.8} color="#fff1db" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} shadow-bias={-.0003}/><directionalLight position={[4,4,-5]} intensity={1.75} color="#89cfff"/>
 {macro?<Macro scene={scene} t={t} half={half}/>:<><Lab scene={scene} t={t}/>{has("lab-hood")&&<Asset role="lab-hood" p={[2.95,1.13,-2.38]} size={1.7} rotation={[0,Math.PI,0]}/>}
 {scene===0?<><Puppet kind="patient" position={[patientX,0,.08]} yaw={0} face={t<4.5?"fear":"smile"} pose={reaction} t={t} scale={scale}/><Puppet position={[docX,0,0]} yaw={0} pose={docPose} t={t} scale={scale} held><HeldSyringe t={t} pose={docPose}/></Puppet></>
 :scene===1?<><Puppet kind="patient" position={[-.94,0,0]} yaw={0} face="fear" pose={blendPose(rest,recoil,smooth((t-.5)/.9)*(1-.65*smooth((t-3.7)/1.9)))} t={t} scale={scale}/><Bug p={[1.28-.43*smooth(t/4.5),1.35+Math.sin(t*3.4)*.19,.08+.18*Math.sin(t*1.5)]} t={t} size={.59}/></>
 :scene===2?<><Box p={[fixedDish[0]+.43,benchTop-.07,-.10]} s={[1.16,.14,.64]} color="#d7e4e6"/><Box p={[fixedDish[0]+.69,(benchTop-.14)/2,-.1]} s={[.13,benchTop-.14,.48]} color="#627b88" metal={.25}/><Puppet position={[actorX,0,0]} yaw={0} pose={specimenPose} face={t<3?"work":"smile"} t={t} scale={scale}/><Dish p={specimen}/></>
 :scene===8?<><Puppet kind="patient" position={[patientX,0,.08]} yaw={0} face={t<3?"fear":"smile"} pose={reaction} t={t} scale={scale}/><Puppet position={[docX,0,0]} yaw={0} pose={docPose} t={t} scale={scale} held><HeldNeedle t={t} pose={docPose}/></Puppet></>
 :<><Puppet position={[-.94,0,0]} yaw={0} pose={blendPose(point,celebrate,smooth((t-3)/.8))} t={t} scale={scale}/><Bug p={[1.08,1.10+smooth(t/4)*.43+Math.sin(t*5)*.10,.08]} t={t} size={.57}/></>}
 </>}
 </>;
};
const Film=()=>{const f=useCurrentFrame(),scene=Math.min(9,Math.floor(f/180)),local=f%180,half=local>=90?1:0;
 const pop=interpolate(local%90,[0,8,80,89],[.94,1,1,.97],{extrapolateRight:"clamp"});
 const words=story[scene][local/30 < captionTimes[scene] ? 0 : 1];
 return <AbsoluteFill><Audio src={staticFile("narration.wav")} volume={1}/>{f<60?<ApprovedOpening/>:<AbsoluteFill style={{backgroundColor:"#263d4b",fontFamily:"Arial, sans-serif",color:"white"}}>
 <ThreeCanvas width={W} height={H} shadows camera={{position:[0,2.2,6.5],fov:47}} gl={{antialias:true,preserveDrawingBuffer:true}}><World scene={scene} local={local}/></ThreeCanvas>
 <AbsoluteFill style={{pointerEvents:"none",background:"linear-gradient(180deg,rgba(9,18,28,.65),transparent 21%,transparent 60%,rgba(6,12,19,.83) 100%)"}}/>
 <div style={{position:"absolute",top:105,left:64,right:64,fontWeight:800,fontSize:33,letterSpacing:2,color:"#d5f2ff",textShadow:"0 3px 8px #172330"}}>{local<55?labels[scene]:""}</div>
 
 {scene===4&&half===1&&<div style={{position:"absolute",top:310,left:100,right:100,textAlign:"center",fontSize:48,fontWeight:800,color:"#a8f3ff",textShadow:"0 3px 5px black"}}>SERRATED • CENTRAL • SERRATED</div>}
 {scene===7&&<div style={{position:"absolute",top:310,left:50,right:50,display:"flex",justifyContent:"space-around",fontWeight:900,fontSize:43,textShadow:"0 4px 8px black"}}><span>SMOOTH</span><span>COOPERATIVE</span></div>}
 <div style={{position:"absolute",bottom:370,left:85,right:85,textAlign:"center",fontSize:68,lineHeight:1.10,fontWeight:900,letterSpacing:-1,WebkitTextStroke:"3.5px #101722",paintOrder:"stroke fill",textShadow:"0 7px 0 #101722,0 12px 22px #101722",transform:"scale("+pop+")"}}>{words}</div>
 <div style={{position:"absolute",bottom:118,left:0,right:0,textAlign:"center",fontSize:31,fontWeight:800,letterSpacing:5,color:"#a9c6d4"}}>MYTHICAL FACTS</div>
 </AbsoluteFill>}</AbsoluteFill>};
registerRoot(()=> <Composition id="MosquitoShort" component={Film} durationInFrames={1800} fps={FPS} width={W} height={H}/>);
