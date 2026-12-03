import React,{useMemo,useLayoutEffect,useEffect,useState,Suspense} from "react";
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,staticFile,Audio,delayRender,continueRender} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree,useLoader} from "@react-three/fiber";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import * as T from "three";
const W=720,H=1280,FPS=30;
const clamp=(v)=>Math.max(0,Math.min(1,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
const lerp=(a,b,k)=>a+(b-a)*k;
const point=(a,b,k)=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k)];
const px=300;
// Short, rounded neck: continuous collar-to-chin bridge with expressive compression.
const headCenter=p=>[p.shoulder[0]+Math.max(-.095,Math.min(.105,p.head[0]-p.shoulder[0])),p.shoulder[1]+.402-(p.neckCompress||0)];
const ink="#201d25";
function joint(a,b,l1,l2,sign){
 const dx=b[0]-a[0],dy=b[1]-a[1],raw=Math.hypot(dx,dy),d=Math.min(l1+l2-.00001,Math.max(Math.abs(l1-l2)+.00001,raw));
 if(raw>l1+l2||raw<Math.abs(l1-l2))throw Error("Unreachable authored wrist/ankle");
 const ux=dx/raw,uy=dy/raw,along=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-along*along));
 return [a[0]+ux*along-uy*h*sign,a[1]+uy*along+ux*h*sign];
}
export function poses(t){
 const present=ease((t-.02)/.58),fear=ease((t-.23)/.42),withdraw=ease((t-1.08)/.75);
 const tremor=Math.sin(t*33)*.013*fear, flinch=fear*(1-.22*withdraw), dodge=ease((t-1.04)/.40), settle=ease((t-1.48)/.48);
 const reach=present*(1-.72*withdraw),anticipate=Math.sin(Math.PI*ease(t/.35));
 const doc={x:-.62,hip:[-.015,.774-.012*anticipate],shoulder:[.035+.065*reach,1.31-.025*anticipate],head:[.065+.07*reach,1.75+.025*withdraw],left:point([-.24,.82],[-.30,.99],withdraw),right:point([.34,1.05],[.49,1.32],reach),tilt:-.035-.09*reach+.12*withdraw,neckCompress:.010*reach+.006*anticipate,face:"focused"};
 const pat={x:.62,hip:[.012+.038*flinch+.046*dodge,.774-.013*flinch-.008*dodge+.007*settle],step:.10*dodge,lift:.058*Math.sin(Math.PI*dodge),shoulder:[.025+.12*flinch,1.30-.035*flinch],head:[.035+.19*flinch+tremor+.12*dodge-.07*settle,1.75-.055*flinch-.09*dodge+.05*settle+Math.sin(t*20)*.012*fear],left:point([-.30,.81],[-.25-.045*dodge+.12*settle+tremor,1.38-.035*flinch-.26*settle],fear),right:point([.30,.81],[.34+.08*flinch+tremor+.08*dodge,1.40-.035*flinch-.08*dodge-.15*settle+Math.sin(t*23)*.018*fear],fear),tilt:-.02+.15*flinch+.22*dodge-.15*settle+Math.sin(t*18)*.035*fear,neckCompress:.024*flinch+.012*dodge-.009*settle,face:fear>.24?"fear":"neutral"};
 return {doc,pat,present,fear,flinch,angle:lerp(.78,.02,reach)};
}
const canvasTexture=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c};
function paint(ctx,p,doctor,t){
 ctx.clearRect(0,0,480,760);ctx.save();ctx.translate(240,700);ctx.scale(px,-px);
 const shape=(fill,fn,line=.018)=>{ctx.beginPath();fn();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=line;ctx.lineJoin="round";ctx.lineCap="round";ctx.stroke()};
 const ell=(x,y,rx,ry,color,w=.018)=>shape(color,()=>ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2),w);
 const stroke=(pts,color,w)=>{ctx.beginPath();ctx.moveTo(...pts[0]);pts.slice(1).forEach(q=>ctx.lineTo(...q));ctx.lineJoin="round";ctx.lineCap="round";ctx.strokeStyle=ink;ctx.lineWidth=w+.024;ctx.stroke();ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()};
 const grad=(x,y,r,a,b)=>{const g=ctx.createRadialGradient(x-r*.32,y+r*.35,.005,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);return g};
 const [hx,hy]=p.hip,[sx,sy]=p.shoulder;const hc=headCenter(p);const skin=grad(hc[0],hc[1],.34,"#fffdf6","#c2c3d0");
 const legs=[[-1,-.115,0],[1,.115+(p.step||0),p.lift||0]];
 for(const [s,x,lift] of legs){const a=[hx+s*.085,hy],b=[x,.045+lift];const k=joint(a,b,.37,.37,s);stroke([a,k,b],doctor?"#414754":"#283747",.050);stroke([a,point(a,k,.83)],doctor?"#68717c":"#43556b",.012);ell(x+s*.019,.033+lift,.082,.026,"#242832",.012)}
 const ls=[sx-.16,sy-.035],rs=[sx+.16,sy-.035];
 const la=joint(ls,p.left,.265,.275,doctor?-1:1),ra=joint(rs,p.right,.265,.275,-1);
 const sleeve=doctor?"#cbd5dd":"#2d4859";
 const mitten=(w,elbow)=>{const a=Math.atan2(w[1]-elbow[1],w[0]-elbow[0]);ctx.save();ctx.translate(...w);ctx.rotate(a);shape(skin,()=>{ctx.moveTo(-.033,-.028);ctx.quadraticCurveTo(.005,-.043,.035,-.031);ctx.quadraticCurveTo(.067,-.027,.059,.018);ctx.quadraticCurveTo(.050,.047,.015,.037);ctx.quadraticCurveTo(.002,.065,-.016,.050);ctx.lineTo(-.028,.023);ctx.closePath()},.013);stroke([[.025,.022],[.045,.013]],"#b5aeb7",.004);ctx.restore()};
 stroke([ls,la,p.left],sleeve,doctor?.058:.040);mitten(p.left,la);
 const torso=grad(sx,sy,.65,doctor?"#edf0ed":"#5c98ac",doctor?"#a6b0bc":"#2c4c62");
 shape(torso,()=>{ctx.moveTo(sx-.17,sy+.018);ctx.quadraticCurveTo(sx,sy+.075,sx+.17,sy+.018);ctx.lineTo(hx+.14,hy-.025);ctx.quadraticCurveTo(hx,hy-.055,hx-.14,hy-.025);ctx.closePath()});
 if(doctor){shape("#cad3db",()=>{ctx.moveTo(sx-.075,sy+.03);ctx.lineTo(sx,sy-.23);ctx.lineTo(sx+.075,sy+.03);ctx.closePath()},.009);stroke([[sx,sy-.23],[hx,hy-.02]],"#7b8996",.005);shape("#35516d",()=>{ctx.moveTo(sx-.022,sy+.01);ctx.lineTo(sx+.022,sy+.01);ctx.lineTo(sx+.017,sy-.15);ctx.lineTo(sx,sy-.19);ctx.lineTo(sx-.017,sy-.15);ctx.closePath()},.008);}
 // Garment-specific details: lab coat lapels, pockets, badge, seams; teal scrub top with collar and piping.
 if(doctor){
  shape("#f1f0ed",()=>{ctx.moveTo(sx-.16,sy+.005);ctx.lineTo(sx-.085,sy+.04);ctx.lineTo(sx-.045,sy-.20);ctx.lineTo(sx-.13,sy-.11);ctx.closePath()},.009);
  shape("#dce1e5",()=>{ctx.moveTo(sx+.16,sy+.005);ctx.lineTo(sx+.085,sy+.04);ctx.lineTo(sx+.045,sy-.20);ctx.lineTo(sx+.13,sy-.11);ctx.closePath()},.009);
  for(let n=0;n<3;n++)ell(sx+.024,sy-.28-n*.083,.010,.010,"#62717c",.003);
  for(const k of [-1,1]){shape("#bac5ce",()=>{ctx.roundRect(hx+k*.075-.043,hy+.065,.086,.086,.009)},.007);stroke([[hx+k*.075-.035,hy+.137],[hx+k*.075+.035,hy+.137]],"#edf2f4",.007);}
  shape("#e4edf0",()=>ctx.roundRect(sx+.072,sy-.235,.085,.056,.007),.006);stroke([[sx+.084,sy-.217],[sx+.14,sy-.217]],"#476b82",.006);stroke([[sx+.085,sy-.231],[sx+.126,sy-.231]],"#738b97",.004);
 }else{
  stroke([[sx-.12,sy+.007],[sx,sy-.115],[sx+.12,sy+.007]],"#9cc9cd",.021);
  stroke([[hx-.105,hy+.035],[hx+.095,hy+.035]],"#6aa0af",.006);
  shape("#34697c",()=>ctx.roundRect(sx+.055,sy-.22,.085,.079,.006),.008);
  stroke([[sx+.06,sy-.151],[sx+.135,sy-.151]],"#83b8bf",.006);
 }
 stroke([rs,ra,p.right],sleeve,doctor?.058:.040);
 if(!doctor)mitten(p.right,ra);
 // Rounded bridge begins inside the collar and ends behind the chin, never floats.
 const nx=hc[0],chin=hc[1]-.322,base=sy-.018,nw=doctor?.054:.057;
 const neckGrad=ctx.createLinearGradient(sx-nw,sy,sx+nw+.06,chin+.045);
 neckGrad.addColorStop(0,"#f3eee8");neckGrad.addColorStop(.65,"#d5cfd2");neckGrad.addColorStop(1,"#a9a5b1");
 shape(neckGrad,()=>{ctx.moveTo(sx-nw,base);ctx.bezierCurveTo(sx-nw,sy+.045,nx-nw,chin+.018,nx-nw,chin+.065);ctx.quadraticCurveTo(nx,chin+.083,nx+nw,chin+.065);ctx.bezierCurveTo(nx+nw,chin+.020,sx+nw,sy+.04,sx+nw,base);ctx.quadraticCurveTo(sx,base-.022,sx-nw,base);ctx.closePath()},.014);
 // The lip of the garment covers the lower neck; upper neck is shaded under the chin.
 ctx.beginPath();ctx.ellipse(nx,chin+.009,nw*.83,.016,0,0,Math.PI*2);ctx.fillStyle="rgba(70,58,76,.22)";ctx.fill();
 shape(doctor?"#e7ebed":"#77abb7",()=>{ctx.moveTo(sx-.105,sy+.024);ctx.quadraticCurveTo(sx-.064,sy-.011,sx,sy-.018);ctx.quadraticCurveTo(sx+.064,sy-.011,sx+.105,sy+.024);ctx.lineTo(sx+.095,sy-.009);ctx.quadraticCurveTo(sx,sy-.060,sx-.095,sy-.009);ctx.closePath()},.009);
 ctx.save();ctx.translate(...hc);ctx.rotate(p.tilt);
 ell(0,0,.335,.322,grad(0,0,.38,"#fffdf7","#bcb9c5"),.022);
 shape(grad(-.08,.23,.36,"#4b403d","#231e27"),()=>{ctx.moveTo(-.307,.065);ctx.quadraticCurveTo(-.32,.32,-.14,.30);ctx.lineTo(-.19,.355);ctx.quadraticCurveTo(-.05,.33,.015,.30);ctx.lineTo(.09,.35);ctx.lineTo(.145,.284);ctx.quadraticCurveTo(.33,.26,.31,.06);ctx.lineTo(.22,.13);ctx.lineTo(.14,.22);ctx.lineTo(.015,.14);ctx.lineTo(-.10,.22);ctx.lineTo(-.24,.10);ctx.closePath()},.018);
 const fear=p.face==="fear",look=doctor?.022:-.027;
 for(const side of [-1,1]){const x=side*.113;ell(x,-.005,.038,fear?.057:.041,"#ffffff",.008);ell(x+look,-.005,.016,fear?.035:.027,"#22212b",.005);stroke([[x-.042,.078+(fear?.027:0)],[x+.040,.085+(fear?(side===-1?.04:-.005):0)]],"#302a31",.010)}
 if(doctor){ctx.strokeStyle=ink;ctx.lineWidth=.019;ctx.beginPath();ctx.roundRect(-.198,-.072,.16,.15,.024);ctx.roundRect(.038,-.072,.16,.15,.024);ctx.moveTo(-.038,.006);ctx.lineTo(.038,.006);ctx.stroke();}
 if(fear){ell(-.008,-.135,.053+.010*Math.sin(t*13),.056+.009*Math.cos(t*11),"#452835",.013);ell(.215,-.045,.013,.028,"#7cc9eb",.006)}else{ctx.beginPath();ctx.moveTo(-.046,-.129);ctx.quadraticCurveTo(.006,-.157,.052,-.12);ctx.strokeStyle=ink;ctx.lineWidth=.014;ctx.stroke();}
 ctx.restore();ctx.restore();
}
function Actor({p,doctor,t}){
 const c=useMemo(()=>canvasTexture(480,760),[]);const tex=useMemo(()=>{const x=new T.CanvasTexture(c);x.colorSpace=T.SRGBColorSpace;x.minFilter=T.LinearFilter;return x},[c]);paint(c.getContext("2d"),p,doctor,t);tex.needsUpdate=true;
 useEffect(()=>()=>tex.dispose(),[tex]);
 return <group position={[p.x,0,0]}><mesh position={[0,.008,0]} rotation={[-Math.PI/2,0,0]} scale={[.35,.18,1]}><circleGeometry args={[1,48]}/><meshBasicMaterial color="#17222a" transparent opacity={.29} depthWrite={false}/></mesh><mesh position={[0,(700-380)/px,0]}><planeGeometry args={[480/px,760/px]}/><meshBasicMaterial map={tex} alphaTest={.2} toneMapped={false} side={T.DoubleSide}/></mesh></group>;
}
const Box=({p,s,c,metal=0,rough=.65,shadow=true})=><mesh position={p} castShadow={shadow} receiveShadow><boxGeometry args={s}/><meshStandardMaterial color={c} roughness={rough} metalness={metal}/></mesh>;
const Cylinder=({p,r,h,c,metal=0,rot=[0,0,Math.PI/2]})=><mesh position={p} rotation={rot}><cylinderGeometry args={[r,r,h,32]}/><meshStandardMaterial color={c} roughness={.27} metalness={metal}/></mesh>;
const Finger=({p,rot=0,scale=1})=><group position={p} rotation={[0,0,rot]} scale={scale}>
 <mesh><capsuleGeometry args={[.017,.041,5,12]}/><meshToonMaterial color="#e9e5df"/></mesh>
 <mesh scale={[1.10,1.06,1.10]}><capsuleGeometry args={[.017,.041,5,12]}/><meshBasicMaterial color={ink} side={T.BackSide}/></mesh>
 </group>;
const Grip=()=> <group>
 <mesh position={[-.018,-.039,.019]} scale={[.049,.047,.036]}><sphereGeometry args={[1,20,16]}/><meshToonMaterial color="#ddd9d6"/></mesh>
 <mesh position={[-.018,-.039,.019]} scale={[.053,.051,.040]}><sphereGeometry args={[1,20,16]}/><meshBasicMaterial color={ink} side={T.BackSide}/></mesh>
 {[-.038,-.008,.022,.052].map((x,i)=><group key={i}><Finger p={[x,-.007,.057]} rot={-.16} scale={1-i*.04}/><Finger p={[x,.036,.038]} rot={.08} scale={.84-i*.04}/></group>)}
 <Finger p={[-.064,.008,-.026]} rot={-.80} scale={1.05}/>
 </group>;
const Syringe=({p,angle})=><group position={[p.x+p.right[0],p.right[1],.035]} rotation={[0,0,angle]}>
 <Cylinder p={[.055,0,0]} r={.059} h={.25} c="#d8e7ed" metal={.15}/>
 <Cylinder p={[.055,0,0]} r={.036} h={.19} c="#68b6cc" metal={.1}/>
 <Cylinder p={[-.144,0,0]} r={.025} h={.15} c="#d8e2e9" metal={.25}/>
 <Cylinder p={[-.224,0,0]} r={.073} h={.025} c="#4e91a5" metal={.18}/>
 <Cylinder p={[-.075,0,0]} r={.085} h={.025} c="#cbd5dd" metal={.16}/>
 <Cylinder p={[.197,0,0]} r={.031} h={.037} c="#5da7ba" metal={.3}/>
 <Cylinder p={[.299,0,0]} r={.009} h={.177} c="#e3e6ee" metal={.85}/>
 <mesh position={[.396,0,0]} rotation={[0,0,-Math.PI/2]}><coneGeometry args={[.009,.026,16]}/><meshStandardMaterial color="#e4e6e8" metalness={.8} roughness={.23}/></mesh>
 {[.04,.08,.12,.16].map((x,i)=><Box key={i} p={[x,.032,.056]} s={[.007,.026,.005]} c="#3d6575"/>)}
 <Grip/>
 </group>;
const MicroscopeModel=({handle})=>{const g=useLoader(GLTFLoader,staticFile("microscope.glb"));useLayoutEffect(()=>{continueRender(handle)},[handle]);const obj=useMemo(()=>{const o=g.scene.clone(true);o.updateMatrixWorld(true);const b=new T.Box3().setFromObject(o),c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3());return {o,c,y:b.min.y,k:.86/Math.max(s.x,s.y,s.z)}},[g]);return <group position={[-1.32,.94,-1.64]} scale={obj.k}><group position={[-obj.c.x,-obj.y,-obj.c.z]}><primitive object={obj.o}/></group></group>};
const Microscope=()=>{const [h]=useState(()=>delayRender("microscope"));return <Suspense fallback={null}><MicroscopeModel handle={h}/></Suspense>};
function LabHoodModel({handle}){const g=useLoader(GLTFLoader,staticFile("lab-hood.glb"));useLayoutEffect(()=>continueRender(handle),[handle]);const obj=useMemo(()=>{const o=g.scene.clone(true);o.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true}});o.updateMatrixWorld(true);const b=new T.Box3().setFromObject(o),c=b.getCenter(new T.Vector3()),sz=b.getSize(new T.Vector3());return {o,c,y:b.min.y,k:1.38/Math.max(sz.x,sz.y,sz.z)}},[g]);return <group position={[1.72,.91,-2.03]} rotation={[0,Math.PI,0]} scale={obj.k}><group position={[-obj.c.x,-obj.y,-obj.c.z]}><primitive object={obj.o}/></group></group>};
function LabHood(){const [h]=useState(()=>delayRender("licensed laboratory hood"));return <Suspense fallback={null}><LabHoodModel handle={h}/></Suspense>}
function Room({t}){
 const texture=useMemo(()=>{const c=canvasTexture(256,256),g=c.getContext("2d");g.fillStyle="#6b808a";g.fillRect(0,0,256,256);let n=19;for(let i=0;i<11000;i++){n=(n*1664525+1013904223)>>>0;const x=n%256;n=(n*1664525+1013904223)>>>0;const y=(n>>>8)%256;g.fillStyle=i%2?"rgba(214,235,239,.09)":"rgba(20,29,38,.12)";g.fillRect(x,y,2,2)}g.strokeStyle="#485f6b";g.lineWidth=3;g.strokeRect(1,1,254,254);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(12,12);return t},[]);
 return <><mesh rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[12,12]}/><meshStandardMaterial map={texture} roughness={.58}/></mesh>
 <Box p={[0,2.6,-3]} s={[9,5.2,.14]} c="#526a78" shadow={false}/><Box p={[-3.3,2.6,-.7]} s={[.14,5.2,5]} c="#3b505e" shadow={false}/>
 {[-2.4,0,2.4].map(x=><group key={x}><Box p={[x,2.56,-2.88]} s={[2.06,1.65,.1]} c="#90a7b4" shadow={false}/><mesh position={[x,2.56,-2.765]}><planeGeometry args={[1.92,1.51]}/><meshBasicMaterial color="#7095a5"/></mesh>{[0,1,2,3,4,5,6].map((j)=><mesh key={j} position={[x,1.86+j*.212,-2.759]}><planeGeometry args={[1.91,.10]}/><meshBasicMaterial color={j%2?"#527789":"#88aab8"} transparent opacity={.30} depthWrite={false}/></mesh>)}<Box p={[x,2.56,-2.74]} s={[.035,1.5,.03]} c="#a2b6c0" shadow={false}/><Box p={[x,2.56,-2.74]} s={[1.9,.035,.03]} c="#a2b6c0" shadow={false}/></group>)}
 <Box p={[.05,.83,-1.98]} s={[4.9,.14,.88]} c="#d1d8d7" rough={.35}/><Box p={[.05,.37,-1.98]} s={[4.5,.76,.74]} c="#405764"/>{[-1.5,-.4,.7,1.8].map(x=><group key={x}><Box p={[x,.50,-1.56]} s={[1.04,.55,.045]} c="#627983"/><Box p={[x,.65,-1.51]} s={[.43,.035,.035]} c="#a8bbc5" metal={.65}/></group>)}
 <Box p={[2.95,2.5,-1.5]} s={[.14,5,3]} c="#3e5663" shadow={false}/><Box p={[-.9,3.35,-1.6]} s={[1.4,.065,.48]} c="#c6dce1"/><mesh position={[-.9,3.30,-1.6]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[1.35,.44]}/><meshBasicMaterial color="#e0f7ff" /></mesh><Box p={[-2.4,.93,1.65]} s={[1.2,.10,.9]} c="#b6c8cc"/><Box p={[-2.4,.42,1.65]} s={[1.0,.84,.75]} c="#344c59"/><Microscope/><LabHood/>{Array.from({length:5},(_,i)=><Cylinder key={i} p={[-1.22+i*.12,1.06,-1.78]} r={.046} h={.25} rot={[0,0,0]} c={i%2?"#4593a7":"#b5d3dc"}/>)}
{/* Story-specific layered laboratory set dressing; procedural geometry is original, not a claimed Sketchfab asset. */}
 <group position={[.55,.91,-2.03]}>
  <Box p={[0,.035,0]} s={[.72,.07,.40]} c="#283e49" metal={.35}/>
  <Box p={[0,.24,-.13]} s={[.64,.36,.075]} c="#26343f" rough={.28}/>
  <mesh position={[0,.24,-.088]}><planeGeometry args={[.57,.29]}/><meshBasicMaterial color="#183c4a"/></mesh>
  {Array.from({length:12},(_,i)=><Box key={i} p={[-.246+i*.044,.19+.035*Math.sin(i*1.25+t*2.6),-.082]} s={[.034,.018+.06*(.5+.5*Math.sin(i*1.7+t*3.4)),.005]} c={i>8?"#c7c66d":"#58b4ba"}/>)}
  <Box p={[0,.055,.10]} s={[.57,.025,.17]} c="#74878e" metal={.3}/>
  {Array.from({length:8},(_,i)=><Box key={i} p={[-.224+i*.064,.071,.10]} s={[.047,.012,.10]} c="#354a57"/>)}
 </group>
 <group position={[.93,.92,-1.78]} scale={.76}>
  <Box p={[0,.035,0]} s={[.62,.07,.34]} c="#657981" metal={.38}/>
  <Box p={[0,.18,0]} s={[.59,.035,.31]} c="#a1afb2"/>
  {Array.from({length:5},(_,i)=><group key={i} position={[-.23+i*.115,0,0]}><Cylinder p={[0,.19,0]} r={.035} h={.32} rot={[0,0,0]} c={i%2?"#6796a7":"#8fa8b1"}/><Cylinder p={[0,.35,0]} r={.041} h={.054} rot={[0,0,0]} c={i===2?"#c18f60":"#375568"}/></group>)}
 </group>
 <group position={[-.48,1.02,-1.81]}><Box p={[0,-.065,0]} s={[.42,.04,.28]} c="#80949c" metal={.7}/><Cylinder p={[.06,-.02,0]} r={.108} h={.045} rot={[0,0,0]} c="#aabfc4"/><Cylinder p={[.06,.005,0]} r={.087} h={.015} rot={[0,0,0]} c="#5c858e"/></group>
 {[-2.6,2.6].map(x=><group key={x}><Box p={[x,1.47,-2.85]} s={[.32,.34,.055]} c="#b6c9c9"/><Box p={[x,1.51,-2.815]} s={[.24,.04,.009]} c="#5a7b89"/>{[0,1,2].map(i=><Box key={i} p={[x,1.43-i*.045,-2.815]} s={[.22-i*.032,.012,.009]} c="#6f8589"/>)}</group>)}
 {[-2.1,2.1].map(x=><group key={x}><Box p={[x,1.55,-2.52]} s={[.92,.055,.12]} c="#9faeb6"/><mesh position={[x,1.515,-2.52]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[.88,.085]}/><meshBasicMaterial color="#d7f4ff"/></mesh></group>)}
  <Box p={[-1.55,.10,1.0]} s={[.54,.18,.5]} c="#374c5a"/><Box p={[-1.55,.45,1.0]} s={[.12,.7,.12]} c="#6b8794" metal={.6}/>
 </>;
}
// The camera uses real world-space dolly/orbit positions, never a CSS zoom.
// A full 360 orbit is available for isolated 3D objects; flat character cards stay within readable front angles.
export function orbitPosition(target,radius,azimuth,elevation){
 return [target[0]+radius*Math.cos(elevation)*Math.sin(azimuth),target[1]+radius*Math.sin(elevation),target[2]+radius*Math.cos(elevation)*Math.cos(azimuth)];
}
function Camera({t,p}){const {camera}=useThree();useLayoutEffect(()=>{
 if(t<.73){
  const u=ease(t/.73),target=[lerp(.08,.23,u),lerp(1.16,1.30,u),0];
  camera.position.set(...orbitPosition(target,lerp(6.85,6.45,u),lerp(-.32,.08,u),lerp(.22,.04,u)));camera.lookAt(...target);camera.fov=40;
 }else if(t<1.17){
  const u=ease((t-.73)/.44),target=[p.doc.x+p.doc.right[0]+.085,p.doc.right[1]+.015,.035];
  camera.position.set(...orbitPosition(target,lerp(2.25,2.03,u),lerp(-.40,.54,u),lerp(.43,.12,u)));camera.lookAt(...target);camera.fov=37;
 }else{
  const u=ease((t-1.17)/.83),h=headCenter(p.pat),target=[p.pat.x+h[0]-.07,h[1]-.15,0];
  camera.position.set(...orbitPosition(target,lerp(3.8,2.85,u),lerp(.58,.22,u),lerp(-.10,.12,u)));camera.lookAt(...target);camera.fov=40;
 }
 camera.updateProjectionMatrix()},[camera,t,p]);return null;}
function Scene({t}){const p=poses(t);return <><color attach="background" args={["#405966"]}/><fog attach="fog" args={["#5e7885",9,20]}/><Camera t={t} p={p}/><ambientLight intensity={.33}/><hemisphereLight intensity={.75} color="#c6ddeb" groundColor="#485a68"/><directionalLight position={[-3,5,5]} intensity={2.8} color="#ffe3bd" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-radius={3} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} shadow-bias={-.0002}/><directionalLight position={[3,3,-2]} intensity={2.4} color="#9cd9f5"/><pointLight position={[-1.32,1.65,-1.4]} color="#ffd3a0" intensity={4} distance={3} decay={2}/><Room t={t}/><Actor p={p.doc} doctor t={t}/><Actor p={p.pat} doctor={false} t={t}/><Syringe p={p.doc} angle={p.angle}/></>}
const Film=()=>{const t=useCurrentFrame()/FPS;return <AbsoluteFill style={{fontFamily:"Arial,sans-serif",backgroundColor:"#384f60"}}>
 <ThreeCanvas width={W} height={H} shadows camera={{position:[0,1.3,6.25],fov:40}}><Scene t={t}/></ThreeCanvas>
 <AbsoluteFill style={{background:"linear-gradient(180deg,rgba(8,13,20,.24),transparent 20%,transparent 70%,rgba(8,13,20,.38))"}}/>
 <div style={{position:"absolute",bottom:218,left:40,right:40,textAlign:"center",fontSize:57,fontWeight:900,color:"white",WebkitTextStroke:"3px #171b22",paintOrder:"stroke fill",textShadow:"0 4px 6px #15191f"}}>{t<.78?"THIS NEEDLE": "HURTS."}</div>
 <Audio src={staticFile("shot01.wav")}/>
 </AbsoluteFill>};
registerRoot(()=> <Composition id="MosquitoShot01" component={Film} durationInFrames={60} fps={FPS} width={W} height={H}/>);
