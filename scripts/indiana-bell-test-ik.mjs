import {solveArm} from '../render/falkirk-kinematics.mjs';
import {ease} from '../render/shared/timeline.mjs';
let maxError=0;
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
for(let f=0;f<60;f++){
 const t=f/30;
 for(let i=0;i<3;i++){const u=ease(Math.max(0,Math.min(1,(t-.15*i)/1.35))),w=[.258,.91+.12*u,.32+.40*u],a=solveArm([.24,1.01,0],w,[.55,.66,.15],.4,.46);maxError=Math.max(maxError,Math.abs(dist(a.shoulder,a.elbow)-.4),Math.abs(dist(a.elbow,a.wrist)-.46))}
 for(const w of [[.34,.86,.18],[.36,1.43,.28],[.33,1.12+.2*ease(t/2),.25],[.30,1.04,.35],[.35,1.10+.18*ease(t/2),.34],[.33,1.30,.35],[.28,1.1,.43]]){const a=solveArm([.24,1.37,0],w,[.55,1.02,.15],.4,.46);maxError=Math.max(maxError,Math.abs(dist(a.shoulder,a.elbow)-.4),Math.abs(dist(a.elbow,a.wrist)-.46))}
}
if(maxError>1e-9)throw Error('Bone length drift');
console.log(JSON.stringify({maxError,frames:60,visualPass:false}));
