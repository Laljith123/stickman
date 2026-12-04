// Falkirk-only mechanical corrections; not imported by the in-flight rig V1.
// Integrate into the next rig candidate after reviewing V1. No acceptance claim.
// Coordinates: Y up, Z wheel axle; use a fixed world shoulder and a stable elbow pole.
export function leverPose(frame,fps=30){
  const stroke=.30*Math.sin(frame/fps*1.8)-.13;
  const pivot=[.53,1.01,.80], grip=[pivot[0],pivot[1]+.49*Math.cos(stroke),pivot[2]+.49*Math.sin(stroke)];
  const rotate=(p)=>[grip[0]+p[0],grip[1]+p[1]*Math.cos(stroke)-p[2]*Math.sin(stroke),grip[2]+p[1]*Math.sin(stroke)+p[2]*Math.cos(stroke)];
  return {stroke,pivot,grip,wrist:rotate([0,-.065,-.077]),palm:rotate([0,-.018,-.077])};
}

export function solveArm(shoulder,wrist,pole,upper=.49,lower=.56){
  const sub=(a,b)=>a.map((v,i)=>v-b[i]), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), mul=(a,k)=>a.map(v=>v*k), add=(a,b)=>a.map((v,i)=>v+b[i]), len=a=>Math.hypot(...a);
  const delta=sub(wrist,shoulder), d=len(delta);
  if(d>=upper+lower || d<=Math.abs(upper-lower))throw Error(`Unreachable grip: ${d}`);
  const axis=mul(delta,1/d), hint=sub(pole,shoulder), perpendicular=sub(hint,mul(axis,dot(hint,axis))), plen=len(perpendicular);
  if(plen<1e-8)throw Error('Degenerate elbow pole');
  const x=(d*d+upper*upper-lower*lower)/(2*d), h=Math.sqrt(Math.max(0,upper*upper-x*x));
  const elbow=add(add(shoulder,mul(axis,x)),mul(perpendicular,h/plen));
  return {shoulder,elbow,wrist,upper,lower};
}

export function transferPose(progress){
  const u=Math.max(0,Math.min(1,progress)), theta=Math.PI*(u*u*(3-2*u));
  const R=12;
  return {armAngle:theta, gondolas:[-1,1].map(sign=>({position:[-sign*R*Math.sin(theta),12+sign*R*Math.cos(theta),0],localCounterRotation:-theta,worldRoll:0})), liftMetres:24, diameterMetres:35};
}

export function audit(){
 let maxError=0,minReach=Infinity,maxReach=0;
 const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 for(let f=0;f<240;f++){
  const p=leverPose(f), a=solveArm([.27,1.29,-.12],p.wrist,[.60,1.05,.20]);
  maxError=Math.max(maxError,Math.abs(distance(a.shoulder,a.elbow)-a.upper),Math.abs(distance(a.elbow,a.wrist)-a.lower));
  minReach=Math.min(minReach,distance(a.shoulder,a.wrist));maxReach=Math.max(maxReach,distance(a.shoulder,a.wrist));
 }
 for(let i=0;i<=180;i++){const p=transferPose(i/180);if(p.gondolas.some(g=>Math.abs(g.localCounterRotation+p.armAngle)>1e-12 || g.worldRoll!==0))throw Error('Gondola roll');}
 if(maxError>1e-10||Math.abs(transferPose(1).armAngle-Math.PI)>1e-12)throw Error('Mechanical invariant failed');
 return {frames:240,maxBoneLengthError:maxError,minReach,maxReach,transferAngleDegrees:180,visualPass:false};
}
