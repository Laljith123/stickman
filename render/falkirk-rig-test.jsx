import React,{useLayoutEffect} from 'react';
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as T from 'three';
const W=720,H=1280,FPS=30,TAU=Math.PI*2;
const v=a=>new T.Vector3(...a);
const ink='#202831',skin='#f8f4e9',coat='#c78a42',pants='#364956';
function Shell({geometry,color,outline=.035,roughness=.7,metalness=0}){return <><mesh castShadow receiveShadow geometry={geometry}><meshStandardMaterial color={color} roughness={roughness} metalness={metalness}/></mesh>{outline>0&&<mesh geometry={geometry} scale={1+outline}><meshBasicMaterial color={ink} side={T.BackSide}/></mesh>}</>}
function Ball({p,s,color=skin,outline=.035}){return <group position={p} scale={s}><Shell geometry={new T.SphereGeometry(1,32,24)} color={color} outline={outline}/></group>}
function Block({p,s,color,metal=0,r=.6}){return <mesh position={p} castShadow receiveShadow><boxGeometry args={s}/><meshStandardMaterial color={color} metalness={metal} roughness={r}/></mesh>}
function Bone({a,b,r=.09,color=coat,outline=.06}){const d=v(b).sub(v(a)),mid=v(a).addScaledVector(d,.5),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());return <group position={mid} quaternion={q}><Shell geometry={new T.CapsuleGeometry(r,Math.max(.001,d.length()-2*r),5,16)} color={color} outline={outline}/></group>}
function Hand({p,angle}){return <group position={p} rotation={[angle,0,0]}>
  {/* Handle and fingers share one rigid local transform. The central cylinder is the physical contact surface. */}
  <mesh rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.046,.046,.46,32]}/><meshStandardMaterial color="#455563" metalness={.8} roughness={.24}/></mesh>
  <Ball p={[0,-.018,-.077]} s={[.102,.07,.045]} outline={.05}/>
  {[-.072,-.025,.022,.069].map((x,i)=><group key={i} position={[x,0,0]} rotation={[0,Math.PI/2,0]}><group rotation={[0,0,-Math.PI*.12]}><Shell geometry={new T.TorusGeometry(.064,.018,12,28,Math.PI*1.55)} color={skin} outline={.035}/></group></group>)}
  <Bone a={[-.093,-.02,-.082]} b={[-.112,.052,-.014]} r={.023} color={skin}/>
  <Ball p={[-.112,.052,-.014]} s={[.025,.027,.024]}/>
</group>}
function World({f}){const t=f/FPS,stroke=.30*Math.sin(t*1.8)-.13,base=[.53,1.01,.80],p=[base[0],base[1]+.49*Math.cos(stroke),base[2]+.49*Math.sin(stroke)],wrist=[p[0],p[1]+.077*Math.sin(stroke),p[2]-.077*Math.cos(stroke)],shoulder=[.27,1.29,-.12],elbow=[.60,1.05,.20+.10*Math.sin(t*1.8)];
const yaw=.12*Math.sin(t*1.2);
return <>
<color attach="background" args={['#708e9f']}/><ambientLight intensity={.65}/><hemisphereLight args={['#d4eaff','#465543',1.7]}/><directionalLight position={[4,7,3]} intensity={3.2} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6}/><directionalLight position={[-4,3,-5]} color="#b4e5fa" intensity={1.3}/>
<Block p={[0,-.13,0]} s={[12,.25,12]} color="#657b78"/>
{Array.from({length:13},(_,i)=><Block key={i} p={[-4.5+i*.75,.005,0]} s={[.018,.014,10]} color="#415753"/>)}
{Array.from({length:12},(_,i)=><Block key={i} p={[0,.008,-4.5+i*.75]} s={[10,.014,.018]} color="#415753"/>)}
{/* Freestanding steel control pedestal, so all four camera sides remain readable. */}
<Block p={[.53,.08,.8]} s={[.75,.16,.6]} color="#314753" metal={.35}/>
<Block p={[.53,.52,.8]} s={[.34,.8,.34]} color="#486472" metal={.45}/>
<Block p={[.53,.96,.8]} s={[.56,.14,.45]} color="#8498a0" metal={.55}/>
<Bone a={base} b={p} r={.035} color="#687f89" outline={0}/>
<Hand p={p} angle={stroke}/>
<Bone a={shoulder} b={elbow} r={.102}/><Ball p={elbow} s={[.102,.102,.102]} color={coat}/><Bone a={elbow} b={wrist} r={.082}/><Bone a={[wrist[0],wrist[1]-.015,wrist[2]-.05]} b={wrist} r={.055} color={skin}/>
<Bone a={[-.27,1.28,-.12]} b={[-.43,1.02,-.02]} r={.1}/><Bone a={[-.43,1.02,-.02]} b={[-.36,.85,.17]} r={.081}/><Ball p={[-.36,.85,.17]} s={[.075,.095,.067]}/>
<Ball p={[0,1.13,-.12]} s={[.32,.32,.18]} color={coat}/><Block p={[0,.97,-.12]} s={[.43,.13,.29]} color="#9c642f"/>
{[-1,1].map(k=><group key={k}><Block p={[k*.14,1.17,.053]} s={[.12,.11,.025]} color="#98612d"/><Block p={[k*.14,1.23,.066]} s={[.12,.017,.025]} color="#e8b775"/><Bone a={[k*.13,.90,-.12]} b={[k*.15,.49,-.10]} r={.116} color={pants}/><Bone a={[k*.15,.49,-.10]} b={[k*.16,.17,-.12]} r={.096} color={pants}/><Ball p={[k*.16,.095,-.023]} s={[.125,.095,.23]} color="#26343b"/></group>)}
<Bone a={[0,1.37,-.12]} b={[0,1.49,-.12]} r={.095} color={skin}/>
<group position={[0,1.70,-.12]} rotation={[0,yaw,0]}>
<Ball p={[0,0,0]} s={[.29,.31,.26]}/>
{[-1,1].map(k=><group key={k}><Ball p={[k*.105,.035,.235]} s={[.022,.043,.018]} color={ink} outline={0}/><Bone a={[k*.063,.104,.235]} b={[k*.145,.116,.224]} r={.013} color={ink} outline={0}/></group>)}
<Bone a={[-.044,-.115,.237]} b={[.042,-.115+.012*Math.sin(t*2),.237]} r={.012} color={ink} outline={0}/>
<Ball p={[0,-.02,.255]} s={[.036,.038,.038]} outline={0}/>
</group>
{/* Dock safety markings and background machinery provide genuine parallax. */}
{[-1,1].map(k=><group key={k}>{[-2,-1,0,1,2].map(z=><Block key={z} p={[k*2.6,.52,z]} s={[.08,1.04,.08]} color="#bba65d" metal={.2}/>)}<Block p={[k*2.6,1.03,0]} s={[.065,.065,4.5]} color="#c6a949"/></group>)}
<Camera f={f} target={p}/>
</>}
function Camera({f,target}){const {camera}=useThree();useLayoutEffect(()=>{const t=f/FPS;if(t<6){const a=TAU*f/179;camera.position.set(4.7*Math.sin(a),2.5+.35*Math.sin(a),4.7*Math.cos(a));camera.lookAt(.24,1.05,.20)}else{const u=(f-180)/59;camera.position.set(1.55-.15*u,1.83,2.15-.37*u);camera.lookAt(...target)}camera.updateProjectionMatrix()},[camera,f,target]);return null}
function Test(){const f=useCurrentFrame();return <AbsoluteFill><ThreeCanvas width={W} height={H} shadows camera={{fov:37,near:.05,far:40}}><World f={f}/></ThreeCanvas><div style={{position:'absolute',top:45,left:24,right:24,color:'white',fontFamily:'Arial',fontSize:24,fontWeight:700,textShadow:'0 2px 6px #000'}}>{f<180?'WORLD-SPACE ORBIT '+Math.round(360*f/179)+'°':'WRIST / LEVER CONTACT CLOSE-UP'}</div></AbsoluteFill>}
registerRoot(()=> <Composition id="FalkirkRigTest" component={Test} durationInFrames={240} fps={FPS} width={W} height={H}/>);
