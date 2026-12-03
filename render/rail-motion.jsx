import React,{useMemo,useLayoutEffect} from "react";
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,Audio,staticFile} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as T from "three";
import {Puppet,contact,smooth,mix,poseAt,blendPose,stepPose,px} from "./puppet-v2";
const W=720,H=1280,FPS=30;
const Box=({p,s,c,metal=0,rot=[0,0,0],texture})=><mesh position={p} rotation={rot}><boxGeometry args={s}/><meshStandardMaterial color={c} map={texture||null} metalness={metal} roughness={metal?.32:.85}/></mesh>;
const Cyl=({p,r,h,c,rot=[0,0,0],metal=.3})=><mesh position={p} rotation={rot}><cylinderGeometry args={[r,r,h,24]}/><meshStandardMaterial color={c} metalness={metal} roughness={.38}/></mesh>;
function stoneTexture(){
 const canvas=document.createElement("canvas");canvas.width=512;canvas.height=512;const c=canvas.getContext("2d");
 let seed=42;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 c.fillStyle="#9b522b";c.fillRect(0,0,512,512);
 for(let i=0;i<100;i++){const y=rand()*512; c.strokeStyle=["#8b371e","#cf8151","#d99a6d","#5e3226"][i%4];c.globalAlpha=.25+rand()*.4;c.lineWidth=1+rand()*13;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(160,y+rand()*25,320,y-20+rand()*35,512,y+rand()*30);c.stroke();}
 c.globalAlpha=.22;for(let i=0;i<17000;i++){const x=rand()*512,y=rand()*512;c.fillStyle=rand()>.5?"#f8bd83":"#3c281d";c.fillRect(x,y,rand()*3+1,rand()*3+1)}
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1,2);return t;
}
const Track=()=>{const ballast=useMemo(()=>{let seed=19;const r=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};return Array.from({length:260},(_,i)=>({p:[(r()-.5)*3.5,.02,-17+r()*31],s:[.055+r()*.12,.025+r()*.07,.05+r()*.09],c:["#8d847a","#af9990","#c1a89b","#7c716a"][i%4]}))},[]);
 return <><Box p={[0,-.14,-1]} s={[3.8,.25,32]} c="#897163"/>
 {ballast.map((v,i)=><mesh key={i} position={v.p} scale={v.s}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color={v.c}/></mesh>)}
 {Array.from({length:66},(_,i)=><Box key={i} p={[0,.065,14-i*.49]} s={[2.65,.16,.22]} c={i%2?"#7a5136":"#947257"}/>)}
 {[-.8,.8].map(x=><group key={x}>{[-13,-5,3,11].map(z=><group key={z}><Box p={[x,.18,z]} s={[.13,.13,7.95]} c="#777c82" metal={.85}/><Box p={[x,.25,z]} s={[.23,.055,7.95]} c="#c2c9c9" metal={.9}/></group>)}</group>)}
 </>};
const Canyon=()=>{const tex=useMemo(stoneTexture,[]);return <><Box p={[3.8,-.46,-1]} s={[11,.6,34]} c="#c37949" texture={tex}/>{Array.from({length:18},(_,i)=><group key={i}><Box p={[5.3+Math.sin(i)*.45,2.65,-17+i*1.95]} s={[3.8,6.8,2.2]} c={i%2?"#c5754b":"#bb6540"} texture={tex} rot={[0,Math.sin(i)*.11,.06]}/><Box p={[5.4,5.7,-17+i*1.95]} s={[3.4,1.3,2.3]} c="#a54e34" texture={tex}/></group>)}<Box p={[-5,-5.4,-1]} s={[15,.2,50]} c="#326c98"/><Box p={[-12,-2.5,-10]} s={[4,6,30]} c="#a26b51" texture={tex}/>{Array.from({length:20},(_,i)=><group key={i} position={[3.1+Math.sin(i)*.3,0,-16+i*1.6]}><Cyl p={[0,.35,0]} r={.035} h={.7} c="#64513e"/><mesh position={[0,.5,0]} scale={[.15,.26,.15]}><sphereGeometry args={[1,9,8]}/><meshStandardMaterial color="#536e58"/></mesh></group>)}</>};
const Train=({z})=><group position={[0,.2,z]}><Box p={[0,.43,0]} s={[1.5,.55,3.4]} c="#22383c" metal={.4}/><Cyl p={[0,1.1,.1]} r={.63} h={2.5} c="#243e45" rot={[Math.PI/2,0,0]}/><Cyl p={[0,1.1,1.38]} r={.55} h={.12} c="#182a2e" rot={[Math.PI/2,0,0]}/><Cyl p={[0,1.28,1.5]} r={.19} h={.08} c="#ffe8a0" rot={[Math.PI/2,0,0]}/><pointLight position={[0,1.28,1.75]} color="#ffda85" intensity={12} distance={6}/><Cyl p={[0,1.91,.65]} r={.19} h={.7} c="#1d2d32"/><Box p={[0,1.15,-1.2]} s={[1.55,1.7,.8]} c="#493c30"/><Box p={[0,2.05,-1.2]} s={[1.85,.13,1.08]} c="#24363e"/><Box p={[0,.38,1.78]} s={[1.7,.24,.25]} c="#af422e"/>{[-.85,.85].flatMap(x=>[-1.15,-.2,.75].map((w,i)=><Cyl key={x+":"+i} p={[x,.34,w]} r={.32} h={.15} c="#2b2b2e" rot={[0,0,Math.PI/2]} metal={.65}/>))}{Array.from({length:7},(_,i)=><mesh key={i} position={[.1*Math.sin(i),2.35+i*.43,.5-i*.31]} scale={[.24+i*.08,.27+i*.09,.3+i*.08]}><sphereGeometry args={[1,10,8]}/><meshStandardMaterial color="#46434a" transparent opacity={.48-i*.035}/></mesh>)}</group>;
// The blade travels along a fixed rail-top plane while its handle follows the actual wrist.
const Saw=({t,pose,cut})=>{const hand=contact("rest",t,1,"right",pose);return <group position={hand} rotation={[0,0,(Math.PI/2)*smooth((t-2.6)/.4)]}>
 <Box p={[.39,-.0836785714285714,.025]} s={[.76,.035,.035]} c="#b9b8b2" metal={.9}/>
 <Box p={[0,.025,.025]} s={[.095,.20,.085]} c="#704a31"/>
 <Box p={[.39,.145,.025]} s={[.78,.048,.05]} c="#33302d"/>
 <Box p={[.77,.025,.025]} s={[.05,.27,.05]} c="#33302d"/>
 </group>};
const Expansion=({t})=>{const d=.20*(1-smooth((t-5.5)/2.5))+.02;return <group>
 <Box p={[0,-.12,0]} s={[3.4,.25,4.2]} c="#91765f"/>
 {[-1.3,0,1.3].map(z=><Box key={z} p={[0,.08,z]} s={[2.5,.16,.28]} c="#775039"/>)}
 {[-.8,.8].map(x=> <group key={x}>{[-1,1].map(sign=><group key={sign} position={[x,.20,sign*(1+d/2)]}><Box p={[0,0,0]} s={[.13,.13,2]} c="#757d86" metal={.9}/><Box p={[0,.075,0]} s={[.23,.055,2]} c="#d0d4d5" metal={.9}/></group>)}</group>)}
 <Box p={[-.8,.31,0]} s={[.22,.025,d]} c="#ffc275" metal={.15}/>
 <mesh position={[-.8,.4,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.37,.40,48]}/><meshBasicMaterial color="#ffce75" side={T.DoubleSide}/></mesh>
 </group>};
const Camera=({t})=>{const {camera}=useThree();useLayoutEffect(()=>{
 if(t<2.6){const q=smooth(t/2.6);camera.position.set(-2.65+q*.48,1.70+q*.10,7.8-q*.6);camera.lookAt(-.95,.90,1.15);}
 else if(t<5.5){const q=smooth((t-2.6)/2.9);camera.position.set(-3.1+q*.18,2.15,8.2-q*.4);camera.lookAt(-1.0,.96,.85);}
 else{const q=smooth((t-5.5)/2.5);camera.position.set(-2.0+q*.5,3.5-q*.55,4.9-q*.38);camera.lookAt(-.64,.20,0);}
 camera.updateProjectionMatrix();},[camera,t]);return null};
const World=({t})=>{
 const cut=t<2.6,retreat=t>=3&&t<4.05;
 const walk=stepPose((t-3)/1.05,-1,2,true);
 const carry=stepPose(0,-1,2,true).pose,start=poseAt("saw",2.6,1);
 let pose=cut?poseAt("saw",t,1):t<3?blendPose(start,carry,smooth((t-2.6)/.4)):retreat?walk.pose:blendPose(stepPose(1,-1,2,true).pose,carry,smooth((t-4.05)/.4));
 const actorX=-1.55+(t<3?0:walk.x);
 // The worker remains outside the train's clearance envelope throughout.
 const trainZ=t<3.9?-12+1.55*t:-5.955+(t-3.9)*6.0;
 return <><color attach="background" args={["#8dc4eb"]}/><fog attach="fog" args={["#9cb7cd",18,44]}/><Camera t={t}/><hemisphereLight intensity={1.4} color="#d7eeff" groundColor="#b06c46"/><directionalLight position={[-4,7,4]} intensity={3.2} color="#ffdfab"/>
 {t<5.5?<><Canyon/><Track/><Box p={[-2.3,-.12,0]} s={[1.4,.24,31]} c="#b78a69"/><Train z={trainZ}/><Puppet kind="rail" position={[actorX,.02,1.5]} yaw={0} t={t} pose={pose} face={cut?"work":"smile"}><Saw t={t} pose={pose} cut={cut}/></Puppet></>:<Expansion t={t}/>}
 </>};
const Film=()=>{const t=useCurrentFrame()/FPS;const words=t<1.1?"He cut tiny gaps":t<2.6?"into the railroad.":t<4.2?"Then a train arrived.":t<5.5?"Why leave a gap?":"Steel expands in the heat.";return <AbsoluteFill style={{backgroundColor:"#90b5d9",fontFamily:"Arial",color:"white"}}><ThreeCanvas width={W} height={H} camera={{position:[-3,2,5],fov:48}}><World t={t}/></ThreeCanvas><div style={{position:"absolute",bottom:180,left:40,right:40,textAlign:"center",fontSize:48,fontWeight:900,WebkitTextStroke:"1.7px black",paintOrder:"stroke fill",textShadow:"0 3px 5px black"}}>{words}</div><Audio src={staticFile("rail-audio.wav")}/></AbsoluteFill>};
registerRoot(()=> <Composition id="RailMotionStudy" component={Film} durationInFrames={240} fps={FPS} width={W} height={H}/>);
