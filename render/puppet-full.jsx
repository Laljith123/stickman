import React,{useMemo,useEffect} from "react";
import * as T from "three";
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export const mix=(a,b,t)=>a+(b-a)*t;
const lerp2=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
// Actor-local coordinates: pixels, origin at the floor. Anatomical side never changes.
function elbow(a,b,l1,l2,side){
 const dx=b[0]-a[0],dy=b[1]-a[1],raw=Math.hypot(dx,dy)||.001,d=clamp(raw,Math.abs(l1-l2)+.01,l1+l2-.01);
 const u=[dx/raw,dy/raw],end=[a[0]+u[0]*d,a[1]+u[1]*d];
 const along=(l1*l1-l2*l2+d*d)/(2*d),height=Math.sqrt(Math.max(0,l1*l1-along*along));
 return {joint:[a[0]+u[0]*along-u[1]*height*side,a[1]+u[1]*along+u[0]*height*side],end};
}
const presets={
 rest:{lean:0,bend:0,lh:[-80,225],rh:[80,225],lf:[-43,0],rf:[43,0]},
 reach:{lean:.11,bend:12,lh:[-85,223],rh:[153,312],lf:[-43,0],rf:[50,0]},
 inspect:{lean:.17,bend:32,lh:[-75,248],rh:[135,285],lf:[-43,0],rf:[52,0]},
 recoil:{lean:-.15,bend:22,lh:[-69,350],rh:[72,352],lf:[-55,0],rf:[55,0]},
 hold:{lean:0,bend:0,lh:[-79,225],rh:[110,295],lf:[-43,0],rf:[43,0]},
 saw:{lean:.30,bend:85,lh:[-70,135],rh:[120,83],lf:[-80,5],rf:[69,5]},
 place:{lean:.10,bend:8,lh:[-80,225],rh:[150,265],lf:[-43,5],rf:[43,5]},
 point:{lean:.05,bend:0,lh:[-80,225],rh:[148,348],lf:[-43,0],rf:[43,0]},
 celebrate:{lean:0,bend:0,lh:[-113,417],rh:[113,417],lf:[-45,0],rf:[45,0]}
};
export function poseAt(name,t,amount=1){
 if(name==="walk"){
  const phase=t*5.4,s=Math.sin(phase),s2=Math.sin(phase+Math.PI);
  return {lean:.09,bend:5+Math.abs(Math.sin(phase))*8,lh:[-82,235+s2*48],rh:[82,235+s*48],lf:[-41+s*55,Math.max(0,Math.cos(phase))*28],rf:[41+s2*55,Math.max(0,Math.cos(phase+Math.PI))*28]};
 }
 const p=presets[name]||presets.rest,rest=presets.rest,u=clamp(amount);
 let q={lean:mix(rest.lean,p.lean,u),bend:mix(rest.bend,p.bend,u)};
 for(const k of ["lh","rh","lf","rf"])q[k]=lerp2(rest[k],p[k],u);
 q.lf[1]=Math.max(5,q.lf[1]);q.rf[1]=Math.max(5,q.rf[1]);
 if(name==="saw"){const s=Math.sin(t*12)*20*u;q.rh[0]+=s}
 return q;
}
export const px=2.42/560;
export function blendPose(a,b,t){const u=clamp(t);const p={lean:mix(a.lean,b.lean,u),bend:mix(a.bend,b.bend,u)};for(const k of ["lh","rh","lf","rf"])p[k]=lerp2(a[k],b[k],u);return p;}
// Side-step gait: the lead foot swings first, the other remains fixed in world space.
export function stepPose(progress,direction=1,cycles=2,held=false){const travel=clamp(progress)*cycles,cycle=Math.floor(travel),phase=travel-cycle,stride=58;const lead=phase<.5?smooth(phase*2):1,trail=phase<.5?0:smooth((phase-.5)*2);const lift1=phase<.5?Math.sin(phase*2*Math.PI)*22:0,lift2=phase<.5?0:Math.sin((phase-.5)*2*Math.PI)*22;const root=travel*stride;const offset=(step)=>direction*(cycle*stride+step*stride-root);const p=poseAt("rest",0,1);p.lean=direction*.055*Math.sin(phase*Math.PI);p.bend=5*Math.sin(phase*Math.PI);p.lf=[-43+offset(direction<0?lead:trail),5+(direction<0?lift1:lift2)];p.rf=[43+offset(direction>0?lead:trail),5+(direction>0?lift1:lift2)];p.lh=[-80,225+Math.sin(phase*2*Math.PI)*20];p.rh=held?[112,280]:[80,225-Math.sin(phase*2*Math.PI)*20];return {pose:p,x:direction*root*px};}
export function solve(p){
 const hip=[p.lean*55,200-p.bend*.65],sh=[p.lean*140,341-p.bend];
 const hL=[hip[0]-37,hip[1]],hR=[hip[0]+37,hip[1]],sL=[sh[0]-52,sh[1]],sR=[sh[0]+52,sh[1]];
 const l=elbow(sL,p.lh,96,100,-1),r=elbow(sR,p.rh,96,100,1);
 const legL=elbow(hL,p.lf,101,100,-1),legR=elbow(hR,p.rf,101,100,1);
 return {hip,sh,hL,hR,sL,sR,l,r,legL,legR,head:[sh[0]+p.lean*75,440-p.bend]};
}
export function contact(name,t,amount=1,side="right",pose){const s=solve(pose||poseAt(name,t,amount));const h=side==="left"?s.l.end:s.r.end;return [h[0]*px,h[1]*px,.025];}
const ink="#201a22";
function paint(ctx,kind,p,t,face,held){
 const s=solve(p);
 ctx.clearRect(0,0,512,600);ctx.save();ctx.translate(256,570);ctx.scale(1,-1);
 const rad=(x,y,r,a,b)=>{const g=ctx.createRadialGradient(x-r*.3,y+r*.36,1,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);return g};
 const path=(fill,fn,w=5)=>{ctx.beginPath();fn();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=w;ctx.lineJoin="round";ctx.lineCap="round";ctx.stroke()};
 const ell=(x,y,rx,ry,col,w=5)=>path(col,()=>ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2),w);
 const stroke=(pts,col,w)=>{ctx.beginPath();ctx.moveTo(...pts[0]);pts.slice(1).forEach(a=>ctx.lineTo(...a));ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle=ink;ctx.lineWidth=w+6;ctx.stroke();ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()};
 const skin=rad(0,442,123,"#fffdf7","#d1cbd2");
 const hand=(limb)=>{const a=Math.atan2(limb.end[1]-limb.joint[1],limb.end[0]-limb.joint[0]);ctx.save();ctx.translate(...limb.end);ctx.rotate(a);path(skin,()=>{ctx.moveTo(-9,-8);ctx.quadraticCurveTo(6,-13,16,-7);ctx.quadraticCurveTo(22,1,14,9);ctx.lineTo(4,11);ctx.quadraticCurveTo(-1,19,-7,13);ctx.lineTo(-10,5);ctx.closePath()},3);stroke([[7,8],[13,3]],"#a9a1aa",1.5);ctx.restore()};
 const colors=kind==="patient"?["#5486a2","#244456"]:kind==="rail"?["#53aaa3","#226767"]:["#f6f4ef","#aeb5c0"];
 // feet, legs, back arm, torso, front arm, head; fixed limb lengths.
 for(const [anchor,leg] of [[s.hL,s.legL],[s.hR,s.legR]]){stroke([anchor,leg.joint,leg.end],"#303746",18);ell(leg.end[0]+7,leg.end[1]+5,19,8,"#25232b",3)}
 stroke([s.sL,s.l.joint,s.l.end],kind==="researcher"?"#c6cbd2":"#375c70",kind==="researcher"?15:12);
 hand(s.l);
 const [hx,hy]=s.hip,[sx,sy]=s.sh;
 path(rad(sx-15,sy,170,...colors),()=>{ctx.moveTo(sx-52,sy+15);ctx.quadraticCurveTo(sx,sy+38,sx+52,sy+15);ctx.lineTo(hx+49,hy-8);ctx.quadraticCurveTo(hx,hy-28,hx-49,hy-8);ctx.closePath()},6);
 if(kind==="researcher"||kind==="rail"){
 path(kind==="researcher"?"#c9cbd4":"#e0ad78",()=>{ctx.moveTo(sx-22,sy+18);ctx.lineTo(sx,sy-66);ctx.lineTo(sx+22,sy+18);ctx.closePath()},3);
 stroke([[sx,sy-55],[hx,hy-3]],kind==="rail"?"#bfe0d8":"#77828e",2);
 for(let i=0;i<3;i++)ell(hx+13,hy+20+i*22,3,3,"#d9c39a",1);
 if(kind==="researcher"){for(const side of [-1,1])path("#bcc7cf",()=>ctx.roundRect(hx+side*26-14,hy+22,28,29,4),2);path("#e6eef0",()=>ctx.roundRect(sx+23,sy-62,27,18,3),2);stroke([[sx+27,sy-50],[sx+45,sy-50]],"#52788c",2);}
 }
 stroke([s.sR,s.r.joint,s.r.end],kind==="researcher"?"#c6cbd2":"#375c70",kind==="researcher"?15:12);
 if(!held)hand(s.r);
 const [x,y]=s.head;
 if(kind!=="rail"){path(rad(sx,sy+28,47,"#f3eee8","#aaa6b2"),()=>{ctx.moveTo(sx-15,sy+8);ctx.quadraticCurveTo(sx-15,sy+42,x-15,y-65);ctx.lineTo(x+15,y-65);ctx.quadraticCurveTo(sx+15,sy+42,sx+15,sy+8);ctx.closePath()},4);path(colors[0],()=>{ctx.moveTo(sx-28,sy+16);ctx.quadraticCurveTo(sx,sy-3,sx+28,sy+16);ctx.lineTo(sx+24,sy+3);ctx.quadraticCurveTo(sx,sy-15,sx-24,sy+3);ctx.closePath()},3)}
 ctx.save();ctx.translate(x,y);ctx.rotate(-p.lean*.52);
 ell(0,0,97,91,skin,7);
 path(kind==="rail"?"#332b26":"#322d31",()=>{ctx.moveTo(-95,26);ctx.quadraticCurveTo(-108,94,-38,91);ctx.lineTo(-53,112);ctx.lineTo(10,94);ctx.lineTo(39,108);ctx.lineTo(57,84);ctx.quadraticCurveTo(106,70,91,18);ctx.lineTo(58,48);ctx.lineTo(35,70);ctx.lineTo(1,47);ctx.lineTo(-35,68);ctx.lineTo(-73,35);ctx.closePath()},5);
 if(kind==="rail"){ell(0,91,88,22,"#d3dbe1",5);for(let i=-3;i<=3;i++){stroke([[i*22,79],[i*18,102]],"#294d70",3)}ell(16,74,78,8,"#23394d",3)}
 const blink=t%3.5>3.37;
 for(const side of [-1,1]){ell(side*34,0,face==="fear"?13:11,blink?2:face==="fear"?18:10,"#29252d",1);stroke([[side*34-13,22+(face==="fear"?9:0)],[side*34+12,22]],"#28232a",4)}
 if(kind==="researcher"){ctx.strokeStyle=ink;ctx.lineWidth=5;ctx.strokeRect(-59,-18,50,42);ctx.strokeRect(9,-18,50,42);stroke([[-9,4],[9,4]],ink,2)}
 if(face==="fear")ell(0,-44,14+3*Math.sin(t*5),17+4*Math.cos(t*7),"#50313e",4);
 else if(face==="work")stroke([[-17,-43],[0,-46],[16,-42]],ink,4);
 else path("#4a2934",()=>{ctx.moveTo(-24,-38);ctx.quadraticCurveTo(0,-53,24,-38);ctx.quadraticCurveTo(0,-65,-24,-38)},3);
 ctx.restore();ctx.restore();
}
export function Puppet({kind="researcher",position=[0,0,0],yaw=0,scale=1,t=0,action="rest",amount=1,face="smile",pose,held=false,children}){
 const p=pose||poseAt(action,t,amount),canvas=useMemo(()=>{const c=document.createElement("canvas");c.width=512;c.height=600;return c},[]);
 const tex=useMemo(()=>{const q=new T.CanvasTexture(canvas);q.colorSpace=T.SRGBColorSpace;q.generateMipmaps=false;q.minFilter=T.LinearFilter;return q},[canvas]);
 paint(canvas.getContext("2d"),kind,p,t,face,held);tex.needsUpdate=true;
 useEffect(()=>()=>tex.dispose(),[tex]);
 return <group position={position} rotation={[0,yaw,0]} scale={scale}>
 <mesh rotation={[-Math.PI/2,0,0]} position={[0,.012,0]}><circleGeometry args={[.48,36]}/><meshBasicMaterial color="#151c26" transparent opacity={.27} depthWrite={false}/></mesh>
 <mesh position={[0,(570-300)*px,0]}><planeGeometry args={[512*px,600*px]}/><meshBasicMaterial map={tex} alphaTest={.24} transparent={false} toneMapped={false} side={T.DoubleSide}/></mesh>
 {children}
 </group>;
}
