import React,{useMemo} from 'react';
import * as T from 'three';
import {solveArm} from '../falkirk-kinematics.mjs';
const cache=new Map();
function geo(type,args){const key=type+JSON.stringify(args);if(!cache.has(key))cache.set(key,new T[type](...args));return cache.get(key);}
const mats=new Map();
function mat(color,metal=0,rough=.7){const key=JSON.stringify([color,metal,rough]);if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color,metalness:metal,roughness:rough}));return mats.get(key);}
export const Box=({p,s,color,metal=0,rough=.65,rotation=[0,0,0]})=><mesh geometry={geo('BoxGeometry',[1,1,1])} material={mat(color,metal,rough)} position={p} scale={s} rotation={rotation} castShadow receiveShadow/>;
export const Ball=({p,s,color,rough=.7})=><mesh geometry={geo('SphereGeometry',[1,24,16])} material={mat(color,0,rough)} position={p} scale={s} castShadow receiveShadow/>;
export const Cylinder=({p,r,h,color,rotation=[0,0,0],metal=.3})=><mesh geometry={geo('CylinderGeometry',[1,1,1,24])} material={mat(color,metal,.43)} position={p} scale={[r,h,r]} rotation={rotation} castShadow receiveShadow/>;
export const Segment=({a,b,r,color,metal=0})=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());return <mesh geometry={geo('CylinderGeometry',[1,1,1,20])} material={mat(color,metal,.58)} position={A.clone().add(B).multiplyScalar(.5)} quaternion={q} scale={[r,d.length(),r]} castShadow receiveShadow/>};
export const Line=({points,r=.018,color='#3b302b'})=>{const c=useMemo(()=>new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),[points]);const geometry=useMemo(()=>new T.TubeGeometry(c,24,r,8,false),[c,r]);React.useEffect(()=>()=>geometry.dispose(),[geometry]);return <mesh geometry={geometry} material={mat(color)}/>};
const palette={'operator-a':'#344c65','operator-b':'#d8c9ac','operator-c':'#326d6a',clerk:'#8d6646',engineer:'#484a52',foreman:'#a17b4f','worker-a':'#476679','worker-b':'#747d4d',technician:'#747b7d',manager:'#3b414c',passerby:'#79594c'};
const skin='#faf2df',ink='#28282b';
export function armPose(side,hand,seated=false){const offset=seated?-.36:0,shoulder=[side*.24,1.37+offset,0],pole=[side*.55,1.02+offset,.15];return solveArm(shoulder,hand,pole,.40,.46)}
export function Actor({role,p=[0,0,0],yaw=0,t=0,right,left,seated=false,expression='work',grip=false,children}){const color=palette[role]||'#776a59',office=role.startsWith('operator'),offset=seated?-.36:0;
 const wrists=[left||[-.34,.86+offset,.18],right||[.34,.86+offset,.18]];
 const arms=wrists.map((w,i)=>armPose(i===0?-1:1,w,seated));
 return <group position={p} rotation={[0,yaw,0]}>
 {[-1,1].map(k=>{const hip=[k*.13,.84+offset,0],knee=seated?[k*.14,.47,.35]:[k*.14,.43,.035],ankle=[k*.15,.095,seated?.35:0];return <group key={k}><Segment a={hip} b={knee} r={.105} color="#343d48"/><Ball p={knee} s={[.105,.105,.105]} color="#343d48"/><Segment a={knee} b={ankle} r={.092} color="#343d48"/><Ball p={[ankle[0],.085,ankle[2]+.07]} s={[.13,.085,.22]} color="#282d32"/></group>})}
 <Ball p={[0,1.13+offset,0]} s={[.29,.33,.19]} color={color}/><Box p={[0,.91+offset,.015]} s={[.43,.13,.29]} color={office?'#33404b':'#4c3b32'}/>
 {[-1,1].map(k=><group key={k}><Box p={[k*.13,1.15+offset,.177]} s={[.12,.105,.025]} color={color}/><Box p={[k*.13,1.205+offset,.192]} s={[.115,.018,.02]} color="#c3b99e"/></group>)}
 {arms.map((a,i)=><group key={i}><Ball p={a.shoulder} s={[.113,.115,.11]} color={color}/><Segment a={a.shoulder} b={a.elbow} r={.096} color={color}/><Ball p={a.elbow} s={[.095,.095,.095]} color={color}/><Segment a={a.elbow} b={a.wrist} r={.077} color={color}/><Ball p={a.wrist} s={[.074,.068,.072]} color={skin}/>{[0,1,2,3].map(j=><Ball key={j} p={[a.wrist[0]-.055+j*.033,a.wrist[1]+(grip&&i===1?.018:-.035),a.wrist[2]+.057]} s={[.022,.033,.045]} color={skin}/>)}<Ball p={[a.wrist[0]+(i===0?.073:-.073),a.wrist[1]+.02,a.wrist[2]+.035]} s={[.025,.04,.04]} color={skin}/></group>)}
 <Ball p={[0,1.43+offset,0]} s={[.105,.125,.101]} color={skin}/>
 <group position={[0,1.69+offset,0]} rotation={[0,.16*Math.sin(t*1.5),0]}>
 <Ball p={[0,0,0]} s={[.285,.305,.255]} color={skin}/>
 <Ball p={[-.045,.202,-.035]} s={[.255,.13,.225]} color={office?'#493a30':'#3d3935'}/>
 {[-1,1].map(k=><group key={k}><Ball p={[k*.096,.023,.236]} s={[.024,expression==='surprise'?.047:.033,.018]} color={ink}/><Box p={[k*.096,.088,.229]} s={[.081,.018,.019]} color={ink} rotation={[0,0,k*(expression==='surprise'?.22:.05)]}/></group>)}
 <Ball p={[0,-.095,.243]} s={expression==='surprise'?[.041,.045,.017]:[.047,.017,.016]} color={ink}/>
 {office&&<><Ball p={[-.278,.02,0]} s={[.052,.087,.083]} color="#2d3238"/><Ball p={[.278,.02,0]} s={[.052,.087,.083]} color="#2d3238"/><Segment a={[-.278,.09,0]} b={[-.12,.285,0]} r={.021} color="#333a40"/><Segment a={[-.12,.285,0]} b={[.12,.285,0]} r={.021} color="#333a40"/><Segment a={[.12,.285,0]} b={[.278,.09,0]} r={.021} color="#333a40"/><Segment a={[.27,-.02,.06]} b={[.115,-.095,.258]} r={.014} color="#333a40"/><Ball p={[.115,-.095,.258]} s={[.034,.025,.027]} color="#363c42"/></>}
 {role.startsWith('worker')||role==='foreman'?<><Ball p={[0,.215,-.015]} s={[.30,.12,.27]} color="#9b8c6e"/><Box p={[0,.19,.235]} s={[.48,.055,.21]} color="#8b795c"/></>:null}
 </group>{children}
 </group>;
}
// Cache resources for composition lifetime; R3F should not dispose shared geometry per actor.
export function SharedResources({children}){return <group dispose={null}>{children}</group>}
