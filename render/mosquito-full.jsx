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
 <SkinSurface dent={dent}/>{[-1,1].map(k=><group key={k} position={[0,-.34+k*.12,1.36]}><Tube p={[0,0,0]} r={.025} h={3.6} rotation={[0,0,Math.PI/2]} color={k>0?"#bd5264":"#487b9d"} metal={0}/>{[-1,0,1].map(j=><Tube key={j} p={[j*.9,.04,0]} r={.014} h={.5} rotation={[0,0,Math.PI/2+k*.35]} color={k>0?"#bd5264":"#487b9d"} metal={0}/>)}</group>)}
 {Array.from({length:15},(_,i)=><mesh key={i} position={[-1.85+(i%5)*.89,-.23,-.8+Math.floor(i/5)*.8]}><sphereGeometry args={[.16,12,10]}/><meshStandardMaterial color={i%2?"#d8797a":"#cc6270"}/></mesh>)}
 </group>;
// Original schematic: mechanism only, not a clinical recording or scale model.
const Platform=({wide=4.6})=><group><Box p={[0,-.96,0]} s={[wide,.18,3.2]} color="#263c4a" metal={.42}/><Box p={[0,-.83,0]} s={[wide-.18,.09,3.03]} color="#66818d" metal={.72}/>{[-1,1].map(k=><group key={k}><Box p={[k*(wide/2-.14),-.69,0]} s={[.12,.17,2.9]} color="#a5bbc4" metal={.6}/><Box p={[k*(wide/2-.14),-.68,1.42]} s={[.14,.19,.13]} color="#40596a"/></group>)}</group>;
const Guide=({p=[0,0,0],bundle=false})=><group position={p}><Box p={[0,.1,0]} s={[bundle?.87:.55,.17,.49]} color="#354e60" metal={.5}/>{(bundle?[-.23,0,.23]:[0]).map(k=><Tube key={k} p={[k,-.08,0]} r={bundle?.13:.23} h={.20} color="#809cae" metal={.7}/>)}<Box p={[0,.31,0]} s={[.30,.31,.31]} color="#aac0ce" metal={.74}/><Box p={[0,.57,0]} s={[.53,.16,.42]} color="#263b4b" metal={.5}/></group>;
const Bundle=({p=[0,0,0],t=0,spread=0,stroke=0,guide=true})=><group position={p}>{[-1,0,1].map(k=><group key={k} position={[k*(.23+spread),0,0]} rotation={[0,k===-1?Math.PI:0,0]}><Needle p={[0,k===0?.045:Math.sin(t*5+k*Math.PI/2)*stroke,0]} len={1.65} r={k===0?.09:.075} jagged={k!==0} steel={k===0?"#d1e3ee":"#80b9c9"}/></group>)}{guide&&<Guide p={[0,1.74,0]} bundle/>}</group>;
const Macro=({scene,t,half})=>{
 const q=ease((t-.65)/2.8);
 if(scene===3){const h=1.62-1.62*q+.65*ease((t-4.5)/1.3);return <><Platform/><Skin dent={q}/><group position={[0,h,0]}><Needle r={.16} len={1.8}/><Guide p={[0,1.85,0]}/></group>{q>.42&&Array.from({length:3},(_,i)=><mesh key={i} position={[0,.159+i*.001,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.18+i*.13+q*.12,.19+i*.13+q*.12,64]}/><meshBasicMaterial color="#edaa87" transparent opacity={.20*q} side={T.DoubleSide} depthWrite={false}/></mesh>)}</>;}
 if(scene===4)return t<2?<><Bug p={[0,.02,0]} t={t} size={.95}/></>:<><group position={[0,.28,0]}><Bundle t={t} spread={.10*ease((t-2)/1.3)} guide={true}/><mesh position={[0,1.98,0]} scale={[.48,.29,.30]}><sphereGeometry args={[1,32,20]}/><meshStandardMaterial color="#925f46" transparent opacity={.75} roughness={.45}/></mesh></group><group position={[0,-.28,0]}><Box p={[0,0,0]} s={[3.1,.13,1.3]} color="#254453" metal={.4}/></group></>;
 if(scene===5)return <><Platform/><Skin dent={q*.32}/><Bundle p={[0,1.35-1.35*q,0]} t={t} stroke={.25}/></>;
 if(scene===6){const x=t<2?-.78:t<4?-.78+ .78*ease((t-2)/1.5):.78*ease((t-4)/1.5);return <><Platform/><Box p={[0,-.54,0]} s={[3.65,.52,2.35]} color="#3b5362" metal={.35}/><Box p={[0,-.2,0]} s={[2.7,.15,1.55]} color="#acc3d3" metal={.8}/><Box p={[0,-.06,0]} s={[1.35,.12,.58]} color="#607985" metal={.7}/>{[-1,0,1].map(k=><group key={k}><Tube p={[k*.39,.12,0]} r={.16} h={.24} color="#4c697b" metal={.7}/><Needle p={[k*.39,.3,0]} r={.075} len={1.25} jagged={k!==0}/></group>)}<group position={[x,2.04-.55*Math.pow(Math.sin(Math.PI*(t%2)/2),2),0]}><Box p={[0,.31,0]} s={[.50,.40,.55]} color="#41596c" metal={.55}/><Tube p={[0,0,0]} r={.105} h={.42} color="#c6d5df"/><mesh position={[0,-.23,0]} rotation={[Math.PI,0,0]}><coneGeometry args={[.09,.2,18]}/><meshStandardMaterial color="#94e5f1" emissive="#397d98" emissiveIntensity={.6}/></mesh></group><Box p={[0,2.55,-.7]} s={[3.5,.16,.2]} color="#8299a6" metal={.7}/>{[-1,1].map(k=><Box key={k} p={[k*1.69,1.02,-.7]} s={[.16,3.02,.25]} color="#58717e" metal={.6}/>)}</>;}
 return <><Platform wide={5.4}/><group position={[-1.22,0,0]} scale={[.49,1,.65]}><Skin dent={q}/><group position={[0,1.45-1.45*q,0]}><Needle r={.16} len={1.75}/><Guide p={[0,1.8,0]}/></group></group><group position={[1.22,0,0]} scale={[.49,1,.65]}><Skin dent={q*.32}/><Bundle p={[0,1.45-1.45*q,0]} t={t} stroke={.12}/></group></>;
};
const Camera=({scene,t,half})=>{const {camera}=useThree();useLayoutEffect(()=>{const macro=scene>=3&&scene<=7;const orbit=(half===0?-.16:.18)+Math.sin(t*.9)*.09;
 if(macro){camera.position.set(orbit*3,2.7+(half?-.15:.35),7.1-(t%3)*.22);camera.lookAt(0,.85,0)}
 else {camera.position.set(orbit*3,2.2+Math.sin(t)*.10,6.5-(t%3)*.15);camera.lookAt(0,1.28,0)}
 camera.updateProjectionMatrix();},[camera,scene,t,half]);return null};
const Grip=({radius=.073})=><group><mesh position={[-radius*.65,-.015,0]} scale={[radius*.95,radius*.72,radius*.68]}><sphereGeometry args={[1,18,14]}/><meshToonMaterial color="#eae4df"/></mesh>{[-.75,-.25,.25,.75].map((k,i)=><group key={i} position={[0,k*radius,.027]} rotation={[Math.PI/2,0,0]}><mesh><torusGeometry args={[radius*.95,radius*.22,8,18,Math.PI*1.35]}/><meshToonMaterial color="#f0e9e2"/></mesh><mesh scale={[1.05,1.05,1.12]}><torusGeometry args={[radius*.95,radius*.22,8,18,Math.PI*1.35]}/><meshBasicMaterial color="#26222b" side={T.BackSide}/></mesh></group>)}<mesh position={[-radius*.65,radius*.65,.025]} rotation={[0,0,-.8]}><capsuleGeometry args={[radius*.27,radius*.66,4,8]}/><meshToonMaterial color="#eae4df"/></mesh></group>;
const HeldSyringe=({t,pose})=><group position={contact("rest",t,1,"right",pose)} rotation={[0,0,Math.PI/2-.10+.11*Math.sin(t*2)]}><group scale={.28}><Syringe p={[0,-.55,.015]}/></group><Grip radius={.072}/></group>;
const HeldNeedle=({t,pose})=><group position={contact("rest",t,1,"right",pose)} rotation={[0,0,Math.PI/2-.12+.16*Math.sin(t*1.8)]}><group scale={.40}><Needle p={[0,-.32,.015]} len={.8} r={.045}/><Tube p={[0,.30,.015]} r={.12} h={.32} color="#86aebe" metal={.3}/></group><Grip radius={.052}/></group>;
const Dish=({p})=><group position={p}><mesh position={[0,0,0]}><cylinderGeometry args={[.18,.18,.055,32]}/><meshStandardMaterial color="#c1e6eb" roughness={.20} metalness={.12}/></mesh><mesh position={[0,.033,0]} rotation={[-Math.PI/2,0,0]}><torusGeometry args={[.17,.017,10,40]}/><meshStandardMaterial color="#f3fdff" roughness={.25}/></mesh><Box p={[0,.035,0]} s={[.12,.018,.07]} color="#8c5844"/></group>;
const CameraV3=({scene,t})=>{const {camera}=useThree();useLayoutEffect(()=>{
 const beat=Math.min(2,Math.floor(t/2)),u=smooth((t%2)/2);
 const choices=[
 [[0,1.18,0,7.2,-.08,.10,46],[0,1.24,0,7.1,.06,.05,46],[1.02,1.45,.08,4.4,.03,.04,43]],
 [[-.05,1.22,0,7.1,-.11,.09,46],[.3,1.44,0,6.3,.06,.12,45],[.87,1.75,.10,4.6,.30,.07,45]],
 [[-.25,1.20,0,6.8,-.10,.08,45],[-.35,1.12,.12,5.7,.11,.18,45],[-.40,1.44,.04,5.5,-.13,.05,45]],
 [[0,1.22,0,7.4,.18,.25,45],[0,.73,0,6.0,-.25,.12,45],[0,.25,0,4.6,.30,.08,45]],
 [[0,.72,0,4.9,-.48,.32,46],[0,1.33,0,5.8,.52,.18,45],[0,.95,0,4.8,-.48,.12,45]],
 [[0,1.16,0,7.0,.18,.16,45],[0,.64,0,6.1,-.24,.10,45],[0,.32,0,5.2,.30,.06,45]],
 [[0,1.25,0,7.4,.48,.25,45],[-.55,1.05,0,5.1,-.42,.22,45],[.55,1.10,0,5.1,.42,.18,45]],
 [[0,.99,0,10.4,.06,.17,47],[0,.85,0,10.1,-.07,.12,47],[0,.64,0,9.8,.08,.08,47]],
 [[0,1.22,0,7.3,.02,.08,46],[-.14,1.30,0,7.0,-.08,.09,46],[-.83,1.43,.03,4.8,.03,.05,44]],
 [[-.05,1.23,0,7.0,-.09,.08,46],[.06,1.32,0,6.7,.09,.08,46],[-.80,1.48,0,4.8,-.03,.06,44]]
 ];
 const [x,h,z,d,yaw,elev,fov]=choices[scene][beat],angle=yaw+(u-.5)*(scene>=3&&scene<=7?.65:.22),dist=d*(1-.06*u);
 camera.position.set(x+dist*Math.sin(angle)*Math.cos(elev),h+dist*Math.sin(elev),z+dist*Math.cos(angle)*Math.cos(elev));camera.lookAt(x,h,z);camera.fov=fov;camera.updateProjectionMatrix();
 },[camera,scene,t]);return null};
const World=({scene,local})=>{
 const t=local/30,half=local>=90?1:0,macro=scene>=3&&scene<=7;
 const rest=poseAt("rest",0),hold=poseAt("hold",0),reach=poseAt("reach",0),point=poseAt("point",0),place=poseAt("place",0),recoil=poseAt("recoil",0),celebrate=poseAt("celebrate",0);
 const walk=stepPose(t/1.5,1,2,true);
 const docX=-.94,patientX=.94;
 const docPose=scene===0?blendPose(reach,hold,smooth((t-2)/1.5)):scene===8?blendPose(hold,reach,smooth((t-.35)/1.1)*(1-smooth((t-3.5)/1.3))):blendPose(rest,point,smooth(t/.7)*(1-.48*smooth((t-3.5)/1.6)));if(scene===0||scene===8){docPose.lh=[-80-25*smooth((t-2.4)/.8),225+50*smooth((t-2.7)/.9)];docPose.rh[1]+=10*Math.sin(t*2.4);docPose.lean+=.035*Math.sin(t*1.7);}
 const reaction=scene===0?blendPose(recoil,rest,smooth((t-2.2)/2.9)):scene===8?blendPose(recoil,rest,smooth((t-1)/2.2)):rest;if(scene===0||scene===8){reaction.lh[1]+=28*Math.sin(t*2.3);reaction.rh[1]-=14*Math.sin(t*1.8);reaction.lean+=.035*Math.sin(t*2);reaction.rf[0]+=18*smooth((t-2)/1.2);}
 const scale=.98, actorX=-1.17+walk.x*scale;
 const endX=-1.17+stepPose(1,1,2,true).x*scale;
 const specimenPose=t<1.5?walk.pose:t<2.2?blendPose(stepPose(1,1,2,true).pose,hold,smooth((t-1.5)/.7)):t<3?blendPose(hold,place,smooth((t-2.2)/.8)):t<4.5?blendPose(place,poseAt("inspect",0),smooth((t-3)/1.5)):blendPose(poseAt("inspect",0),point,smooth((t-4.5)/1.5));
 const dishPoint=(pose,x)=>{const h=contact("rest",0,1,"right",pose);return [x+h[0]*scale+.105,h[1]*scale+.055,.025+h[2]*scale]};
 const fixedDish=dishPoint(place,endX);
 // The object follows the very same wrist solution until the release frame; after that its world pose is frozen.
 const specimen=t<3?dishPoint(specimenPose,actorX):fixedDish;
 const benchTop=fixedDish[1]-.0275;
 return <><color attach="background" args={[palette[scene]]}/><fog attach="fog" args={[palette[scene],12,25]}/><CameraV3 scene={scene} t={t} half={half}/><ambientLight intensity={.36}/><hemisphereLight intensity={.65} color="#c9e2ec" groundColor="#465664"/><directionalLight position={[-4,7,6]} intensity={2.8} color="#fff1db" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} shadow-bias={-.0003}/><directionalLight position={[4,4,-5]} intensity={1.75} color="#89cfff"/>
 {macro?<Macro scene={scene} t={t} half={half}/>:<><Lab scene={scene} t={t}/>{has("lab-hood")&&<Asset role="lab-hood" p={[2.95,1.13,-2.38]} size={1.7} rotation={[0,Math.PI,0]}/>}
 {scene===0?<><Puppet kind="patient" position={[patientX,0,.08]} yaw={0} face={t<4.5?"fear":"smile"} pose={reaction} t={t} scale={scale}/><Puppet position={[docX,0,0]} yaw={0} pose={docPose} t={t} scale={scale} held><HeldSyringe t={t} pose={docPose}/></Puppet></>
 :scene===1?<><Puppet kind="patient" position={[-.94,0,0]} yaw={0} face={t<2?"fear":t<4?"work":"smile"} pose={t<1.3?blendPose(rest,recoil,ease(t/1.3)):t<3?blendPose(recoil,hold,ease((t-1.3)/1.7)):t<4.5?blendPose(hold,point,ease((t-3)/1.5)):blendPose(point,rest,ease((t-4.5)/1.5))} t={t} scale={scale}/><Bug p={[1.28-.43*smooth(t/4.5),1.35+Math.sin(t*3.4)*.19,.08+.18*Math.sin(t*1.5)]} t={t} size={.59}/></>
 :scene===2?<><Box p={[fixedDish[0]+.43,benchTop-.07,-.10]} s={[1.16,.14,.64]} color="#d7e4e6"/><Box p={[fixedDish[0]+.69,(benchTop-.14)/2,-.1]} s={[.13,benchTop-.14,.48]} color="#627b88" metal={.25}/><Puppet position={[actorX,0,0]} yaw={0} pose={specimenPose} face={t<3?"work":"smile"} t={t} scale={scale} held={t<3}>{t<3&&<group position={contact("rest",t,1,"right",specimenPose)}><mesh position={[.045,.01,.02]} scale={[.075,.038,.054]}><sphereGeometry args={[1,20,14]}/><meshToonMaterial color="#eee8e2"/></mesh>{[0,1,2,3].map(i=><mesh key={i} position={[.09+i*.016,.032,.04]} rotation={[0,0,-.8]}><capsuleGeometry args={[.013,.038,4,8]}/><meshToonMaterial color="#eee8e2"/></mesh>)}</group>}</Puppet><Dish p={specimen}/></>
 :scene===8?<><Puppet kind="patient" position={[patientX,0,.08]} yaw={0} face={t<3?"fear":"smile"} pose={reaction} t={t} scale={scale}/><Puppet position={[docX,0,0]} yaw={0} pose={docPose} t={t} scale={scale} held><HeldNeedle t={t} pose={docPose}/></Puppet></>
 :<><Puppet position={[-.94,0,0]} yaw={0} pose={t<2?blendPose(point,poseAt("inspect",0),ease(t/2)):t<4?blendPose(poseAt("inspect",0),hold,ease((t-2)/2)):blendPose(hold,celebrate,ease((t-4)/2))} t={t} scale={scale}/><Bug p={[1.35-1.6*ease(t/5.5),1.10+.45*Math.sin(Math.PI*ease(t/5.5)),.08]} t={t} size={.57}/></>}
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
 
 {scene===4&&local>=60&&<div style={{position:"absolute",top:310,left:100,right:100,textAlign:"center",fontSize:48,fontWeight:800,color:"#a8f3ff",textShadow:"0 3px 5px black"}}>SERRATED • CENTRAL • SERRATED</div>}
 {scene===7&&<div style={{position:"absolute",top:310,left:50,right:50,display:"flex",justifyContent:"space-around",fontWeight:900,fontSize:43,textShadow:"0 4px 8px black"}}><span>SMOOTH</span><span>COOPERATIVE</span></div>}
 <div style={{position:"absolute",bottom:285,left:85,right:85,textAlign:"center",fontSize:60,lineHeight:1.10,fontWeight:900,letterSpacing:-1,WebkitTextStroke:"3.5px #101722",paintOrder:"stroke fill",textShadow:"0 7px 0 #101722,0 12px 22px #101722",transform:"scale("+pop+")"}}>{words}</div>
 <div style={{position:"absolute",bottom:118,left:0,right:0,textAlign:"center",fontSize:31,fontWeight:800,letterSpacing:5,color:"#a9c6d4"}}>MYTHICAL FACTS</div>
 </AbsoluteFill>}</AbsoluteFill>};
registerRoot(()=> <Composition id="MosquitoShort" component={Film} durationInFrames={1800} fps={FPS} width={W} height={H}/>);
